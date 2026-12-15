/**
 * Photos for sections TTR OS writes (TTR-3311). Only photos already in the site's media library, as the site's
 * own pages show them, with the alt text those pages use. Nothing is stock bought for this or AI-made: files
 * whose name says they were generated (Gemini, ChatGPT) are left out, and so are patients' before and after
 * cases, team portraits, logos and icons.
 *
 * A section gets the photo whose topic words best match its heading, the page's title and its address. The
 * practice's own office photos (`own`) are the fallback, so a section never goes without a real photo.
 */

/** `focus` (CSS object-position) keeps the subject in view where a section crops the photo to a square. */
export type Photo = { src: string; width: number; height: number; alt: string; words: string[]; own?: boolean; focus?: string };

const U = "/wp-content/uploads/";

export const PHOTOS: Photo[] = [
  // Topic photos, each from the service page that already shows it.
  { src: `${U}2026/06/dental-bonding-image.webp`, width: 1080, height: 1080, alt: "Dentist shaping tooth bonding on a patient", words: ["bonding", "bond", "chip", "chipped", "composite", "resin", "gap"] },
  { src: `${U}2026/06/cosmetic-dentistry-image.webp`, width: 1080, height: 1080, alt: "Tooth shade guide held next to a patient's smile", words: ["cosmetic", "veneer", "veneers", "shade", "porcelain", "aesthetic", "makeover"] },
  { src: `${U}2026/06/img-238461.webp`, width: 1080, height: 1080, alt: "Patient putting in a clear aligner", words: ["invisalign", "aligner", "aligners", "orthodontic", "straighten", "straightening", "crooked", "braces"] },
  { src: `${U}2026/06/idealdentalsolutions-image-13-1024x682-1.webp`, width: 1024, height: 682, alt: "Dentist talking with a patient before treatment", words: ["gum", "gums", "periodontal", "periodontic", "periodontitis", "gingivitis", "consultation", "plan"] },
  { src: `${U}2026/06/dental-image-1024x1024-1.webp`, width: 1024, height: 1024, alt: "Close-up of a healthy, natural-looking smile", words: ["gum", "gums", "healthy", "crown lengthening", "gummy", "graft"] },
  { src: `${U}2026/06/idealdentalsolutions-image-8-1024x682-1.webp`, width: 1024, height: 682, alt: "Senior patient checking his smile in a hand mirror", words: ["denture", "dentures", "same-day", "same day", "partial", "fit", "senior"] },
  { src: `${U}2026/06/idealdentalsolutions-image-9-1024x682-1.webp`, width: 1024, height: 682, alt: "Smiling senior patient in the dental chair", words: ["full arch", "full-arch", "all-on", "implant", "implants", "denture", "dentures", "missing"] },
  { src: `${U}2026/05/f882c745-32bf-499e-b44d-ee6f186e85ab.png`, width: 1214, height: 764, alt: "Full arch dental implants", words: ["implant", "implants", "full arch", "full-arch", "abutment", "post", "missing teeth", "tysons"] },
  { src: `${U}2026/06/2-1-1024x1024-1.webp`, width: 1024, height: 1024, alt: "Dental model of the upper and lower teeth", words: ["root canal", "model", "bite", "crown", "crowns", "bridge", "bridges", "restoration"] },
  { src: `${U}2026/06/smile-makeover-image.webp`, width: 1080, height: 1080, alt: "Bright, even smile after a smile makeover", words: ["whitening", "white", "smile makeover", "makeover", "bright", "cosmetic", "results"] },
  { src: `${U}2026/06/11-1024x1024-1.webp`, width: 1024, height: 1024, alt: "Smiling patient during a dental cleaning", words: ["cleaning", "cleanings", "hygiene", "preventive", "checkup", "checkups", "exam", "sealant", "sealants", "maintenance", "scaling"] },
  { src: `${U}2026/06/4-1-1024x1024-1.webp`, width: 1024, height: 1024, alt: "Patient checking her smile in a mirror after treatment", words: ["filling", "fillings", "restorative", "after", "recovery", "result", "results", "aftercare", "last", "lasts"] },
  { src: `${U}2026/06/tooth-extrach-image-1024x1024-1.webp`, width: 1024, height: 1024, alt: "Dental forceps used for a tooth extraction", words: ["extraction", "extractions", "extract", "removal", "pulled"] },
  { src: `${U}2026/06/1-1-1024x1024-1.webp`, width: 1024, height: 1024, alt: "Man holding his jaw because of tooth pain", words: ["tmj", "tmd", "jaw", "pain", "emergency", "toothache", "grinding", "night guard"] },
  // The practice's own photos (office, rooms, equipment, lab work).
  { src: `${U}2026/07/office-lobby-web.jpg`, width: 2000, height: 1508, alt: "The reception and waiting area at Ideal Dental Solutions", words: ["visit", "office", "location", "mclean", "tysons", "first visit", "appointment", "insurance", "cost", "price", "pricing", "pay", "financing"], own: true },
  { src: `${U}2026/07/treatment-room-web.jpg`, width: 2000, height: 1725, alt: "A treatment room with a view over Tysons at Ideal Dental Solutions", words: ["treatment", "procedure", "comfort", "comfortable", "process", "expect", "tysons"], own: true },
  { src: `${U}2026/06/intraoral-camera-image-1.png`, width: 958, height: 740, alt: "The digital scanner and screen used at Ideal Dental Solutions", words: ["scan", "scanner", "digital", "technology", "3d", "imaging", "x-ray", "diagnosis", "planning"], own: true },
  { src: `${U}2026/07/A7402212-web.jpg`, width: 2000, height: 1333, alt: "A treatment room at Ideal Dental Solutions", words: ["room", "care", "team", "why", "choose", "practice"], own: true },
  { src: `${U}2026/07/Edited93-web.jpg`, width: 1920, height: 1280, alt: "Shaping a dental restoration at Ideal Dental Solutions", words: ["lab", "crafted", "custom", "restoration", "crown", "denture", "dentures", "same-day", "same day", "made"], own: true },
];

