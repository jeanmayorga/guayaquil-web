"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import { account as destinations } from "@/components/navigation";
import { ModeToggle } from "@/components/mode-toggle";
import { refreshPlans, usePlansState } from "../mis-planes/store";
import { requestApi } from "../publicar/client";
import { useLogout } from "./logout";
import { Privacy } from "./Privacy";

type Details = {
  email: string;
  google: boolean;
  emailLogin: boolean;
  verified: boolean;
  team: boolean;
};

function AccessDetails({ email }: { email: string }) {
  const [details, setDetails] = useState<Details>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    requestApi<Details>("/api/cuenta")
      .then((result) => {
        if (!active) return;
        if (email !== result.email) {
          setError("Cambió tu sesión. Actualiza la página.");
          void refreshPlans();
          return;
        }
        setDetails(result);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [email]);

  if (error)
    return (
      <p role="alert">
        {error}{" "}
        <button className="link-more" onClick={() => location.reload()}>
          Reintentar
        </button>
      </p>
    );
  if (!details) return <p role="status">Consultando tus datos de acceso…</p>;
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      {details.google && (
        <p>
          {details.emailLogin
            ? "También puedes entrar con Google."
            : "Entras con Google. Puedes cambiar tu contraseña en tu cuenta de Google."}
        </p>
      )}
      {details.emailLogin && (
        <Link href="/cuenta?recuperar=1" className="link-more">
          Cambiar contraseña
        </Link>
      )}
      <div className="border-t pt-4">
        {details.verified ? (
          <p className="sea flex items-center gap-2 font-bold">
            <CheckCircle2 size={18} aria-hidden />
            Correo confirmado para publicar
          </p>
        ) : (
          <>
            <p>
              Para enviar eventos o negocios a revisión, primero confirma tu
              correo.
            </p>
            <Link href="/cuenta?confirmar=1" className="link-more mt-2">
              Confirmar mi correo
            </Link>
          </>
        )}
      </div>
      {details.team && (
        <Link className="link-more" href="/administracion">
          Panel editorial <ChevronRight size={16} aria-hidden />
        </Link>
      )}
    </div>
  );
}

const activity = [
  { href: "/mis-planes", label: "Mis planes", icon: Heart },
  ...destinations.filter(({ href }) => href !== "/cuenta"),
  { href: "/negocios#editor", label: "Mis negocios", icon: Store },
];

export function Profile() {
  const { account, ready, busy, error } = usePlansState();
  const { leaving, leave, error: logoutError } = useLogout();
  const router = useRouter();
  useEffect(() => {
    if (ready && !account) router.replace("/login");
  }, [ready, account, router]);

  if (!account && !error)
    return (
      <p role="status" className="wrap py-10">
        Abriendo tu cuenta…
      </p>
    );
  return (
    <div className="wrap google-auto-adsense-exclude max-w-5xl py-5 md:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="page-title">Mi cuenta</h1>
          {account && (
            <p className="mt-2 break-all font-medium text-muted-foreground">
              {account.email}
            </p>
          )}
        </div>
        <button
          className="chip min-h-11 text-destructive dark:text-red-300"
          onClick={leave}
          disabled={busy || leaving}
        >
          <LogOut size={17} aria-hidden />
          {leaving ? "Cerrando sesión…" : "Cerrar sesión"}
        </button>
      </div>
      {logoutError && (
        <p role="alert" className="mb-4 text-destructive">
          {logoutError}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4">
          {error}{" "}
          <button className="link-more" onClick={() => void refreshPlans()}>
            Reintentar
          </button>{" "}
          {!account && (
            <Link className="link-more" href="/login">
              Iniciar sesión
            </Link>
          )}
        </p>
      )}
      {account && (
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div className="grid min-w-0 gap-5">
            <section className="paper p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-xl">
                <ShieldCheck className="sea" size={22} aria-hidden />
                Acceso y seguridad
              </h2>
              <AccessDetails email={account.email} key={account.scope} />
            </section>
            <section className="paper p-5 sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-xl">
                <SlidersHorizontal className="sea" size={20} aria-hidden />
                Preferencias
              </h2>
              <Privacy />
              <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm font-bold">
                Tema de la web <ModeToggle />
              </div>
            </section>
          </div>
          <section className="paper p-5 sm:p-6">
            <h2 className="mb-3 text-xl">Mi actividad</h2>
            <ul className="divide-y">
              {activity.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="flex min-h-14 items-center gap-3 py-2 text-sm font-bold hover:underline sm:text-base"
                  >
                    <span className="sea grid size-9 shrink-0 place-items-center rounded-full bg-accent">
                      <Icon size={18} aria-hidden />
                    </span>
                    {label}
                    {href === "/mis-planes" && (
                      <span className="sea text-sm">
                        {account.saved.length}
                      </span>
                    )}
                    <ChevronRight
                      className="ml-auto shrink-0 text-muted-foreground"
                      size={17}
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
