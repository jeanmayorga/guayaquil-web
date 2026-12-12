"use client";

import { useReportWebVitals } from "next/web-vitals";
import { track } from "./analytics";

// Mantener estable la referencia, incluso si cambia la ruta.
const report: Parameters<typeof useReportWebVitals>[0] = (metric) => {
  const { name, value, rating, navigationType } = metric;
  if (
    !["LCP", "INP", "CLS", "FCP", "TTFB"].includes(name) ||
    !Number.isFinite(value)
  )
    return;
  track("web_vital", {
    metric_name: name,
    metric_value: name === "CLS" ? Number(value.toFixed(4)) : Math.round(value),
    metric_rating: rating,
    metric_unit: name === "CLS" ? "score" : "ms",
    navigation_type: navigationType,
  });
};
export function WebVitals() {
  useReportWebVitals(report);
  return null;
}
