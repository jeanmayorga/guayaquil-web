import { publicName } from "@/lib/urls";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  CalendarDays,
  ImagePlus,
  MapPin,
  Save,
  Send,
  Star,
  Trash2,
} from "lucide-react";
import {
  empty,
  imagePath,
  maxBytes,
  maxImages,
  validationMessage,
  type Fields,
  type OwnedEvent,
} from "@/lib/organizer/event";
import { categories } from "../events/discover";
import { sessionLabel } from "../events/sessions";
import { request, type Result } from "./client";

type Photo = { src: string; key?: string; file?: File };
type Props = {
  item?: OwnedEvent;
  onCancel: () => void;
  onSave: (result: Result, message: string) => void;
};

export default function Editor({ item, onCancel, onSave }: Props) {
  const [id] = useState(() => item?.id ?? crypto.randomUUID());
  const [values, setValues] = useState<Fields>(item?.fields ?? empty);
  const [photos, setPhotos] = useState<Photo[]>(() =>
    (item?.images ?? []).map((key) => ({ src: imagePath(key), key })),
  );
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [dirty, setDirty] = useState(false);
  const blobs = useRef(new Set<string>());
  const uploaded = useRef(new Map<File, string>());
  const saving = useRef(false);
  const live = item?.published;
  const busy = !!progress;

  useEffect(() => {
    const urls = blobs.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      if (!saving.current) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function field(key: keyof Fields) {
    return {
      name: key,
      className: "field-input mt-1.5 text-base font-normal",
      value: values[key],
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => {
        setDirty(true);
        setError("");
        setValues({ ...values, [key]: e.target.value });
      },
    };
  }

  function changePhotos(next: Photo[]) {
    setPhotoError("");
    setDirty(true);
    setPhotos(next);
  }

  function add(files: File[]) {
    if (!files.length) return;
    if (files.length + photos.length > maxImages)
      return setPhotoError("Puedes añadir hasta cinco imágenes en total.");
    if (
      files.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          !f.size ||
          f.size > maxBytes,
      )
    )
      return setPhotoError("Usa fotos JPG, PNG o WebP de hasta 4 MB cada una.");
    changePhotos([
      ...photos,
      ...files.map((file) => {
        const src = URL.createObjectURL(file);
        blobs.current.add(src);
        return { file, src };
      }),
    ]);
  }

  function remove(photo: Photo) {
    if (photo.file) {
      URL.revokeObjectURL(photo.src);
      blobs.current.delete(photo.src);
      uploaded.current.delete(photo.file);
    }
    changePhotos(photos.filter((p) => p !== photo));
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving.current) return;
    const draft =
      !live &&
      (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") !==
        "publish";
    const message = validationMessage(values, !draft);
    if (message) return setError(message);
    saving.current = true;
    setError("");
    try {
      const images: string[] = [];
      for (const { file, key } of photos) {
        if (key) images.push(key);
        if (file) {
          let uploadedName = uploaded.current.get(file);
          if (!uploadedName) {
            setProgress(
              "Subiendo imagen " +
                (images.length + 1) +
                " de " +
                photos.length +
                "…",
            );
            uploadedName = (await request<{ name: string }>("/imagenes", file))
              .name;
            uploaded.current.set(file, uploadedName);
          }
          images.push(uploadedName);
        }
      }
      setProgress("Guardando…");
      const result = await request<Result>("", {
        id,
        version: item?.version ?? 0,
        action: draft ? "draft" : "publish",
        fields: values,
        images,
      });
      onSave(
        result,
        draft
          ? "Borrador guardado."
          : "Recibimos tu propuesta para revisión editorial.",
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      saving.current = false;
      setProgress("");
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <button
        className="link-more mb-4"
        disabled={busy}
        onClick={() => {
          if (!dirty || window.confirm("¿Salir sin guardar los cambios?"))
            onCancel();
        }}
      >
        <ArrowLeft size={17} /> Mis eventos
      </button>
      <h1 className="page-title">{item ? "Editar evento" : "Crear evento"}</h1>
      <p className="mt-3 text-muted-foreground">
        {live
          ? "Al guardar, los cambios aparecerán en la ficha pública."
          : "Para guardar un borrador solo necesitas el nombre."}
      </p>
      <form
        className="mt-8 grid min-w-0 items-start gap-6 lg:grid-cols-[1.55fr_1fr]"
        onSubmit={submit}
      >
        <fieldset
          disabled={busy}
          className="min-w-0 space-y-5 text-sm font-bold lg:col-start-1"
        >
          <div className="paper grid min-w-0 gap-5 p-5 md:p-7">
            <h2 className="text-2xl">Acerca del evento</h2>
            <label>
              Nombre del evento
              <input
                {...field("name")}
                placeholder="Ej. Festival de música en el río"
                required
                minLength={3}
                maxLength={120}
              />
            </label>
            {!live && (
              <label>
                Enlace del evento (opcional)
                <input
                  {...field("publicSlug")}
                  value={values.publicSlug ?? ""}
                  maxLength={72}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  placeholder={publicName(values.name) || "festival-del-rio"}
                />
                <span className="mt-1 block break-all text-xs font-normal text-muted-foreground">
                  guayaquil.app/eventos/
                  {publicName(values.publicSlug || values.name) ||
                    "festival-del-rio"}{" "}
                  · Se confirma al publicar. Si ya existe, añadiremos el lugar o
                  la fecha.
                </span>
              </label>
            )}
            <div className="grid min-w-0 gap-5 sm:grid-cols-2">
              <label>
                Organizador
                <input
                  {...field("organizer")}
                  placeholder="Nombre público"
                  maxLength={90}
                />
              </label>
              <label>
                Categoría
                <select {...field("category")}>
                  <option value="">Elige una categoría</option>
                  {Object.entries(categories).map(([key, title]) => (
                    <option key={key} value={key}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Descripción
              <textarea
                {...field("description")}
                className="field-input mt-1.5 block py-3 text-base font-normal"
                rows={5}
                maxLength={4000}
                placeholder="Cuéntanos qué pasará y a quién va dirigido. Incluye restricciones de edad, acceso y otros detalles útiles."
              />
            </label>
          </div>

          <div className="paper grid min-w-0 gap-5 p-5 md:p-7">
            <div>
              <h2 className="text-2xl">Fecha y lugar</h2>
              <p className="mt-1 font-normal text-muted-foreground">
                Usa la hora de Ecuador continental.
              </p>
            </div>
            <div className="grid min-w-0 gap-5 sm:grid-cols-2">
              <label className="min-w-0">
                Inicio
                <input
                  {...field("start")}
                  type="datetime-local"
                  min="2000-01-01T00:00"
                  max="2099-12-31T23:59"
                />
              </label>
              <label className="min-w-0">
                Cierre (opcional)
                <input
                  {...field("end")}
                  type="datetime-local"
                  min="2000-01-01T00:00"
                  max="2099-12-31T23:59"
                />
              </label>
            </div>
            <label>
              Lugar y dirección
              <input
                {...field("location")}
                placeholder="Recinto, dirección y ciudad"
                maxLength={180}
              />
            </label>
            <label>
              Precio en USD (opcional)
              <input
                {...field("price")}
                type="number"
                inputMode="decimal"
                min="0"
                max="99999.99"
                step="0.01"
                placeholder="Por confirmar"
              />
              <span className="mt-1 block font-normal text-muted-foreground">
                Escribe 0 si la entrada es gratuita. Déjalo vacío si aún no hay
                precio.
              </span>
            </label>
            <label>
              Enlace de entradas (opcional)
              <input
                {...field("url")}
                type="url"
                maxLength={1024}
                placeholder="https://www.ticketshow.com.ec/…"
              />
              <span className="mt-1 block font-normal text-muted-foreground">
                Aceptamos enlaces HTTPS de Meet2Go, TicketShow, Ticket Éxito,
                Smarticket, BuenPlan y One More Ticket.
              </span>
            </label>
          </div>

          <div className="paper min-w-0 p-5 md:p-7">
            <h2 className="text-2xl">Portada y fotos</h2>
            <p className="mb-4 mt-2 font-normal leading-relaxed text-muted-foreground">
              Hasta cinco imágenes JPG, PNG o WebP de 4 MB cada una. Sube solo
              material que estés autorizado a compartir.
            </p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, i) => (
                <li className="min-w-0" key={photo.src}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
                    <Image
                      fill
                      unoptimized
                      src={photo.src}
                      alt={"Imagen " + (i + 1)}
                      className="object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => remove(photo)}
                      className="absolute right-2 top-2 rounded-full bg-card p-2.5 shadow-sm"
                      aria-label={"Quitar imagen " + (i + 1)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!i}
                    className="sea mt-1 inline-flex items-center gap-1 py-2 text-xs sm:text-sm enabled:hover:underline"
                    onClick={() =>
                      changePhotos([
                        photo,
                        ...photos.filter((p) => p !== photo),
                      ])
                    }
                  >
                    <Star size={14} fill={i ? "none" : "currentColor"} />
                    {i ? "Usar de portada" : "Portada"}
                  </button>
                </li>
              ))}
            </ul>
            {photos.length < maxImages && (
              <label className="sea flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-accent/40 hover:border-current focus-within:ring-2 focus-within:ring-ring">
                <ImagePlus size={22} /> Añadir imágenes
                <input
                  type="file"
                  multiple
                  className="sr-only"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    add(Array.from(e.target.files ?? []));
                    e.target.value = "";
                  }}
                />
              </label>
            )}
            {photoError && (
              <p role="alert" className="mt-3 text-destructive">
                {photoError}
              </p>
            )}
          </div>
        </fieldset>

        <aside className="min-w-0 lg:sticky lg:top-5 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <p className="eyebrow mb-3">Vista previa</p>
          <div className="paper overflow-hidden">
            <div className="relative aspect-[1.65] bg-muted">
              <Image
                fill
                loading="eager"
                src={photos[0]?.src || "/guayaquil-rio.png"}
                unoptimized={!!photos.length}
                sizes="(min-width: 1024px) 420px, 90vw"
                alt=""
                className="object-cover"
              />
            </div>
            <div className="space-y-2 p-5 [overflow-wrap:anywhere]">
              <p className="sea text-sm font-bold">
                {categories[values.category as keyof typeof categories] ||
                  "Evento"}
              </p>
              <h2 className="text-2xl">{values.name || "Nombre del evento"}</h2>
              {values.organizer && (
                <p className="text-sm">Organiza {values.organizer}</p>
              )}
              <p className="flex items-center gap-2 pt-2 text-sm">
                <CalendarDays size={17} className="sea shrink-0" />
                {values.start.length === 16
                  ? sessionLabel(values.start + ":00")
                  : "Fecha por confirmar"}
              </p>
              <p className="flex items-center gap-2 text-sm">
                <MapPin size={17} className="sea shrink-0" />
                {values.location || "Lugar por confirmar"}
              </p>
              <p className="font-bold">
                {values.price === ""
                  ? "Precio por confirmar"
                  : +values.price === 0
                    ? "Gratis"
                    : "$" +
                      (Number.isInteger(+values.price)
                        ? +values.price
                        : (+values.price).toFixed(2))}
              </p>
            </div>
          </div>
        </aside>
        <div className="min-w-0 lg:col-start-1">
          {error && (
            <p role="alert" className="mb-4 font-bold text-destructive">
              {error}
            </p>
          )}
          {busy ? (
            <p className="sea py-2 font-bold" role="status">
              {progress}
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                La publicación básica es gratis. Tras la aprobación, podrás
                destacar tu evento en Descubrir por $10 hasta 7 días.
              </p>
              <div className="flex flex-wrap justify-end gap-2 max-sm:flex-col [&>button]:justify-center">
                {!live && (
                  <button type="submit" className="chip" value="draft">
                    <Save size={17} /> Guardar borrador
                  </button>
                )}
                <button type="submit" className="pill" value="publish">
                  <Send size={17} />{" "}
                  {live ? "Enviar cambios a revisión" : "Enviar a revisión"}
                </button>
              </div>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
