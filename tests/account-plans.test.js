import { expect, test } from "bun:test";
import {
  arrival,
  clearVisit,
  publicPage,
  rememberVisit,
  signupArrival,
} from "../src/lib/city/acquisition";
import {
  arrivalInput,
  planInput,
  privateSignals,
} from "../src/lib/organizer/plan-input";
import { returnQuery, weeklyReturn } from "../src/lib/weekly/return";

const params = (q = "") => new URLSearchParams(q);
const scope = "a".repeat(64);

test("UTM explícitas prevalecen sobre la referencia. No se copia texto libre ni datos privados", () => {
  const value = arrival(
    "/cine",
    params(
      "utm_source=ecuadorapi.com&utm_medium=display&utm_campaign=cedulas_202612&utm_term=privado&utm_content=ejemplo&email=test@ejemplo.com",
    ),
    "https://www.google.com/search?q=privado",
  );
  expect(value).toEqual({
    page: "/cine",
    source: "ecuadorapi.com",
    medium: "display",
    campaign: "cedulas_202612",
  });
  expect(arrivalInput.safeParse(value).success).toBe(true);
  expect(
    arrivalInput.safeParse({ ...value, source: "test@ejemplo.com" }).success,
  ).toBe(false);
  expect(
    arrivalInput.safeParse({ ...value, source: "0999999999" }).success,
  ).toBe(false);
  expect(arrivalInput.safeParse({ ...value, ip: "127.0.0.1" }).success).toBe(
    false,
  );
});

test("Fuentes conocidas, internas y ausentes se distinguen sin copiar URLs", () => {
  expect(
    arrival("/", params(), "https://www.google.com.ec/search?q=x"),
  ).toEqual({ page: "/", medium: "buscador", source: "google.com.ec" });
  expect(
    arrival(
      "/",
      params("utm_source=a&utm_source=b"),
      "https://l.instagram.com/?x",
    ),
  ).toEqual({ page: "/", medium: "social", source: "l.instagram.com" });
  expect(
    arrival("/eventos", params(), "https://google.com.ejemplo.invalid/path")
      .source,
  ).toBe("Otro sitio");
  for (const ref of [
    "",
    "https://www.guayaquil.app/login",
    "javascript:alert(1)",
    "not a url",
  ])
    expect(arrival("/", params(), ref).source).toBe("Sin referencia");
});

test("Se excluyen páginas privadas, códigos, parámetros y fragmentos", () => {
  for (const p of [
    "/cuenta",
    "/administracion",
    "/i/secreto",
    "/s/123",
    "/login?volver=administracion",
    "/cine?q=hola",
    "/events/0999999999",
    "/planes/a#b",
    "//externo.com",
  ])
    expect(publicPage(p)).toBeUndefined();
  for (const p of [
    "/",
    "/cine/avatar",
    "/eventos/festival",
    "/planes/ruta-monigotes-gigantes-2026/escala",
  ])
    expect(publicPage(p)).toBe(p);
  expect(publicPage("/tickets/revision")).toBe("/tickets");
});

function replace(key, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { value, configurable: true });
  return () => {
    if (previous) Object.defineProperty(globalThis, key, previous);
    else delete globalThis[key];
  };
}
test("Se conserva la llegada de la pestaña hasta 30 min sin actividad. GPC y DNT la borran", () => {
  const navigator = {};
  const store = new Map();
  const restoreNav = replace("navigator", navigator);
  const restoreSession = replace("sessionStorage", {
    setItem: (k, v) => store.set(k, v),
    getItem: (k) => store.get(k),
    removeItem: (k) => store.delete(k),
  });
  try {
    expect(rememberVisit("/administracion", params(), "", 0)).toBe(false);
    expect(
      rememberVisit("/eventos", params(), "https://www.google.com", 1),
    ).toBe(true);
    expect(
      rememberVisit("/publicar", params("utm_source=link"), "", 10000),
    ).toBe(false);
    expect(signupArrival(10010)?.source).toBe("google.com");
    expect(signupArrival(10010)?.page).toBe("/eventos");
    expect(signupArrival(1810000)).toBeUndefined();
    expect(rememberVisit("/", params("utm_source=otra"), "", 1810001)).toBe(
      true,
    );
    navigator.globalPrivacyControl = true;
    expect(signupArrival(1810002)).toBeUndefined();
    expect(store.size).toBe(0);
    navigator.globalPrivacyControl = false;
    navigator.doNotTrack = "1";
    expect(rememberVisit("/publicar", params(), "", 1810003)).toBe(false);
    expect(store.size).toBe(0);
  } finally {
    clearVisit();
    restoreNav();
    restoreSession();
  }
});

test("Los cambios son por elemento, sin cuenta arbitraria, permisos ni instantáneas completas", () => {
  const add = {
    scope,
    action: "add",
    items: [
      "m2g-concierto",
      "seguir-equipo",
      "pelicula-cine",
      "guia-monigotes-2026",
    ],
  };
  expect(planInput.safeParse(add).success).toBe(true);
  for (const update of [
    { ...add, owner_id: "x" },
    { ...add, items: [] },
    { ...add, items: Array(501).fill("x") },
    { ...add, items: ["../x"] },
    { ...add, record: true },
    { ...add, scope: "otra" },
    { scope, action: "view", page: "/cuenta" },
    { scope, action: "consent", enabled: "true" },
    { scope, action: "replace", saved: [] },
  ]) {
    expect(planInput.safeParse(update).success).toBe(false);
  }
  expect(
    planInput.safeParse({
      scope,
      action: "remove",
      item: "guia-monigotes-2026",
    }).success,
  ).toBe(true);
  for (const signal of ["dnt", "sec-gpc"])
    expect(
      privateSignals(
        new Request("https://www.guayaquil.app", {
          headers: { [signal]: "1" },
        }),
      ),
    ).toBe(true);
});

test("La vuelta a Mis planes no permite redirecciones externas", () => {
  const location = { search: "?volver=mis-planes" };
  const restore = replace("window", { location });
  try {
    expect(returnQuery()).toBe(location.search);
    expect(weeklyReturn()).toBe("/mis-planes");
    location.search = "?volver=//ejemplo.com";
    expect(returnQuery()).toBe("");
    expect(weeklyReturn()).toBeNull();
  } finally {
    restore();
  }
});

test("Los endpoints rechazan escrituras cruzadas y cuerpos no válidos antes de leer la sesión", async () => {
  const { POST } = await import("../src/app/api/mis-planes/route");
  const send = async (origin, data) => {
    const body = JSON.stringify(data);
    const request = new Request("https://www.guayaquil.app/api/mis-planes", {
      method: "POST",
      headers: {
        origin,
        host: "www.guayaquil.app",
        "content-type": "application/json",
        "content-length": String(body.length),
      },
      body,
    });
    return (await POST(request)).status;
  };
  expect(
    await send("https://ejemplo.invalid", {
      scope,
      action: "add",
      items: ["event-a"],
    }),
  ).toBe(403);
  expect(
    await send("https://www.guayaquil.app", {
      action: "view",
      scope,
      page: "/cuenta",
    }),
  ).toBe(422);
  expect(
    await send("https://www.guayaquil.app", {
      action: "add",
      scope,
      items: ["x".repeat(124001)],
    }),
  ).toBe(400);
});
