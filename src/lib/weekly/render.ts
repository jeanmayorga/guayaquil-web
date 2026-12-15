import { readFileSync } from "node:fs";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { renderAsync } from "@resvg/resvg-js";
import { PDFDocument, PDFString, rgb } from "pdf-lib";
import { periodLabel, styles, venueUrl, type Poster } from "./model";

import QRCode from "qrcode";
import { eventLink, type PosterFile } from "../shop/services";
const files = ["font500.ttf", "font800.ttf"].map((n) =>
  join(process.cwd(), "src/lib/weekly/fonts", n),
);
const bytes = files.map((f) => readFileSync(f));
const faces = bytes.map((b) => fontkit.create(b));
const font = {
  fontFiles: files,
  loadSystemFonts: false,
  defaultFontFamily: faces[0].familyName!,
};
const width = (s: string, size: number, f: number) =>
  (faces[f].layout(s).advanceWidth * size) / faces[f].unitsPerEm;
const xml = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const cream = "#fff9e8";
const week = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
type Format = "story" | "sample" | "pdf";

function layout({ style, entries }: Poster, format: Format) {
  const { ink, base, light, accent } = styles[style],
    buttons = format !== "story";
  const shapes: string[] = [],
    labels: {
      x: number;
      y: number;
      size: number;
      text: string;
      color: string;
      f: number;
    }[] = [],
    links: { x: number; y: number; w: number; h: number; url: string }[] = [];
  function text(
    x: number,
    y: number,
    s: string,
    size: number,
    color: string,
    w: number,
    f = 0,
    center = false,
  ) {
    const clean = Array.from(s.normalize("NFC"))
      .filter((ch) => faces[f].hasGlyphForCodePoint(ch.codePointAt(0)!))
      .join("")
      .trim();
    let t = clean;
    size = Math.min(size, w / Math.max(0.01, width(t, 1, f)));
    if (size < 14) {
      size = 14;
      while (t && width(t + "…", 14, f) > w) t = t.slice(0, -1);
      t = t.trim() + "…";
    }
    labels.push({
      text: t,
      x: center ? x - width(t, size, f) / 2 : x,
      y,
      size,
      color,
      f,
    });
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 0,
  ) {
    shapes.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="${r}"/>`,
    );
  }
  function disc(x: number, y: number, r: number, color: string) {
    shapes.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`);
  }
  function star(x: number, y: number, s: number, color: string) {
    shapes.push(
      `<path fill="${color}" transform="translate(${x} ${y}) scale(${s})" d="M0 -24L4 -6 14 -14 6 -4 24 0 6 4 14 14 4 6 0 24 -4 6 -14 14 -6 4 -24 0 -6 -4 -14 -14 -4 -6Z"/>`,
    );
  }
  box(0, 0, 540, 960, base);
  disc(464, 141, 138, ink);
  for (let r = 62; r < 134; r += 5)
    shapes.push(
      `<circle cx="464" cy="141" r="${r}" fill="none" stroke="#fff" opacity=".22"/>`,
    );
  shapes.push(
    '<path d="M335 175L464 141 583 76 588 106 464 141 352 216Z" fill="#fff" opacity=".17"/>',
  );
  disc(464, 141, 53, accent);
  disc(464, 141, 9, ink);
  disc(464, 141, 4, base);
  for (let i = 0; i < 3; i++) box(444, 159 + i * 5, 40, 1.6, ink);
  text(464, 123, "GYE", 18, ink, 52, 1, true);
  star(353, 57, 1, light);
  star(505, 228, 0.9, cream);
  const place = entries[0].venue;
  text(26, 74, "GUAYAQUIL.APP    /    EN AGENDA", 15, cream, 295, 1);
  const words = place.split(" ");
  let cut = 1;
  for (let i = 1; i < words.length; i++) {
    const measure = (n: number) =>
      Math.max(
        width(words.slice(0, n).join(" "), 1, 1),
        width(words.slice(n).join(" "), 1, 1),
      );
    if (measure(i) < measure(cut)) cut = i;
  }
  const first = words.slice(0, cut).join(" "),
    second = words.slice(cut).join(" ");
  const max = Math.min(
    58,
    286 / Math.max(width(first, 1, 1), width(second, 1, 1), 1),
  );
  text(
    24,
    second ? 173 - max * 0.5 : 160,
    first,
    Math.max(max, 18),
    cream,
    286,
    1,
  );
  const wide = second && width(second, Math.max(max, 18), 1) > 254;
  star(wide ? 339 : 304, 199, 0.78, accent);
  if (second)
    text(24, 173 + max * 0.45, second, Math.max(max, 18), cream, 286, 1);
  box(26, 223, 260, 35, light, 18);
  text(156, 246, periodLabel(entries), 17, ink, 238, 1, true);
  const start = 289,
    step = 460 / entries.length;
  box(0, start, 540, 460, cream);
  for (let n = 0; n < 36; n++)
    for (const y of [start, start + 460]) disc(7.5 + n * 15, y, 7.6, cream);
  entries.forEach((row, i) => {
    const top = start + i * step,
      mid = top + step / 2;
    if (i) box(25, top, 490, 1, "#c3beab");
    const at = new Date(row.at.slice(0, 10) + "T12:00:00Z");
    text(54, mid - 27, week[at.getUTCDay()], 15, base, 72, 1, true);
    text(54, mid + 9, String(at.getUTCDate()), 38, base, 70, 1, true);
    text(54, mid + 34, row.at.slice(11, 16), 16, ink, 76, 1, true);
    box(94, mid - 38, 1, 76, "#c3beab");
    const loose = entries.length <= 2;
    text(
      111,
      mid - (loose ? 25 : 19),
      row.name,
      loose ? 28 : 22,
      ink,
      buttons && !loose ? 292 : 399,
      1,
    );
    text(111, mid + 6, row.detail, loose ? 19 : 17, ink, 399);
    text(
      111,
      mid + (loose ? 36 : 32),
      row.price,
      loose ? 21 : 16,
      base,
      399,
      1,
    );
    if (buttons) {
      const y = loose ? mid + 55 : mid - 40,
        x = loose ? 111 : 412;
      const ticket =
        row.url.startsWith("https://www.guayaquil.app/") ||
        row.price === "Gratis" ||
        row.price === "Precio por confirmar" ||
        row.slug.startsWith("municipio-")
          ? "Ver ficha"
          : "Entradas";
      box(x, y, 105, 32, base, 16);
      text(x + 43, y + 21, ticket, 15, cream, 69, 1, true);
      shapes.push(
        `<path d="M${x + 83} ${y + 21}l10 -10h-9m9 0v9" stroke="${cream}" stroke-width="2" fill="none"/>`,
      );
      links.push({ x: 4, y: top, w: 532, h: step, url: row.url });
    }
  });
  text(270, 793, entries[0].address, 18, cream, 489, 1, true);
  text(
    270,
    821,
    format === "sample"
      ? "Muestra del PDF · Enlaces activos al descargar"
      : buttons
        ? "Toca cada fecha para ver disponibilidad y condiciones."
        : "Más fechas en Guayaquil.app",
    16,
    cream,
    487,
    0,
    true,
  );
  if (buttons) {
    box(84, 852, 372, 47, light, 24);
    text(270, 882, "Ver agenda en Guayaquil.app", 20, ink, 346, 1, true);
    links.push({ x: 84, y: 852, w: 372, h: 47, url: venueUrl(place) });
  }
  if (format === "sample") {
    box(362, 24, 152, 35, light, 6);
    text(438, 47, "MUESTRA", 18, ink, 126, 1, true);
    shapes.push(
      `<g opacity=".09" transform="rotate(-26 270 520)"><text x="270" y="538" text-anchor="middle" fill="${ink}" font-family="${faces[1].familyName}" font-size="86">MUESTRA</text></g>`,
    );
  }
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960">' +
    shapes.join("") +
    (format === "pdf"
      ? ""
      : labels
          .map(
            (l) =>
              `<text x="${l.x}" y="${l.y}" font-family="${faces[l.f].familyName}" font-size="${l.size}" fill="${l.color}">${xml(l.text)}</text>`,
          )
          .join("")) +
    "</svg>";
  return { svg, labels, links };
}
export async function artwork(poster: Poster, format: Format) {
  const { svg, labels, links } = layout(poster, format);
  const pic = (
    await renderAsync(svg, {
      font,
      fitTo: { mode: "width", value: format === "sample" ? 540 : 1080 },
    })
  ).asPng();
  if (format !== "pdf") return new Uint8Array(pic);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(poster.entries[0].venue + " · " + periodLabel(poster.entries));
  doc.setAuthor("Guayaquil.app");
  const fonts = await Promise.all(bytes.map((b) => doc.embedFont(b)));
  const page = doc.addPage([540, 960]);
  page.drawImage(await doc.embedPng(pic), {
    x: 0,
    y: 0,
    width: 540,
    height: 960,
  });
  for (const l of labels) {
    const c = parseInt(l.color.slice(1), 16);
    page.drawText(l.text, {
      font: fonts[l.f],
      size: l.size,
      x: l.x,
      y: 960 - l.y,
      color: rgb((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255),
    });
  }
  for (const { x, y, w, h, url } of links) {
    const ref = doc.context.register(
      doc.context.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [x, 960 - y - h, x + w, 960 - y],
        Border: [0, 0, 0],
        A: {
          Type: "Action",
          S: "URI",
          URI: PDFString.of(url.replaceAll("(", "%28").replaceAll(")", "%29")),
        },
      }),
    );
    page.node.addAnnot(ref);
  }
  return new Uint8Array(await doc.save());
}

