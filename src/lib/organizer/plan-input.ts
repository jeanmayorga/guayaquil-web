import { z } from "zod";
import { publicPage } from "../city/acquisition";
import { labelPattern } from "../city/campaign";

const page = z
  .string()
  .max(180)
  .refine((value) => publicPage(value) === value);
const label = z.string().regex(labelPattern);
export const arrivalInput = z.strictObject({
  source: label,
  medium: label.optional(),
  campaign: label.optional(),
  page: page.optional(),
});

const slug = z.string().regex(/^[a-z0-9_-]{1,240}$/i);
const scope = z.string().regex(/^[a-f0-9]{64}$/);
export const planInput = z.discriminatedUnion("action", [
  z.strictObject({
    scope,
    action: z.literal("add"),
    items: z.array(slug).min(1).max(500),
  }),
  z.strictObject({ scope, action: z.literal("remove"), item: slug }),
  z.strictObject({ scope, action: z.literal("consent"), enabled: z.boolean() }),
  z.strictObject({ scope, action: z.literal("view"), page }),
]);

export function privateSignals(request: Request) {
  return (
    request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1"
  );
}
