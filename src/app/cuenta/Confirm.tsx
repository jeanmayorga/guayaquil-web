"use client";
import { useState } from "react";
import Link from "next/link";
import { weeklyReturn } from "@/lib/weekly/return";
import { signalAccountChange, usePlansState } from "../mis-planes/store";
import { requestApi } from "../publicar/client";
export function Confirm({
  reset,
  hasCode,
}: {
  reset: boolean;
  hasCode: boolean;
}) {
  const { account } = usePlansState();
  const [code, setCode] = useState(hasCode),
    [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  return (
    <div className="wrap py-10">
      <form
        className="paper mx-auto grid max-w-md gap-5 p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          setPending(true);
          try {
            const data = await requestApi<{ message: string; ok: boolean }>(
              "/api/cuenta",
              { ...fields, mode: reset ? "reset" : "confirm" },
            );
            if (data.ok) {
              signalAccountChange();
              location.replace(weeklyReturn() || "/cuenta");
            } else {
              setMessage(data.message);
              setCode(true);
            }
          } catch (err) {
            setMessage((err as Error).message);
          } finally {
            setPending(false);
          }
        }}
      >
        <h1 className="text-3xl">
          {reset ? "Recuperar contraseña" : "Confirmar mi correo"}
        </h1>
        <p className="text-sm">
          Usa el correo con el que creaste tu cuenta. Al confirmar el código
          entrarás en esa cuenta.
        </p>
        <label>
          Correo electrónico
          <input
            className="field-input mt-1"
            required
            type="email"
            name="email"
            defaultValue={account?.email}
            readOnly={code && !hasCode}
            autoComplete="email"
          />
        </label>
        {code && (
          <>
            <label>
              Código del correo
              <input
                className="field-input mt-1"
                required
                name="token"
                inputMode="numeric"
                pattern="[0-9]{6,10}"
                autoComplete="one-time-code"
              />
            </label>
            {reset && (
              <label>
                Nueva contraseña · mínimo 10 caracteres
                <input
                  className="field-input mt-1"
                  required
                  name="password"
                  type="password"
                  minLength={10}
                  maxLength={72}
                  autoComplete="new-password"
                />
              </label>
            )}
            <button
              type="button"
              className="link-more"
              onClick={() => {
                setCode(false);
                setMessage("");
              }}
            >
              Solicitar otro código
            </button>
          </>
        )}
        <p role="status" className="text-sm">
          {message}
        </p>
        <button disabled={pending} className="pill">
          {pending ? "Espera…" : code ? "Confirmar y entrar" : "Enviar código"}
        </button>
        <Link className="link-more" href={account ? "/cuenta" : "/login"}>
          {account ? "Volver a mi cuenta" : "Volver al acceso"}
        </Link>
      </form>
    </div>
  );
}
