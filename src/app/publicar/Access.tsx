import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarPlus,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { weeklyReturn, returnPath, returnQuery } from "@/lib/weekly/return";
import { metricsAllowed, signupArrival } from "@/lib/city/acquisition";
import { signalAccountChange } from "../mis-planes/store";
import { request } from "./client";

export function Access({ team = false }: { team?: boolean }) {
  const path = usePathname();
  const search = useSearchParams();
  const publishing = path === "/publicar";
  const register = !team && (publishing || search.get("registro") === "1");
  const back =
    returnQuery(search.get("volver")) || (publishing ? "?volver=publicar" : "");
  const suffix = back.replace("?", "&");
  const confirmUrl = "/cuenta?confirmar=1" + suffix;
  const [share, setShare] = useState(false);
  function signupOptions() {
    return share && !team && metricsAllowed()
      ? { shareActivity: true, arrival: signupArrival() }
      : {};
  }
  const [allowSharing, setAllowSharing] = useState(false);
  useEffect(() => {
    setAllowSharing(metricsAllowed());
  }, []);
  const [visible, setVisible] = useState(false);
  const [method, setMethod] = useState<"email" | "google" | null>(null);
  const pending = method !== null;
  const [error, setError] = useState(() => {
    if (search.get("google") === "cancelado")
      return "Cancelaste el acceso con Google. Puedes volver a intentarlo.";
    if (search.get("google") === "error")
      return "No pudimos completar el acceso con Google. Vuelve a intentarlo o usa tu correo.";
    return "";
  });

  async function google() {
    if (pending) return;
    setMethod("google");
    setError("");
    try {
      const page = search.get("volver");
      const { url } = await request<{ url: string }>("/google", {
        from: path,
        ...signupOptions(),
        volver: returnPath(page) ? page : null,
      });
      window.location.replace(url);
    } catch (err) {
      setError((err as Error).message);
      setMethod(null);
    }
  }

  async function enter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = new FormData(e.currentTarget);
    setMethod("email");
    setError("");
    try {
      const result = await request<{ confirm?: boolean }>("/acceso", {
        action: register ? "register" : "login",
        ...(register ? signupOptions() : {}),
        email: String(form.get("email")).trim(),
        password: form.get("password"),
      });
      if (!result.confirm) signalAccountChange();
      window.location.replace(
        result.confirm
          ? confirmUrl
          : team
            ? "/tickets/revision"
            : weeklyReturn() || (publishing ? "/publicar" : "/cuenta"),
      );
    } catch (err) {
      setError((err as Error).message);
      setMethod(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid overflow-hidden rounded-[1.65rem] border bg-card md:grid-cols-[1.1fr_1fr]">
        <div className="relative isolate hidden flex-col overflow-hidden bg-[#ffe8b7] text-[#0b303c] md:flex">
          <div className="px-6 pt-7 sm:px-10 sm:pt-10 lg:px-14 lg:pt-14">
            <p className="eyebrow !text-[#075851]">
              <CalendarPlus size={17} />{" "}
              {team ? "Equipo de Guayaquil.app" : "Tu cuenta de Guayaquil.app"}
            </p>
            <p className="page-title mt-4">
              {team
                ? "Revisión de tickets"
                : publishing
                  ? "Publica tu evento"
                  : "Tus planes en un solo lugar"}
            </p>
            <p className="mt-4 max-w-sm text-pretty leading-relaxed md:text-lg">
              {team
                ? "Acceso privado para revisar anuncios y coordinar las consultas de compra."
                : "Guarda tus favoritos y ábrelos en cualquier dispositivo. También puedes crear invitaciones, publicar eventos o registrar tu negocio."}
            </p>
          </div>
          <div className="relative mt-3 aspect-[2.16] w-full flex-1">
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
            {search.get("salida") === "1" && (
              <p
                role="status"
                className="sea mb-5 rounded-xl bg-accent px-4 py-3 text-sm font-bold"
              >
                Cerraste sesión en este dispositivo.
              </p>
            )}
            {team && (
              <p className="eyebrow mb-4 md:hidden">Revisión de tickets</p>
            )}
            {publishing && (
              <p className="eyebrow mb-4 md:hidden">Publica tu evento</p>
            )}
            <h1 className="mb-2 text-3xl font-extrabold">
              {register ? "Crea tu cuenta" : "Inicia sesión"}
            </h1>
            {!team && (
              <p className="mb-6 mt-2 text-muted-foreground">
                {register ? "¿Ya tienes cuenta?" : "¿Primera vez aquí?"}{" "}
                <Link
                  href={
                    register ? "/login" + back : "/login?registro=1" + suffix
                  }
                  scroll={false}
                  replace
                  className="sea font-bold underline underline-offset-4"
                  onNavigate={(event) => {
                    if (pending) event.preventDefault();
                  }}
                >
                  {register ? "Iniciar sesión" : "Crear cuenta"}
                </Link>
              </p>
            )}
            {!team && allowSharing && (
              <details open={register} className="mb-4 text-sm">
                <summary className="cursor-pointer font-medium text-muted-foreground">
                  Privacidad al registrarte ·{" "}
                  {share ? "Compartida" : "Opcional"}
                </summary>
                <label className="mt-3 flex items-start gap-2 leading-relaxed">
                  <input
                    type="checkbox"
                    name="shareActivity"
                    checked={share}
                    onChange={(e) => setShare(e.target.checked)}
                    disabled={pending}
                    className="mt-1 size-4 shrink-0"
                  />
                  <span>
                    Si creo una cuenta, permito al equipo ver cómo llegué, mis
                    visitas a páginas públicas y mis favoritos para mejorar la
                    web. Es opcional y puedo cambiarlo en Mi cuenta.
                  </span>
                </label>
              </details>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={google}
              className="mt-2 flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-white px-4 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-[#f2f2f2] disabled:opacity-70"
            >
              <Image src="/google.svg" width={20} height={20} alt="" />
              {method === "google"
                ? "Abriendo Google…"
                : "Continuar con Google"}
            </button>
            {error && (
              <p
                role="alert"
                className="mt-3 text-sm font-bold text-destructive"
              >
                {error}
              </p>
            )}
            <div className="my-5 flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex-1 border-t" />
              o usa tu correo
              <span className="flex-1 border-t" />
            </div>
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
            <Link
              href={register ? confirmUrl : "/cuenta?recuperar=1" + suffix}
              className="link-more mb-4 text-sm"
            >
              {register ? "Confirmar mi correo" : "Olvidé mi contraseña"}
            </Link>
            <button
              disabled={pending}
              className="pill min-h-12 w-full text-base disabled:opacity-70"
            >
              {method === "email"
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
        {!publishing
          ? "¿Necesitas ayuda con el acceso?"
          : "¿Necesitas ayuda para publicar?"}{" "}
        <Link
          className="sea font-bold hover:underline"
          href={!publishing ? "/contacto" : "/contacto#publicar"}
        >
          Escríbenos
        </Link>
      </p>
    </div>
  );
}
