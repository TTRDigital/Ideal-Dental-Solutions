import { getSite } from "@/lib/site/data";
import { deliverLead } from "@/lib/lead";
import { checkRecaptcha, RECAPTCHA_ASK } from "@/lib/recaptcha";
import { clientIp, guardSubmission, type BlockReason } from "@/lib/form-guard";
import formFields from "@/content/form-fields.json";

/**
 * The Elementor forms post here, exactly as they posted to WordPress'
 * admin-ajax.php, and get the same JSON answer back (success message or
 * redirect to the form's thank-you page set in Site settings > Forms).
 */

export const dynamic = "force-dynamic";

type Json = Record<string, unknown>;
const reply = (body: Json, status = 200) => Response.json(body, { status });

/** The answer to a stopped message. Where the sender can put it right, it says how. */
const RETRY: Partial<Record<BlockReason, string>> = {
  bad_email: "Please check your email address and send it again",
  message_too_long: "Please shorten it and send it again",
  too_fast: "Please send it again",
  no_token: "Please reload this page and try again",
  bad_token: "Please reload this page and try again",
};
function notSent(reason: BlockReason) {
  const retry = RETRY[reason];
  return reply({ success: false, data: { message: `Sorry, your message was not sent. ${retry ? `${retry}, or` : "Please"} call us at (703) 442-0442.`, errors: [], data: [] } });
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return reply({ success: false, data: { message: "Invalid request.", errors: [], data: [] } }, 400);
  }
  if (form.get("action") !== "elementor_pro_forms_send_form") return new Response("0", { status: 400 });

  const postId = String(form.get("post_id") || "");
  const formId = String(form.get("form_id") || "");
  // Field IDs (field_89fc83e) become their labels (Phone) for the CRM and the email.
  const labels = (formFields as Record<string, Record<string, string>>)[`${postId}:${formId}`] || {};
  const fields: Record<string, string> = {};
  for (const [k, v] of form.entries()) {
    const m = /^form_fields\[([^\]]+)\]/.exec(k);
    if (!m || typeof v !== "string") continue;
    const label = labels[m[1]] && labels[m[1]] !== m[1] ? labels[m[1]] : m[1];
    fields[label] = fields[label] ? `${fields[label]}, ${v}` : v;
  }
  const page = String(form.get("referrer") || req.headers.get("referer") || "");

  const { settings } = await getSite();
  const setting = (settings.forms || []).find((f) => f.formKey === `${postId}:${formId}`) || (settings.forms || []).find((f) => f.formKey?.endsWith(`:${formId}`) && f.formKey.startsWith(`${postId}:`));
  const origin = new URL(req.url).origin;
  const success = () => {
    const data: Json = setting?.redirect ? { redirect_url: new URL(setting.redirect, origin).toString() } : {};
    return reply({ success: true, data: { message: setting?.message ?? "Your submission was successful.", data } });
  };

  // Spam protection (lib/form-guard.ts). The filter can be wrong, so a stopped message is never answered
  // with "thank you": the sender is told that it was not sent, and how to reach the practice.
  const str = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : "");
  const ip = clientIp(req.headers);
  const verdict = guardSubmission({ fields, honeypot: str("website_url"), token: str("ttr_ft"), ip, form: setting?.name || `${postId}:${formId}` });
  if (verdict?.action === "block") return notSent(verdict.reason);

  // Honeypot fields (Elementor "honeypot" type) must stay empty.
  if (Object.entries(fields).some(([k, v]) => /honeypot/i.test(k) && v)) return notSent("honeypot");

  // reCAPTCHA checkbox (lib/recaptcha.ts): Google must confirm the ticked box for this site, unless the check could not run.
  const recaptcha = await checkRecaptcha(str("g-recaptcha-response") || null, str("ttr_rc"), ip);
  if (recaptcha) console.warn(`[recaptcha] ${recaptcha.action === "refuse" ? "refused" : "unverified"} reason=${recaptcha.reason} form=${setting?.name || `${postId}:${formId}`}`);
  if (recaptcha?.action === "refuse") {
    const message = recaptcha.reason === "missing_token" && str("ttr_rc") !== "works" ? RECAPTCHA_ASK : "Sorry, your message was not sent. Please tick “I'm not a robot” again and send it again, or call us at (703) 442-0442.";
    return reply({ success: false, data: { message, errors: [], data: [] } });
  }

  const delivered = await deliverLead({ form: setting?.name || `${postId}:${formId}`, fields, page, tag: setting?.tag, possibleSpam: verdict?.action === "mark", unverified: recaptcha?.action === "unverified" });
  if (!delivered) {
    return reply({ success: false, data: { message: "Something went wrong. Please call us at (703) 442-0442.", errors: [], data: [] } });
  }
  return success();
}
