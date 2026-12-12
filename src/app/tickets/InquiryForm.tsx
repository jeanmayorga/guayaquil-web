"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import type { Offer } from "@/lib/tickets/catalog";
import { Contact, PrivacyNote, Receipt, useSubmission } from "./Contact";

export function InquiryForm({ offer }: { offer: Offer }) {
  const [open, setOpen] = useState(false);
  const { submit, pending, error, reference } = useSubmission();
  if (reference) return <Receipt reference={reference} />;
  if (!open)
    return (
      <button className="pill" onClick={() => setOpen(true)}>
        <MessageCircle size={17} /> Me interesa
      </button>
    );
  return (
    <form
      method="post"
      className="text-sm font-bold"
      onSubmit={(e) => submit(e, { action: "inquire", id: offer.id })}
    >
      <fieldset disabled={pending} className="grid min-w-0 gap-4 border-t pt-4">
        <h3 className="text-xl">Consulta al equipo</h3>
        <PrivacyNote />
        <label>
          ¿Cuántos tickets quieres?
          <select
            className="field-input mt-2 text-base font-normal"
            name="quantity"
          >
            {Array.from({ length: offer.quantity }, (_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </select>
        </label>
        <Contact />
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-4">
          <button className="pill">
            {pending ? "Enviando…" : "Enviar consulta"}
          </button>
          <button
            type="button"
            className="link-more"
            onClick={() => setOpen(false)}
          >
            Cancelar
          </button>
        </div>
      </fieldset>
    </form>
  );
}
