import { afterEach, expect, spyOn, test } from "bun:test";
import { GET } from "../src/app/api/cuenta/route";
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
