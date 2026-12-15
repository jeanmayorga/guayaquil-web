// Only campaign labels cross the analytics boundary. Never pass the whole query.
export const utmKeys = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;
export type Campaign = { utm_source: string } & Partial<
  Record<(typeof utmKeys)[number], string>
>;
export const labelPattern =
  /^(?!.*[0-9]{9})[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ._ -]{0,63}$/;

export function readCampaign(
  params: Pick<URLSearchParams, "getAll">,
): Campaign | undefined {
  const tags: Partial<Campaign> = {};
  for (const key of utmKeys) {
    const values = params.getAll(key);
    if (values.length > 1) return;
    const label = values[0]?.trim();
    if (label && labelPattern.test(label)) tags[key] = label;
  }
  if (tags.utm_source) return { ...tags, utm_source: tags.utm_source };
}

const key = "guayaquil:utm";
const timeout = 30 * 60 * 1000;

// One active campaign per tab. No visitor identifier or browser fingerprint.
export function campaignSession() {
  let current: { tags: Campaign; at: number } | undefined;
  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const { tags, at } = JSON.parse(raw);
      const valid = readCampaign(new URLSearchParams(tags));
      if (valid && Number.isFinite(at)) current = { tags: valid, at };
    }
  } catch {}
  return (incoming?: Campaign, now = Date.now()) => {
    if (current && (now < current.at || now - current.at >= timeout)) {
      current = undefined;
      try {
        sessionStorage.removeItem(key);
      } catch {}
    }
    const tags = incoming ?? current?.tags;
    if (!tags) return;
    const entry = JSON.stringify(tags) !== JSON.stringify(current?.tags);
    current = { tags, at: now };
    try {
      sessionStorage.setItem(key, JSON.stringify(current));
    } catch {}
    return { tags, entry };
  };
}
