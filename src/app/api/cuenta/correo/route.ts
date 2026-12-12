import { deliverCode } from "@/lib/organizer/mail";
export function POST(request: Request) {
  return deliverCode(
    request,
    process.env.SUPABASE_EMAIL_HOOK_SECRET ?? "",
    process.env.RESEND_API_KEY ?? "",
  );
}
