import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import * as headers from "next/headers";
import { GET, POST } from "../src/app/api/organizador/google/route";
import { returnPath } from "../src/lib/weekly/return";

const site = "https://www.guayaquil.app";
const path = "/api/organizador/google";
const jar = new Map();
let cookies;
const originalFetch = globalThis.fetch;

beforeEach(() => {
  jar.clear();
  cookies = spyOn(headers, "cookies").mockResolvedValue({
    getAll: () => Array.from(jar.values()),
    get: (name) => jar.get(name),
    set(name, value, options) {
      if (options.maxAge === 0) jar.delete(name);
      else jar.set(name, { name, value, options });
    },
    delete: ({ name }) => jar.delete(name),
  });
  globalThis.fetch = async () => {
    throw new Error("Esta prueba no necesita acceso a la red");
  };
});

afterEach(() => {
  cookies.mockRestore();
  globalThis.fetch = originalFetch;
});

function start(from = "/login", volver = null, origin = site, host = site) {
  const body = JSON.stringify({ from, volver });
  return POST(
    new Request(host + path, {
      method: "POST",
      headers: {
        origin,
        host: new URL(host).host,
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(body)),
      },
      body,
    }),
  );
}

const finish = (params) => GET(new Request(site + path + "?" + params));

test("Google solo se inicia desde la web autorizada y con una entrada conocida", async () => {
  const other = "https://www.guayaquil.app.example.org";
  expect((await start("/login", null, other)).status).toBe(403);
  expect((await start("/login", null, other, other)).status).toBe(403);
  expect((await start("//example.org")).status).toBe(422);
  expect(jar.size).toBe(0);
});

test("Google usa PKCE, cookies HttpOnly y una URL fija sin datos del destino", async () => {
  const response = await start("/publicar", "mis-planes");
  expect(response.status).toBe(200);
  const url = new URL((await response.json()).url);
  expect(url.pathname).toBe("/auth/v1/authorize");
  expect(url.searchParams.get("provider")).toBe("google");
  expect(url.searchParams.get("redirect_to")).toBe(site + path);
  expect(url.searchParams.get("code_challenge_method")).toBe("s256");
  expect(url.searchParams.get("code_challenge")).toBeTruthy();
  expect(url.href).not.toContain("mis-planes");
  expect(jar.get("gye-google").options).toMatchObject({
    path,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
  });
  expect([...jar.values()].every((c) => c.options.httpOnly)).toBe(true);
  expect(response.headers.get("cache-control")).toContain("no-store");
});

test("al cancelar o vencer el intento se descartan códigos y mensajes externos", async () => {
  await start("/publicar", "negocios");
  const denied = await finish(
    "error=access_denied&error_description=privado&code=ignorado",
  );
  expect(denied.status).toBe(303);
  expect(denied.headers.get("location")).toBe(
    "/publicar?volver=negocios&google=cancelado#",
  );
  expect(denied.headers.get("referrer-policy")).toBe("no-referrer");
  expect(jar.has("gye-google")).toBe(false);
  expect((await finish("code=repetido")).headers.get("location")).toBe(
    "/login?google=error#",
  );
  await start("/login", "//otro.test");
  globalThis.fetch = async () =>
    Response.json({ message: "expired" }, { status: 400 });
  expect((await finish("code=vencido")).headers.get("location")).toBe(
    "/login?google=error#",
  );
  expect(jar.has("gye-organizador")).toBe(false);
});

test("la sesión de Supabase se guarda con la misma cookie y solo vuelve a rutas internas", async () => {
  for (const [from, volver, destination] of [
    ["/login", "administracion", "/administracion"],
    ["/login", "negocios", "/negocios#editor"],
    ["/publicar", "cartelera", "/negocios/cartelera?volver=cartelera"],
    ["/tickets/revision", "administracion", "/tickets/revision"],
    ["/login", "https://otro.test", "/publicar"],
  ]) {
    jar.clear();
    await start(from, volver);
    let exchange;
    globalThis.fetch = async (url, init) => {
      exchange = { url: String(url), body: JSON.parse(init.body) };
      return Response.json({
        access_token: "acceso-de-prueba",
        refresh_token: "renovacion-de-prueba",
        expires_in: 3600,
        token_type: "bearer",
        user: { id: crypto.randomUUID(), email: "test@example.invalid" },
      });
    };
    const result = await finish(
      "code=prueba&volver=otro&next=https://otro.test",
    );
    expect(exchange.url).toEndWith("/auth/v1/token?grant_type=pkce");
    expect(exchange.body.auth_code).toBe("prueba");
    expect(exchange.body.code_verifier).toBeTruthy();
    expect(result.headers.get("location")).toBe(destination);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(jar.get("gye-organizador").options.httpOnly).toBe(true);
    expect(jar.has("gye-google")).toBe(false);
  }
  expect(returnPath("//otro.test")).toBeNull();
  expect(returnPath("mis-planes")).toBe("/mis-planes");
});
