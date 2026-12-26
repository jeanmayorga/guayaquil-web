import { useState } from "react";
import { beforeLogout, signalAccountChange } from "../mis-planes/store";
import { request } from "../publicar/client";

export async function logout(destination = "/login?salida=1") {
  await beforeLogout();
  await request("/acceso", undefined, "DELETE");
  signalAccountChange();
  window.location.replace(destination);
}

export function useLogout(destination?: string) {
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  async function leave() {
    if (leaving) return;
    setLeaving(true);
    setError("");
    try {
      await logout(destination);
    } catch (err) {
      setError((err as Error).message);
      setLeaving(false);
    }
  }
  return { leave, leaving, error };
}
