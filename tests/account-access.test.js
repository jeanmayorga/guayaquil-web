import { afterEach, expect, spyOn, test } from "bun:test";
import * as headers from "next/headers";
import { GET } from "../src/app/api/cuenta/route";
import * as plans from "../src/app/api/mis-planes/route";
import * as session from "../src/lib/organizer/session";

let current;
afterEach(() => current?.mockRestore());

test("La página de cuenta exige una sesión y no almacena la respuesta", async () => {
  current = spyOn(session, "organizer").mockResolvedValue(null);
  const result = await GET();
  expect(result.status).toBe(401);
  expect(result.headers.get("cache-control")).toContain("no-store");
});

test("Mi cuenta solo recibe los métodos de entrada y permisos del titular", async () => {
  const email = "persona@example.invalid";
  current = spyOn(session, "organizer");
  for (const providers of [["google"], ["email"], ["email", "google"]]) {
    const team = providers.length === 2;
    current.mockResolvedValue({
      email,
      providers,
      token: "privado",
      db: {
        rpc: async (name, { input }) => {
          expect(name).toBe("city_member");
          expect(input).toEqual({ action: "mine" });
          return {
            data: { team, verified: !team, rows: [{ contact: "privado" }] },
          };
        },
      },
    });
    const result = await GET();
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(await result.json()).toEqual({
      email,
      team,
      verified: !team,
      google: providers.includes("google"),
      emailLogin: providers.includes("email"),
    });
  }
});

test("El encabezado usa la foto de la identidad de Google vinculada", () => {
  const photo = "https://lh3.googleusercontent.com/a/imagen=s96-c";
  const email = { provider: "email", identity_data: { picture: photo } };
  expect(session.googleProfile([email]).avatarUrl).toBeNull();
  expect(session.googleProfile().avatarUrl).toBeNull();
  for (const key of ["picture", "avatar_url"]) {
    expect(
      session.googleProfile([
        email,
        { provider: "google", identity_data: { [key]: photo } },
      ]).avatarUrl,
    ).toBe(photo);
  }
});

test("Sin una URL de foto de Google válida se conserva la inicial", () => {
  for (const picture of [
    undefined,
    {},
    "sin foto",
    "http://lh3.googleusercontent.com/a/imagen",
    "https://lh3.googleusercontent.com.example.org/foto",
    "https://example.org@lh3.googleusercontent.com/a/imagen",
    "https://example.org/foto",
  ]) {
    expect(
      session.googleProfile([
        { provider: "google", identity_data: { picture } },
      ]).avatarUrl,
    ).toBeNull();
  }
});

test("Mi cuenta solo muestra el nombre de la identidad de Google vinculada", () => {
  const email = {
    provider: "email",
    identity_data: { full_name: "Otro nombre" },
  };
  const profile = (identity_data) =>
    session.googleProfile([email, { provider: "google", identity_data }]);
  expect(session.googleProfile([email])).toEqual({
    displayName: null,
    avatarUrl: null,
  });
  expect(
    profile({ full_name: "  María   José Peña ", name: "María" }).displayName,
  ).toBe("María José Peña");
  expect(profile({ full_name: "  ", name: "Ana Pérez" }).displayName).toBe(
    "Ana Pérez",
  );
  expect(
    profile({ given_name: "Álex", family_name: "Muñoz" }).displayName,
  ).toBe("Álex Muñoz");
  expect(
    profile({ full_name: {}, name: 5, given_name: " " }).displayName,
  ).toBeNull();
});

test("El perfil se conserva al actualizar los favoritos y queda fuera de la sesión de invitado", async () => {
  const avatarUrl = "https://lh3.googleusercontent.com/a/foto=s96-c";
  const cookies = spyOn(headers, "cookies").mockResolvedValue({
    getAll: () => [{ name: "gye-organizador" }],
  });
  current = spyOn(session, "organizer").mockResolvedValue({
    id: crypto.randomUUID(),
    email: "persona@example.invalid",
    avatarUrl,
    displayName: "Ana Pérez",
    db: {
      rpc: async () => ({ data: { saved: [], sharing: false } }),
    },
  });
  try {
    const read = await plans.GET();
    const { account } = await read.json();
    expect(read.headers.get("cache-control")).toContain("no-store");
    expect(account.avatarUrl).toBe(avatarUrl);
    expect(account.displayName).toBe("Ana Pérez");
    const body = JSON.stringify({
      action: "remove",
      scope: account.scope,
      item: "festival",
    });
    const result = await plans.POST(
      new Request("https://www.guayaquil.app/api/mis-planes", {
        method: "POST",
        headers: {
          host: "www.guayaquil.app",
          origin: "https://www.guayaquil.app",
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(body)),
        },
        body,
      }),
    );
    expect((await result.json()).account).toMatchObject({
      avatarUrl,
      displayName: "Ana Pérez",
    });
    cookies.mockResolvedValue({ getAll: () => [] });
    expect(await (await plans.GET()).json()).toEqual({ account: null });
  } finally {
    cookies.mockRestore();
  }
});
