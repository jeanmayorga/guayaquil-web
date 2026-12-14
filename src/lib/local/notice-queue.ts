import { writer } from "@/scripts/writer";
import { sendApproval } from "./approval-mail";
import { campaignId } from "./payment-link";
async function queue(input: object) {
  const { data, error } = await writer.rpc("sponsor_mail", { input });
  if (error) throw Error("Cola de avisos no disponible");
  return data;
}
export async function notifySponsors(id?: string) {
  const totals = { sent: 0, waiting: 0 };
  if (process.env.VERCEL_ENV !== "production") return totals;
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw Error();
    const jobs = await queue({
      action: "claim",
      campaign: id ? campaignId.parse(id) : undefined,
    });
    if (!Array.isArray(jobs)) throw Error();
    for (const [i, job] of jobs.entries()) {
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 550));
      const receipt = await sendApproval(job, key);
      if (
        receipt &&
        (await queue({ action: "sent", campaign: job.campaign, receipt }))
      )
        totals.sent++;
      else totals.waiting++;
    }
  } catch {
    totals.waiting++;
  }
  if (totals.waiting)
    console.warn(
      "Avisos de patrocinio pendientes de reintento",
      totals.waiting,
    );
  return totals;
}
export async function noticeStates(): Promise<Record<string, string>> {
  try {
    return await queue({ action: "states" });
  } catch {
    return {};
  }
}
