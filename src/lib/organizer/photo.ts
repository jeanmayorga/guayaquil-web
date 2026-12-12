import sharp from "sharp";
import { maxBytes } from "./event";

export async function preparePhoto(bytes: Uint8Array) {
  if (!bytes.length || bytes.length > maxBytes) return null;
  try {
    const image = sharp(bytes, {
      limitInputPixels: 25_000_000,
      failOn: "warning",
    });
    const { format, pages = 1, width, height } = await image.metadata();
    if (
      !["jpeg", "webp", "png"].includes(format) ||
      pages !== 1 ||
      width < 160 ||
      height < 160
    )
      return null;
    const result = await image
      .rotate()
      .resize(1800, 1800, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 84 })
      .toBuffer();
    return result.length <= maxBytes ? result : null;
  } catch {
    return null;
  }
}