const norm = (s: string) => ` ${s.toLowerCase().replace(/<[^>]+>/g, " ").replace(/[^a-z0-9]+/g, " ").trim()} `;

function score(photo: Photo, text: string) {
  let n = 0;
  for (const w of photo.words) if (text.includes(norm(w))) n += w.includes(" ") ? 2 : 1;
  return n;
}

/**
 * Picks photos for one page, never the same photo twice in the sections it designs. `pageSrcs` are the photos
 * the page already shows: on an existing page a matching one of those wins (the bonding photo on the bonding page).
 */
export class PhotoPicker {
  private used = new Set<string>();
  private readonly page: Set<string>;
  private readonly context: string;
  /** A photo chosen for the page's first designed section (the home page's front desk), used before any match. */
  private first: Photo | null;
  constructor(context: string, pageSrcs: string[] = [], first: Photo | null = null) {
    this.context = context;
    this.page = new Set(pageSrcs);
    this.first = first;
  }

  /** Marks a photo as used (the hero's), so no section repeats it. */
  take(src: string) {
    this.used.add(src);
  }

  /** The best photo for a section heading, or null when every photo is used. */
  pick(heading: string): Photo | null {
    if (this.first) {
      const chosen = this.first;
      this.first = null;
      this.used.add(chosen.src);
      return chosen;
    }
    const own = norm(heading);
    const topic = norm(this.context);
    let best: Photo | null = null;
    let bestScore = -1;
    for (const p of PHOTOS) {
      if (this.used.has(p.src)) continue;
      // The section's own words count most, then the page's topic; a photo the page already shows on that topic
      // comes next, and the practice's own photos break ties.
      const onTopic = score(p, topic);
      const s = score(p, own) * 4 + onTopic * 2 + (this.page.has(p.src) && onTopic ? 3 : 0) + (p.own ? 1 : 0);
      if (s > bestScore) {
        best = p;
        bestScore = s;
      }
    }
    if (best) this.used.add(best.src);
    return best;
  }
}

/** The library entry for a photo address, if it is one. */
export const photoBySrc = (src: string) => PHOTOS.find((p) => p.src === src);
