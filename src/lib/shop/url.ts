export function validCheckout(raw: unknown): raw is string {
  if (typeof raw !== "string" || !URL.canParse(raw)) return false;
  const url = new URL(raw);
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.port &&
    /(^|\.)(payphonetodoesposible\.com|payphone\.app)$/.test(url.hostname)
  );
}
