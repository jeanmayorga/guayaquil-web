"use client";
import { useEffect, useState } from "react";
import { validCheckout } from "./url";
import type { Shop } from "./model";

export async function request<T>(payload?: object): Promise<T> {
  const r = await fetch(
    "/api/tienda",
    payload
      ? {
          method: "POST",
          body: JSON.stringify(payload),
          headers: { "Content-Type": "application/json" },
        }
      : { cache: "no-store" },
  );
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw Error(
      data?.error ||
        "No se pudo comunicar con la tienda. Inténtalo nuevamente.",
    );
  return data;
}
export function useShop() {
  const [account, set] = useState<Shop>(),
    [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    function load() {
      request<Shop>()
        .then((data) => {
          if (active) {
            set(data);
            fail("");
          }
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    }
    load();
    window.addEventListener("pageshow", load);
    return () => {
      active = false;
      window.removeEventListener("pageshow", load);
    };
  }, []);
  return { account, error, refresh: async () => set(await request<Shop>()) };
}
export async function checkout(body: object) {
  const data = await request<{ status?: string; url?: string }>(body);
  if (data.status === "paid")
    location.replace("/espacios?compra=existente#pedidos");
  else if (validCheckout(data.url)) location.assign(data.url);
  else throw Error("No pudimos abrir PayPhone. Revisa Mis compras.");
}