export async function singlePoster(
  { entry: e, style }: PosterFile,
  format: "story" | "post",
  sample = false,
) {
  const { ink, base, light, accent } = styles[style],
    story = format === "story",
    h = story ? 1920 : 1350;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${h}"><rect width="1080" height="${h}" fill="${base}"/>`,
  ];
  function label(
    x: number,
    y: number,
    line: string,
    max: number,
    sz: number,
    color = light,
    f = 1,
  ) {
    const s = Array.from(line.normalize("NFC"))
      .filter((ch) => faces[f].hasGlyphForCodePoint(ch.codePointAt(0)!))
      .join("")
      .trim();
    const size = Math.min(sz, max / Math.max(0.01, width(s, 1, f)));
    parts.push(
      `<text x="${x}" y="${y}" font-family="${faces[f].familyName}" font-size="${size}" fill="${color}">${xml(s)}</text>`,
    );
  }
  const center = story ? 460 : 246;
  parts.push(`<circle cx="782" cy="${center}" r="374" fill="${accent}"/>`);
  for (let i = 0; i < 11; i++)
    parts.push(
      `<ellipse cx="782" cy="${center}" rx="332" ry="98" transform="rotate(${(i * 180) / 11} 782 ${center})" fill="none" stroke="${ink}" stroke-width="8"/>`,
    );
  parts.push(
    `<circle cx="782" cy="${center}" r="80" fill="${light}"/><circle cx="782" cy="${center}" r="28" fill="${ink}"/>`,
  );
  const top = story ? 150 : 75;
  label(64, top, "GUAYAQUIL.APP", 376, 43);
  const date = new Date(e.at.slice(0, 10) + "T12:00Z");
  label(58, top + 224, String(date.getUTCDate()).padStart(2, "0"), 330, 234);
  label(
    70,
    top + 310,
    date
      .toLocaleDateString("es-EC", {
        timeZone: "UTC",
        month: "short",
        year: "numeric",
      })
      .toUpperCase(),
    302,
    65,
  );
  const middle = story ? 850 : 495;
  parts.push(
    `<path fill="${ink}" d="M0 ${middle}L1080 ${middle - 95}V${h}H0Z"/>`,
  );
  const lines: string[] = [];
  for (const word of e.name.split(/\s+/)) {
    const last = lines.at(-1);
    if (!last || (lines.length < 3 && width(last + " " + word, 112, 1) > 918))
      lines.push(word);
    else lines[lines.length - 1] += " " + word;
  }
  const lineStep = story ? 139 : 118;
  const y = middle + (story ? 244 : 190);
  lines.forEach((l, i) =>
    label(
      68,
      y + (i - (lines.length - 1) / 2) * lineStep,
      l,
      944,
      lineStep * 1.02,
    ),
  );
  const foot = story ? 1480 : 1038;
  label(70, foot - 65, e.venue, 932, 62, cream);
  parts.push(
    `<rect x="70" y="${foot - 20}" width="938" height="3" fill="${light}"/>`,
  );
  label(
    70,
    foot + 87,
    week[date.getUTCDay()] + " · " + e.at.slice(11, 16),
    650,
    88,
    accent,
  );
  label(70, foot + 162, e.price || "Ver detalles", 634, 54, cream);
  label(70, foot + 237, "Escanea para ver el evento  →", 650, 40, light, 0);
  const q = QRCode.create(eventLink(e), {
      errorCorrectionLevel: "M",
    }).modules,
    step = 220 / (q.size + 8);
  parts.push(
    `<rect x="788" y="${foot + 28}" width="220" height="220" rx="10" fill="#fff"/><path fill="#000" transform="translate(788 ${foot + 28}) scale(${step})" d="`,
  );
  for (let i = 0; i < q.size; i++)
    for (let j = 0; j < q.size; j++)
      if (q.get(i, j)) parts.push(`M${j + 4} ${i + 4}h1.02v1.02h-1.02Z`);
  parts.push('"/>');
  if (sample) {
    parts.push(
      `<g transform="rotate(-14 540 ${middle})" opacity=".8"><rect y="${middle - 42}" width="1080" height="80" fill="${cream}"/>`,
    );
    label(290, middle + 15, "MUESTRA · GUAYAQUIL.APP", 510, 40, ink);
    parts.push("</g>");
  }
  parts.push("</svg>");
  return new Uint8Array(
    (
      await renderAsync(parts.join(""), {
        font,
        fitTo: { mode: "width", value: sample ? 540 : 1080 },
      })
    ).asPng(),
  );
}
