"use client";
import { useEffect, useState } from "react";
import { Check, Eye, ImagePlus } from "lucide-react";
import {
  templates,
  sounds,
  money,
  products,
  design,
  type Theme,
  type Design,
} from "@/lib/shop/model";
import { useShop } from "@/lib/shop/client";
import { Pay } from "../espacios/Pay";
import { Card, Motif } from "./Card";
import css from "./design.module.css";

const blank: Design = {
  theme: "garden",
  occasion: "Boda",
  title: "",
  place: "",
  date: "",
  note: "Nos encantaría compartir este día contigo.",
  photo: "",
  music: "",
};
const draftKey = "gye-invitacion";
type Tier = "free" | "standard" | "premium";
async function photo(file: File) {
  if (file.size > 12000000) throw Error("Elige una imagen de hasta 12 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const side = Math.min(image.width, image.height);
  canvas.width = canvas.height = Math.min(850, side);
  canvas
    .getContext("2d")!
    .drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  image.close();
  const data = canvas.toDataURL("image/jpeg", 0.79);
  if (data.length > 520000) return canvas.toDataURL("image/jpeg", 0.54);
  return data;
}
async function soundtrack(file: File) {
  if (file.size > 1500000 || !file.name.toLowerCase().endsWith(".mp3"))
    throw Error("Usa un MP3 de hasta 1,5 MB.");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
  return "data:audio/mpeg;base64," + data.split(",")[1];
}
export function Studio() {
  const { account, error } = useShop();
  const [d, set] = useState(blank),
    [plan, pick] = useState<Tier>("free"),
    [message, say] = useState(""),
    [upload, load] = useState(false),
    [min, setMin] = useState("");
  useEffect(() => {
    setMin(
      new Date(Date.now() + 16 * 60000 - 5 * 3600000)
        .toISOString()
        .slice(0, 16),
    );
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (
        draft &&
        templates[draft.d?.theme as Theme] &&
        ["free", "standard", "premium"].includes(draft.plan)
      ) {
        set({ ...blank, ...draft.d });
        pick(draft.plan);
        sessionStorage.removeItem(draftKey);
      }
    } catch {}
  }, []);
  function remember() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ d, plan }));
      return true;
    } catch {
      say(
        "No pudimos guardar tu borrador en esta pestaña. Libera espacio o reduce el audio.",
      );
      return !!account?.verified;
    }
  }
  function update(fields: Partial<Design>) {
    set((prev) => ({ ...prev, ...fields }));
    say("");
  }
  const preview = { ...d, music: plan === "premium" ? d.music : "" };
  const complete = design.safeParse(preview).success && d.date >= min;
  async function uploadFile(file: File, which: "music" | "photo") {
    say("");
    load(true);
    try {
      update({
        [which]: await (which === "photo" ? photo(file) : soundtrack(file)),
      });
    } catch (e) {
      say((e as Error).message || "Prueba con otro archivo.");
    } finally {
      load(false);
    }
  }
  const fileInput = (which: "music" | "photo") => (
    <input
      type="file"
      disabled={upload}
      accept={
        which === "music"
          ? "audio/mpeg,.mp3"
          : "image/jpeg,image/webp,image/png"
      }
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void uploadFile(f, which);
        e.target.value = "";
      }}
    />
  );
  return (
    <>
      <div className={css.editor}>
        <form className="min-w-0" onSubmit={(e) => e.preventDefault()}>
          <fieldset>
            <legend className="mb-3 text-xl font-extrabold">
              1. Elige una plantilla
            </legend>
            <div className={css.tiles}>
              {(Object.keys(templates) as Theme[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={k === d.theme}
                  onClick={() =>
                    update({
                      theme: k,
                      occasion:
                        d.occasion === templates[d.theme][1]
                          ? templates[k][1]
                          : d.occasion,
                    })
                  }
                >
                  <span className={css.thumb + " " + css[k]}>
                    <Motif theme={k} />
                  </span>
                  {templates[k][0]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={css.fields + " mt-6 border-t pt-5"}>
            <legend className="float-left w-full text-xl font-extrabold">
              2. Cuenta los detalles
            </legend>
            <div className="grid min-w-0 gap-3 sm:grid-cols-[1fr_1.45fr]">
              <label>
                Celebración
                <input
                  className="field-input"
                  value={d.occasion}
                  onChange={(e) => update({ occasion: e.target.value })}
                  minLength={2}
                  maxLength={35}
                  required
                />
              </label>
              <label>
                Nombre o título
                <input
                  className="field-input"
                  value={d.title}
                  placeholder={templates[d.theme][2]}
                  minLength={2}
                  maxLength={62}
                  required
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
            </div>
            <label>
              Fecha y hora de Guayaquil
              <input
                type="datetime-local"
                required
                className="field-input"
                min={min}
                value={d.date}
                onChange={(e) => update({ date: e.target.value })}
              />
            </label>
            <label>
              Lugar y dirección
              <input
                className="field-input"
                placeholder="Nombre del local, calle y ciudad"
                required
                minLength={2}
                maxLength={130}
                value={d.place}
                onChange={(e) => update({ place: e.target.value })}
              />
            </label>
            <label>
              Mensaje
              <textarea
                className="field-input !py-3"
                rows={2}
                maxLength={240}
                value={d.note}
                onChange={(e) => update({ note: e.target.value })}
              />
            </label>
            <div className="rounded-2xl border border-dashed p-4">
              <label>
                <ImagePlus className="mr-2 inline" size={17} />
                Foto opcional · recorte cuadrado{fileInput("photo")}
              </label>
              {d.photo && (
                <button
                  type="button"
                  onClick={() => update({ photo: "" })}
                  className="link-more mt-2 text-sm"
                >
                  Quitar foto
                </button>
              )}
            </div>
          </fieldset>
          <fieldset className="mt-6 grid gap-2 border-t pt-5">
            <legend className="float-left mb-2 text-xl font-extrabold">
              3. Elige cómo compartir
            </legend>
            {(["free", "standard", "premium"] as const).map((key, i) => (
              <label
                key={key}
                className={
                  "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 " +
                  (plan === key
                    ? "border-[var(--sea)] bg-secondary"
                    : "bg-card")
                }
              >
                <input
                  type="radio"
                  name="plan"
                  checked={plan === key}
                  onChange={() => pick(key)}
                  className="mt-1 size-4 shrink-0 accent-[var(--sea)]"
                />
                <span className="flex-1">
                  <span className="flex flex-wrap justify-between gap-1 font-bold">
                    {["Gratis", "Estándar", "Premium"][i]}{" "}
                    <b>{key === "free" ? "$0" : money(products[key].cents)}</b>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {
                      [
                        "Vista previa con marca de agua. Sin enlace público.",
                        "Enlace sin marca de agua, mapa, cuenta regresiva y lista de asistencia.",
                        "Todo lo de Estándar, música, un QR por persona confirmada y control de ingreso.",
                      ][i]
                    }
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {plan === "premium" && (
            <div className={css.fields + " mt-4"}>
              <label>
                Música al tocar reproducir
                <select
                  className="field-input"
                  value={d.music.startsWith("data:") ? "custom" : d.music}
                  onChange={(e) =>
                    update({ music: e.target.value as Design["music"] })
                  }
                >
                  <option value="">Sin música</option>
                  {Object.entries(sounds).map(([key, v]) => (
                    <option key={key} value={key}>
                      {v}
                    </option>
                  ))}
                  {d.music.startsWith("data:") && (
                    <option value="custom">Mi MP3</option>
                  )}
                </select>
              </label>
              <label>
                O sube tu MP3 autorizado · máximo 1,5 MB{fileInput("music")}
              </label>
            </div>
          )}
          {message && (
            <p role="alert" className="mt-4 text-sm">
              {message}
            </p>
          )}
          <a
            className="link-more mt-5 inline-flex items-center gap-2"
            href="#muestra"
          >
            <Eye size={17} />
            Revisar la muestra
          </a>
          {plan !== "free" && (
            <>
              <p className="mt-3 text-sm text-muted-foreground">
                Hasta 1.000 respuestas, una por navegador. Los datos quedan
                fijos al pagar. Quien reciba el enlace podrá ver la invitación y
                responder. Puedes pausar el enlace desde Mis compras.
              </p>
              {!complete && (
                <p className="mt-3 text-sm">
                  Completa el nombre, el lugar y una fecha al menos 15 minutos
                  en el futuro. Evita los signos &lt; y &gt;.
                </p>
              )}
              {error ? (
                <p role="alert">{error}</p>
              ) : (
                <Pay
                  product={plan}
                  account={account}
                  disabled={upload || !complete}
                  remember={remember}
                  order={{ action: "invite", design: preview }}
                />
              )}
            </>
          )}
        </form>
        <aside id="muestra" className={css.rail + " scroll-mt-5"}>
          <div className={css.panel}>
            <Card d={preview} preview />
          </div>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Check size={16} />
            Vista previa gratuita · La muestra cambia mientras escribes
          </p>
        </aside>
      </div>
    </>
  );
}
