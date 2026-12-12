import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { requestApi } from "../publicar/client";

export function Contact({ selling = false }: { selling?: boolean }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          Tu nombre
          <input
            required
            name="name"
            autoComplete="name"
            minLength={2}
            maxLength={70}
            placeholder="Nombre y apellido"
            className="field-input mt-2 text-base font-normal"
          />
        </label>
        <label>
          WhatsApp
          <input
            required
            name="phone"
            autoComplete="tel"
            type="tel"
            maxLength={25}
            placeholder="099 123 4567"
            className="field-input mt-2 text-base font-normal"
          />
        </label>
      </div>
      <label className="flex items-start gap-3 font-normal leading-relaxed">
        <input
          type="checkbox"
          required
          name="consent"
          className="mt-0.5 size-5 shrink-0 accent-[var(--sea)]"
        />
        <span>
          {selling &&
            "Confirmo que los tickets son míos y puedo transferirlos. "}
          Autorizo al equipo de Guayaquil.app a contactarme por WhatsApp para
          coordinar la venta.{" "}
          <Link
            target="_blank"
            className="sea underline"
            href="/politica-de-privacidad#tickets"
          >
            Privacidad
          </Link>
        </span>
      </label>
    </>
  );
}

export function PrivacyNote() {
  return (
    <p className="flex gap-2 text-sm font-normal text-muted-foreground">
      <ShieldCheck size={18} className="sea shrink-0" /> Solo el equipo verá tu
      nombre y WhatsApp.
    </p>
  );
}

export function useSubmission() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>, details: object) {
    e.preventDefault();
    if (pending) return;
    const fields = new FormData(e.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await requestApi<{ reference: string }>("/api/tickets", {
        ...details,
        name: fields.get("name"),
        phone: fields.get("phone"),
        consent: fields.has("consent"),
        quantity: Number(fields.get("quantity")),
      });
      setReference(result.reference);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }
  return { error, pending, reference, submit };
}

export function Receipt({
  reference,
  selling = false,
}: {
  reference: string;
  selling?: boolean;
}) {
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    receipt.current?.focus({ preventScroll: true });
    receipt.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div
      tabIndex={-1}
      ref={receipt}
      role="status"
      className="grid justify-items-start gap-3 text-base font-normal"
    >
      <span className="sea grid size-11 place-items-center rounded-full bg-secondary">
        <Check size={26} />
      </span>
      <h2 className="text-2xl">
        {selling
          ? "Recibimos tus tickets para revisión"
          : "Recibimos tu consulta"}
      </h2>
      <p>
        {selling
          ? "El equipo revisará los datos y te contactará por WhatsApp antes de publicar el anuncio."
          : "El equipo te contactará por WhatsApp para confirmar la disponibilidad y coordinar la venta. Esta consulta no reserva tickets."}
      </p>
      <p className="text-sm text-muted-foreground">
        Guarda la referencia{" "}
        <strong className="text-foreground">{reference}</strong> para solicitar
        cambios o el retiro a través de{" "}
        <Link className="sea underline" href="/contacto">
          Contacto
        </Link>
        .
      </p>
    </div>
  );
}
