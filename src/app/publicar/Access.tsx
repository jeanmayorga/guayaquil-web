import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarPlus,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { weeklyReturn, returnQuery } from "@/lib/weekly/return";
import { metricsAllowed, signupArrival } from "@/lib/city/acquisition";
import { signalAccountChange } from "../mis-planes/store";
import { request } from "./client";

export function Access({ team = false }: { team?: boolean }) {
  const router = useRouter();
  const register = usePathname() !== "/login" && !team;
  const [allowSharing, setAllowSharing] = useState(false);
  useEffect(() => {
    setAllowSharing(metricsAllowed());
  }, []);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await request<{ confirm?: boolean }>("/acceso", {
        action: register ? "register" : "login",
        ...(register && metricsAllowed() && form.has("shareActivity")
          ? { shareActivity: true, arrival: signupArrival() }
          : {}),
        email: String(form.get("email")).trim(),
        password: form.get("password"),
      });
      if (!result.confirm) signalAccountChange();
      const admin =
        window.location.pathname === "/login" &&
        new URLSearchParams(window.location.search).get("volver") ===
          "administracion";
      window.location.replace(
        result.confirm
          ? "/cuenta" + returnQuery()
          : team
            ? "/tickets/revision"
            : admin
              ? "/administracion"
              : weeklyReturn() || "/publicar",
      );
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid overflow-hidden rounded-[1.65rem] border bg-card md:grid-cols-[1.1fr_1fr]">
        <div className="relative isolate flex flex-col overflow-hidden bg-[#ffe8b7] text-[#0b303c]">
          <div className="px-6 pt-7 sm:px-10 sm:pt-10 lg:px-14 lg:pt-14">
            <p className="eyebrow !text-[#075851]">
              <CalendarPlus size={17} />{" "}
              {team ? "Equipo de Guayaquil.app" : "Tu cuenta de Guayaquil.app"}
            </p>
            <h1 className="page-title mt-4">
              {team ? "Revisión de tickets" : "Organiza en Guayaquil"}
            </h1>
            <p className="mt-4 max-w-sm text-pretty leading-relaxed md:text-lg">
              {team
                ? "Acceso privado para revisar anuncios y coordinar las consultas de compra."
                : "Guarda tus favoritos y ábrelos en cualquier dispositivo. También puedes crear invitaciones, publicar eventos o registrar tu negocio."}
            </p>
          </div>
          <div className="relative mt-3 aspect-[3.2] w-full flex-1 max-md:max-h-36 md:aspect-[2.16]">
            <Image
              src="/guayaquil-rio.png"
              alt=""
              fill
              preload
              sizes="(min-width:768px) 600px, 94vw"
              className="object-cover object-[center_48%] [mask-image:linear-gradient(transparent,black_20%)]"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-16">
          <form method="post" onSubmit={enter}>
            <h2 className="mb-2 text-3xl font-extrabold">
              {register ? "Crea tu cuenta" : "Inicia sesión"}
            </h2>
            {!team && (
              <p className="mb-6 mt-2 text-muted-foreground">
                {register ? "¿Ya tienes cuenta?" : "¿Primera vez aquí?"}{" "}
                <Link
                  href={register ? "/login" : "/publicar"}
                  scroll={false}
                  replace
                  className="sea font-bold underline underline-offset-4"
                  onNavigate={(event) => {
                    if (pending) event.preventDefault();
                    else if (returnQuery()) {
                      event.preventDefault();
                      location.assign(
                        (register ? "/login" : "/publicar") + returnQuery(),
                      );
                    }
                  }}
                >
                  {register ? "Iniciar sesión" : "Crear cuenta"}
                </Link>
              </p>
            )}
            <label className="block text-sm font-bold" htmlFor="email">
              Correo electrónico
            </label>
            <div className="relative mb-4 mt-2">
              <Mail
                aria-hidden
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={19}
              />
              <input
                id="email"
                name="email"
                className="field-input pl-12 text-base"
                type="email"
                required
                maxLength={254}
                autoComplete="username"
                placeholder="tu@correo.com"
                disabled={pending}
              />
            </div>
            <label className="block text-sm font-bold" htmlFor="password">
              Contraseña
            </label>
            <div className="relative mb-4 mt-2">
              <LockKeyhole
                aria-hidden
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={18}
              />
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                className="field-input px-12 text-base"
                required
                minLength={register ? 10 : 1}
                maxLength={72}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={
                  register ? "Mínimo 10 caracteres" : "Tu contraseña"
                }
                disabled={pending}
              />
              <button
                className="absolute right-0 top-0 grid size-12 place-items-center text-muted-foreground"
                type="button"
                aria-label={
                  visible ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {register && (
              <p className="mb-4 text-sm text-muted-foreground">
                Puedes preparar borradores. Confirma tu correo antes de enviar
                eventos o negocios a revisión.
              </p>
            )}
            {register && allowSharing && (
              <label className="mb-4 flex items-start gap-2 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  name="shareActivity"
                  className="mt-1 size-4 shrink-0"
                />
                <span>
                  Permito que el equipo vea en mi cuenta cómo llegué, las
                  páginas públicas que abro y mis favoritos para mejorar la web.
                  Es opcional y puedo retirarlo en Mis planes.
                </span>
              </label>
            )}
            <Link
              onNavigate={(event) => {
                const back = returnQuery();
                if (back) {
                  event.preventDefault();
                  router.push(
                    "/cuenta" + back + (register ? "" : "&recuperar=1"),
                  );
                }
              }}
              href={register ? "/cuenta" : "/cuenta?recuperar=1"}
              className="link-more mb-4 text-sm"
            >
              {register ? "Confirmar mi correo" : "Olvidé mi contraseña"}
            </Link>
            {error && (
              <p
                role="alert"
                className="mb-3 text-sm font-bold text-destructive"
              >
                {error}
              </p>
            )}
            <button
              disabled={pending}
              className="pill min-h-12 w-full text-base disabled:opacity-70"
            >
              {pending
                ? "Entrando…"
                : register
                  ? "Crear cuenta"
                  : "Iniciar sesión"}{" "}
              <ArrowRight size={18} />
            </button>
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
              Tu correo es privado. Consulta los{" "}
              <Link href="/terminos" className="sea underline">
                términos de uso
              </Link>{" "}
              y la{" "}
              <Link href="/politica-de-privacidad" className="sea underline">
                política de privacidad
              </Link>
              .
            </p>
          </form>
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {team
          ? "¿Necesitas ayuda con el acceso?"
          : "¿Necesitas ayuda para publicar?"}{" "}
        <Link
          className="sea font-bold hover:underline"
          href={team ? "/contacto" : "/contacto#publicar"}
        >
          Escríbenos
        </Link>
      </p>
    </div>
  );
}
