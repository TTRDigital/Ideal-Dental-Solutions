/**
 * When a swollen face is an emergency. In rare cases a tooth infection closes the airway, so wherever a page tells a patient with
 * swelling or an abscess to contact the office, it also says when to go to an emergency room instead. The words follow
 * the practice's own, in its article /blog/dental-implant-care/.
 *
 * Blog articles and ad pages hold the words themselves. The other pages come from the CMS, which wins over
 * content/seed.json, so the lines below are added as the CMS is read (lib/site/data.ts). Only those exact old words are
 * changed, and a text that already mentions an emergency room stays as it is.
 */
export const EMERGENCY =
  "If swelling spreads into your face or neck, you have a fever with swelling, or you have trouble swallowing or breathing, go to an emergency room or call 911. Do not wait for a dental appointment.";

const KNOCKED_OUT =
  "Knocked out an adult tooth? Hold it by the part you chew with, not the root. If it is dirty, rinse it gently with milk or your own spit, and do not scrub it. If you can, put it back in the socket and bite gently on a clean cloth to hold it there. If you cannot, keep it in milk, or in a cup with your own spit. Get to a dentist right away. If we are closed, go to an emergency room. Do not put a baby tooth back in.";

const after = (words: string): [string, string] => [words, `${words} ${EMERGENCY}`];

/** The words in the CMS → the words shown. */
export const EMERGENCY_WORDS: [string, string][] = [
  // /services/restorative-dentistry/tooth-extractions/: the card "Swelling or Abscess", and "What should I do after a tooth is extracted?"
  after("Swelling in the gums, face, or jaw—especially alongside an abscess—is often a sign of serious infection requiring prompt action."),
  [
    "Contact us right away if you notice severe pain or swelling.",
    `<br><br>${EMERGENCY}<br><br>Contact us right away if you notice severe pain, pus, a fever without swelling, swelling that gets worse, or bleeding that does not slow after 20 minutes of firm pressure on gauze. Go to an emergency room if heavy bleeding does not stop with firm pressure, or if you cannot reach us about bleeding or swelling.`,
  ],
  // /services/: "Do you treat dental emergencies?"
  [
    "If you’re experiencing a dental emergency, contact Ideal Dental Solutions right away and we’ll get you seen as soon as possible.",
    `If you’re experiencing a dental emergency, contact Ideal Dental Solutions right away and we’ll get you seen as soon as possible.<br><br>${EMERGENCY}<br><br>${KNOCKED_OUT}`,
  ],
  // /services/restorative-dentistry/root-canal-therapy/ and /locations/mclean/root-canal-therapy/: "Pimples on the Gums", and the question about warning signs
  after("Small bumps or abscesses on the gums near an infected tooth indicate the presence of bacterial infection requiring prompt treatment."),
  after("Small bumps or abscesses near an infected tooth are a clear sign that professional evaluation is needed immediately."),
  after("swelling or a pimple-like bump on the gums, and darkening of the tooth. If you notice any of these, schedule an evaluation at Ideal Dental Solutions right away."),
  // /tooth-extractions-tysons/: "Looking after yourself after an extraction"
  after("Your dental team would rather hear from you than have you wait and wonder."),
];

/** The same length as the text, so a place found in it is the same place in the text: curly or straight quotes, any dash, any space. */
const flat = (s: string) => s.replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/\s/g, " ");
const WORDS = EMERGENCY_WORDS.map(([old, now]) => ({ old: flat(old), now }));

function inText(text: string) {
  if (/emergency room/i.test(text)) return text;
  for (const { old, now } of WORDS) {
    const at = flat(text).indexOf(old);
    if (at >= 0) return text.slice(0, at) + now + text.slice(at + old.length);
  }
  return text;
}

/** Anything read from the CMS, with the words above in place. */
export function withEmergencyWords<T>(value: T): T {
  if (typeof value === "string") return inText(value) as T;
  if (Array.isArray(value)) return value.map(withEmergencyWords) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withEmergencyWords(v)])) as T;
  return value;
}
