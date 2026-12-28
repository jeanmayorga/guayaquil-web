import { expect, test } from "bun:test";
import { sendApproval } from "../src/lib/local/approval-mail";
import {
  payBack,
  paymentPath,
  resolvePayment,
} from "../src/lib/local/payment-link";
import { account, publish } from "../src/components/navigation";
import { returnQuery, weeklyReturn } from "../src/lib/weekly/return";

const campaign = "30000000-0000-4000-8000-000000000044";
const id = "30000000-0000-4000-8000-000000000046";
const job = {
  campaign,
  email: "local@example.invalid",
  target: "gye-barrio-urdesa",
};
test("Accesos para crear y consultar anuncios", () => {
  expect(publish.find((item) => item.href === "/publicidad")?.label).toBe(
    "Anúnciate aquí",
  );
  expect(account.find((item) => item.label === "Mis anuncios")?.href).toBe(
    "/negocios#solicitudes",
  );
});
test("Correo de aprobación con enlace al anuncio y una clave por campaña", async () => {
  const sent = [];
  async function send(url, options) {
    sent.push({ url, options });
    return Response.json({ id });
  }
  for (let i = 0; i < 2; i++)
    expect(await sendApproval(job, "test", send)).toBe(id);
  expect(sent[0]).toEqual(
    expect.objectContaining({ url: "https://api.resend.com/emails" }),
  );
  const first = sent[0].options;
  expect(first.headers["Idempotency-Key"]).toBe("patrocinio/" + campaign);
  expect(sent[1].options.headers["Idempotency-Key"]).toBe(
    first.headers["Idempotency-Key"],
  );
  expect(sent[1].options.body).toBe(first.body);
  const message = JSON.parse(first.body);
  expect(message.subject).toBe("¡Tu anuncio fue aprobado!");
  expect(message.to).toEqual([job.email]);
  expect(message.from).toBe("Guayaquil.app <cuenta@guayaquil.app>");
  for (const body of [message.text, message.html]) {
    expect(body).toContain(
      "https://www.guayaquil.app/publicidad/pagar?solicitud=" + campaign,
    );
    expect(body).toContain("Pagar $100 y publicar mi anuncio");
    expect(body).not.toMatch(/patrocin|ppls\.me|\[PRUEBA\]/i);
    expect(body).toContain("30 días");
    expect(body).toContain("Urdesa");
    expect(body).not.toContain(job.email);
    expect(body).not.toContain("payphonetodoesposible");
  }
  for (const diff of [
    { campaign: "otro" },
    { target: "desconocido" },
    { title: "texto externo" },
    { email: "correo\nBcc: a@example.org" },
  ])
    expect(await sendApproval({ ...job, ...diff }, "test", send)).toBeNull();
  expect(sent).toHaveLength(2);
});
test("Un fallo de correo no se registra como enviado", async () => {
  for (const send of [
    async () => {
      throw Error();
    },
    async () => Response.json({ id }, { status: 429 }),
    async () => Response.json({}),
  ]) {
    expect(await sendApproval(job, "test", send)).toBeNull();
  }
});
test("Retorno tras autenticación al pago o al borrador sin redirecciones abiertas", () => {
  const prev = globalThis.window;
  try {
    const back = payBack(campaign);
    for (const [value, url] of [
      [back, paymentPath(campaign)],
      ["mis-anuncios", "/negocios#solicitudes"],
      ["negocios", "/negocios#editor"],
      ["anuncio-gye-barrio-urdesa", "/publicidad?espacio=gye-barrio-urdesa"],
      ["anuncio-comer", "/publicidad?espacio=comer"],
    ]) {
      globalThis.window = { location: { search: "?volver=" + value } };
      expect(returnQuery()).toBe("?volver=" + value);
      expect(weeklyReturn()).toBe(url);
    }
    for (const value of [
      "pago-https://example.com",
      "anuncio-//example.org",
      back + "/otro",
      "pago-abc",
    ]) {
      globalThis.window = { location: { search: "?volver=" + value } };
      expect(resolvePayment(value)).toBeNull();
      expect(weeklyReturn()).toBeNull();
      expect(returnQuery()).toBe("");
    }
  } finally {
    if (prev) globalThis.window = prev;
    else delete globalThis.window;
  }
});

import {
  routeSpace,
  routeUntil,
  adLink,
  salesEnd,
  end,
} from "../src/lib/local/monigotes-ad";
import { returnPath } from "../src/lib/weekly/return";
test("El anuncio de monigotes tiene cierre fijo y vuelve al formulario especial", async () => {
  expect(returnPath("anuncio-" + routeSpace.id)).toBe("/publicidad/monigotes");
  expect(adLink("0991234567")).toBe("https://wa.me/593991234567");
  expect(adLink("javascript:alert(1)")).toBe("");
  expect(adLink("https://x:y@example.org")).toBe("");
  expect(end - salesEnd).toBe(900000);
  expect(new Date(end).toISOString()).toBe("2027-01-02T05:00:00.000Z");
  let mail;
  await sendApproval(
    { ...job, target: routeSpace.id },
    "test",
    async (_, o) => {
      mail = JSON.parse(o.body);
      return Response.json({ id });
    },
  );
  expect(mail.text).toContain(routeUntil);
  expect(mail.html).not.toContain("30 días");
});
