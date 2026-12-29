/**
 * The Google Ads landing page for the emergency and general dentistry search campaign (TTR-4646).
 * Built like the practice's own home page (Kia, Dec 17: "like literally the homepage"): the same background video, the same sections in the same order
 * with the home page's own words, the before and after photos, Google reviews, and the address and phone at the very top. "Request an appointment"
 * opens the form in a pop-up on the page, like the site's.
 *
 * Words come only from what the practice has approved: the home page's live text, the About Us bio of Dr. Adili (word for word), the opening hours in
 * the site footer, the service names, and real Google reviews (verbatim, first name and last initial). Held back on purpose until the practice confirms
 * them (brain rules, Dec 2026): same-day, 24/7 and walk-in wording, insurance or payment lines, any booking process beyond the site's appointment
 * request, and any claim about results. Standalone (no menu to leave by), noindex, and not in the sitemap.
 */

export const PHONE = "(703) 442-0442";
export const TEL = "tel:+17034420442";
export const ADDRESS = "8280 Greensboro Drive, Unit 105, McLean, VA 22102";
export const MAPS = "https://www.google.com/maps/search/?api=1&query=Ideal+Dental+Solutions+8280+Greensboro+Drive+Unit+105+McLean+VA+22102";
export const U = "/wp-content/uploads/";
const VIDEO_ID = "bgo-jxA1cKY";   // the home page's background video
export const RECAPTCHA_SITE_KEY = "6Le8tSguAAAAAEPtlyu5mntgQIQD43g-H92mgeZW";
const TITLE = "Tooth Pain or a Broken Tooth in McLean, VA | Ideal Dental Solutions";
const DESCRIPTION = "Tooth pain, a broken tooth or a dental problem in McLean or Tysons? Call Ideal Dental Solutions at (703) 442-0442 or request an appointment online.";

export const HOURS: [string, string][] = [
  ["Monday to Thursday", "9am – 5pm"],
  ["Friday", "8:30am – 3pm"],
  ["Every other Saturday", "8am – 2pm"],
  ["Sunday", "Closed"],
];

/** The home page's three cards, its words and photos. */
export const CARDS: { title: string; line: string; photo: string; alt: string }[] = [
  { title: "Dentistry as Artistry", line: "Dr. Adili treats every smile like a custom project. The result isn't just a better smile, it's one that actually looks like you.", photo: `${U}2026/08/ideal-before-after-flipped.png.webp`, alt: "A close-up of a smile before and after treatment" },
  { title: "Built to Last", line: "We use the best materials available because your smile should still look great years from now, not just on the day you leave.", photo: `${U}2026/07/Edited93-web.jpg.webp`, alt: "A dental lab technician shaping a restoration by hand" },
  { title: "One of a Kind", line: "Every smile Dr. Adili creates is built around the person in the chair. No templates, no shortcuts, just work we're proud of.", photo: `${U}2026/05/8dc0a8ce-a9b3-4e4a-bd09-18ca643740b6-scaled.png.webp`, alt: "Dr. Adili showing a patient her scan on the screen" },
];

/** The home page's before and after photos (the practice's own, already on the site). */
export const BA = [21, 20, 19, 18, 17, 16, 15, 13, 12, 11].map((n) => ({ src: `${U}2026/07/ba-${n}.png.webp`, alt: `Before and after photo of a patient's smile, case ${n}` }));

/** Real Google reviews of the practice, word for word (TTR OS, Business Profile). First name and last initial only. */
export const REVIEWS: { who: string; text: string }[] = [
  { who: "Jacob L.", text: "My first visit today and I’m super impressed. Friendly staff, excellent service, and extremely efficient. Thank you!" },
  { who: "Alyssa", text: "I went to Dr. Sepahi for a second opinion, and he helped me get a second chance on one of my teeth! I love everyone in the office, they’re so kind and helpful! Thank you so much, everyone!" },
  { who: "Site L.", text: "Ideal Dental Solution is awesome! The staff is incredibly kind and welcoming. Dr. Sepahi is excellent—patient, attentive, and truly takes the time to listen to all concerns, providing the best solutions until you’re completely satisfied. Highly recommend!" },
  { who: "Karin D.", text: "I love the entire team receptionist are friendly. Clean and comfortable atmosphere. Highly recommend" },
];

export const STEPS: [string, string][] = [
  ["1. Book Your Consultation", "Every great smile starts with a conversation. Dr. Adili takes the time to understand what you want and maps out exactly how to get you there."],
  ["2. Transform Your Smile", "Your smile should look like yours, just better. At Ideal Dental Solutions, every restoration is crafted to blend seamlessly, so no one can tell the difference except you."],
  ["3. Feel the Difference", "Our relationship doesn't end when you leave the chair. From ongoing care to routine visits, Ideal Dental Solutions is your partner in keeping that smile for life."],
];

export const FAQ: [string, string][] = [
  ["What should I do first?", `Call us at ${PHONE} and tell us what is going on. We will tell you the next step.`],
  ["Where is the office?", `${ADDRESS}, close to Tysons.`],
  ["What are your opening hours?", "Monday to Thursday 9am to 5pm, Friday 8:30am to 3pm, and every other Saturday 8am to 2pm. We are closed on Sundays."],
  ["Can I ask for an appointment online?", "Yes. Use the Request an appointment button on this page and our team will call you back, or call us directly."],
];

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const CSS = `
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:"Urbanist",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:17px;line-height:1.6;color:#333;background:#fff}
a{color:#c94a06}img{max-width:100%;height:auto;display:block}button{font:inherit}
.w{max-width:1180px;margin:0 auto;padding:0 20px}
.bar{background:#1a1a1a;color:#fff;font-size:14px}.bar .w{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 18px;padding-top:7px;padding-bottom:7px;text-align:center}
.bar a{color:#fff;text-decoration:none;font-weight:600}.bar a:hover{text-decoration:underline}
.top{background:#fef8f3;border-bottom:1px solid #f0e6dc}
.top .w{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:68px}
.top img{width:150px;height:auto}.top .r{display:flex;align-items:center;gap:16px}.top .ph{color:#1a1a1a;font-weight:700;text-decoration:none;font-size:17px;display:none}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:#ff6310;color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:14px 24px;min-height:48px;font-size:17px;border:2px solid #ff6310;cursor:pointer}
.btn:hover{background:#c94a06;border-color:#c94a06}
.btn.alt{background:transparent;color:#fff;border-color:#fff}.btn.alt:hover{background:rgba(255,255,255,.16)}
.btn.line{background:transparent;color:#1a1a1a;border-color:#1a1a1a}.btn.line:hover{background:#1a1a1a;color:#fff}
.top .btn{padding:9px 16px;font-size:15px;min-height:42px;white-space:nowrap}
.hero{position:relative;color:#fff;min-height:min(86vh,780px);display:flex;align-items:flex-end;overflow:hidden;background:#1a1a1a url(${U}2026/07/treatment-room-web.jpg.webp) center 55%/cover no-repeat}
.hero .vid{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 1.2s}.hero .vid.on{opacity:1}
.hero .vid iframe{position:absolute;top:50%;left:50%;width:max(100vw,177.78vh);height:max(56.25vw,100vh);transform:translate(-50%,-50%);border:0;pointer-events:none}
.hero:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(to top,rgba(20,14,18,.78),rgba(20,14,18,.18) 55%,rgba(20,14,18,.32))}
.hero .w{position:relative;z-index:2;width:100%;padding-top:96px;padding-bottom:56px}
.hero h1{font-size:36px;line-height:1.1;font-weight:600;margin:0 0 14px;max-width:760px}
.hero p{font-size:19px;margin:0 0 26px;max-width:560px}
.row{display:flex;flex-wrap:wrap;gap:12px}
.sec{padding:60px 0}.sec.cream{background:#fafaf4}.sec.dark{background:#1a1a1a;color:#fff}.c{text-align:center}
h2.t{font-size:30px;line-height:1.2;margin:0 0 12px;color:#1a1a1a;font-weight:600}.dark h2.t{color:#fff}
.lead{max-width:680px;margin:0 auto 32px;color:#555}.dark .lead{color:#d6d3c8}
.cards{display:grid;gap:20px;grid-template-columns:1fr;text-align:left}
.pc{background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e7e4d8}.pc img{width:100%;height:220px;object-fit:cover}.pc div{padding:18px 20px 22px}.pc b{display:block;font-size:21px;color:#1a1a1a;margin-bottom:6px}
.ba{position:relative}.ba .track{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 16px;scrollbar-width:thin}
.ba .track img{flex:0 0 78%;scroll-snap-align:center;border-radius:12px;aspect-ratio:1/1;object-fit:cover}
.ba .nav{display:flex;justify-content:center;gap:12px;margin-top:6px}.ba .nav button{width:46px;height:46px;border-radius:50%;border:2px solid #1a1a1a;background:#fff;font-size:20px;cursor:pointer}
.stars{color:#f5a623;letter-spacing:2px;font-size:19px}
.rv{display:grid;gap:18px;grid-template-columns:1fr;text-align:left}
.rv figure{margin:0;background:#fff;border:1px solid #e7e4d8;border-radius:14px;padding:22px}.rv blockquote{margin:8px 0 12px;font-size:16px;color:#333}.rv figcaption{font-weight:700;color:#1a1a1a;font-size:15px}.rv small{display:block;color:#777;font-weight:400}
.steps{display:grid;gap:18px;grid-template-columns:1fr;text-align:left}.steps div{background:#fff;border-radius:14px;padding:24px;border:1px solid #e7e4d8}.steps b{display:block;font-size:20px;color:#1a1a1a;margin-bottom:8px}
.who{display:grid;gap:24px;align-items:center;grid-template-columns:1fr;text-align:left}.who img{border-radius:14px;max-width:240px}
.visit{display:grid;gap:28px;grid-template-columns:1fr;text-align:left}.visit img{border-radius:14px;width:100%;height:100%;max-height:340px;object-fit:cover}
.visit table{border-collapse:collapse;width:100%;max-width:420px}.visit td{padding:5px 0;border-bottom:1px solid #3a3a3a}.visit td:last-child{text-align:right}
.faq{max-width:760px;margin:0 auto;text-align:left}.faq details{border-bottom:1px solid #e7e4d8;padding:14px 0}.faq summary{cursor:pointer;font-weight:700;font-size:18px;color:#1a1a1a}.faq p{margin:8px 0 0}
.foot{background:#111;color:#cfcdc4;font-size:14px;padding:26px 0}.foot a{color:#fff}
.sticky{display:none}
dialog{border:0;border-radius:16px;padding:0;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.45)}
dialog::backdrop{background:rgba(10,8,10,.7)}
.card{padding:28px;position:relative}.card h2{margin:0 0 4px;font-size:24px;color:#1a1a1a}.card p.s{margin:0 0 12px;font-size:15px;color:#555}
.x{position:absolute;top:10px;right:12px;width:40px;height:40px;border:0;background:transparent;font-size:28px;line-height:1;cursor:pointer;color:#1a1a1a}
label{display:block;font-weight:600;font-size:15px;margin:12px 0 4px;color:#1a1a1a}
input[type=text],input[type=tel],input[type=email],textarea{width:100%;font:inherit;padding:12px;border:1px solid #bdb9ab;border-radius:8px;background:#fff;min-height:48px}
textarea{min-height:84px;resize:vertical}
.card button.go{margin-top:16px;width:100%;border:0;cursor:pointer;background:#ff6310;color:#fff;font-weight:700;font-size:18px;border-radius:999px;min-height:50px}.card button.go:disabled{opacity:.6}
.msg{margin-top:12px;font-size:15px}.msg.ok{color:#1b6b2f;font-weight:600}.msg.err{color:#a32020}
@media(min-width:860px){.top .ph{display:inline}.hero .w{padding-bottom:72px}.hero h1{font-size:50px}.cards,.steps{grid-template-columns:repeat(3,1fr)}.rv{grid-template-columns:repeat(2,1fr)}.ba .track img{flex-basis:30%}.who{grid-template-columns:240px 1fr}.visit{grid-template-columns:1fr 1fr}h2.t{font-size:36px}}
@media(max-width:859px){.sticky{display:block;position:fixed;left:0;right:0;bottom:0;z-index:20;background:#fff;border-top:1px solid #e7e4d8;padding:10px 16px}.sticky .btn{width:100%}body{padding-bottom:72px}}
`;

export const VIDEO = `<script>(function(){var v=document.getElementById("vid");if(!v||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))return;var id=v.getAttribute("data-id");function go(){var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&mute=1&loop=1&playlist="+id+"&controls=0&modestbranding=1&playsinline=1&rel=0&disablekb=1&iv_load_policy=3";f.setAttribute("allow","autoplay;encrypted-media");f.setAttribute("title","Ideal Dental Solutions");f.setAttribute("aria-hidden","true");f.tabIndex=-1;f.onload=function(){setTimeout(function(){v.className="vid on"},700)};v.appendChild(f)}if(document.readyState==="complete")setTimeout(go,300);else addEventListener("load",function(){setTimeout(go,300)})})();</script>`;

export const SCRIPT = `<script>(function(){
var d=document.getElementById("req"),f=document.getElementById("lp-form"),m=document.getElementById("lp-msg"),b=f.querySelector("button.go");
function tok(){fetch("/api/form-token/",{cache:"no-store",credentials:"same-origin"}).then(function(r){return r.json()}).then(function(j){if(j&&j.token)f.querySelector("[name=ttr_ft]").value=j.token}).catch(function(){})}
tok();setInterval(tok,5400000);
try{var ss=window.sessionStorage;if(!ss.getItem("ids_u")){ss.setItem("ids_u",location.href);ss.setItem("ids_r",document.referrer||"")}f.querySelector("[name=ttr_u]").value=(ss.getItem("ids_u")||location.href).slice(0,1000);f.querySelector("[name=ttr_r]").value=(ss.getItem("ids_r")||"").slice(0,1000)}catch(z){}
document.querySelectorAll("[data-open]").forEach(function(a){a.addEventListener("click",function(e){e.preventDefault();if(d.showModal)d.showModal();else d.setAttribute("open","")})});
d.querySelector(".x").addEventListener("click",function(){d.close()});
d.addEventListener("click",function(e){if(e.target===d)d.close()});
var t=document.querySelector(".ba .track");document.querySelectorAll(".ba .nav button").forEach(function(x){x.addEventListener("click",function(){t.scrollBy({left:(x.getAttribute("data-dir")==="1"?1:-1)*t.clientWidth*.8,behavior:"smooth"})})});
var q=new URLSearchParams(location.search);["gclid","gbraid","wbraid","utm_source","utm_medium","utm_campaign","utm_term"].forEach(function(k){if(q.get(k)){var i=document.createElement("input");i.type="hidden";i.name="form_fields["+k+"]";i.value=q.get(k).slice(0,200);f.appendChild(i)}});
f.addEventListener("submit",function(e){e.preventDefault();m.className="msg";m.textContent="";var rc=f.querySelector("[name=g-recaptcha-response]");if(rc&&!rc.value){m.className="msg err";m.textContent="Please tick \u201cI\u2019m not a robot\u201d and send again.";return}b.disabled=true;
var x=new FormData(f);fetch("/wp-admin/admin-ajax.php",{method:"POST",body:x,credentials:"same-origin"}).then(function(r){return r.json()}).then(function(j){
if(j&&j.success){m.className="msg ok";m.textContent="Thank you. We received your request and will call you back. If it cannot wait, call ${PHONE}.";f.reset();tok();try{window.gtag("event","generate_lead",{form_name:"emergency-landing",page_path:location.pathname,transport_type:"beacon"})}catch(z){}}
else{m.className="msg err";m.textContent=(j&&j.data&&j.data.message)||"Something went wrong. Please call ${PHONE}.";b.disabled=false}
}).catch(function(){m.className="msg err";m.textContent="Something went wrong. Please call ${PHONE}.";b.disabled=false})});
})();</script>`;

export function emergencyLandingHtml(origin: string): string {
  const faq = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  const open = (label: string, cls = "btn") => `<button type="button" class="${cls}" data-open>${label}</button>`;
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(TITLE)}</title><meta name="description" content="${esc(DESCRIPTION)}"><meta name="robots" content="noindex,nofollow">
<link rel="canonical" href="${origin}/emergency-dentist-mclean-va-tooth-pain-broken-tooth/"><link rel="icon" href="/favicon.ico">
<link rel="preload" as="image" href="${U}2026/07/treatment-room-web.jpg.webp">
<style>${CSS}</style></head><body>
<div class="bar"><div class="w"><a href="${MAPS}" target="_blank" rel="noopener">${ADDRESS}</a><a href="${TEL}">Call ${PHONE}</a></div></div>
<header class="top"><div class="w"><img src="${U}2026/07/image__4_-removebg-preview-300x108.png.webp" width="150" height="54" alt="Ideal Dental Solutions"><div class="r"><a class="ph" href="${TEL}">${PHONE}</a>${open("Request help")}</div></div></header>
<section class="hero"><div class="vid" id="vid" data-id="${VIDEO_ID}"></div><div class="w">
<h1>Tooth pain or a broken tooth in McLean? Call Ideal Dental Solutions.</h1>
<p>Call ${PHONE} and tell us what is going on. Our McLean office is near Tysons.</p>
<div class="row"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Request an appointment", "btn alt")}</div></div></section>
<section class="sec c"><div class="w"><h2 class="t">Exceptional Smiles. Only at Ideal Dental Solutions.</h2><p class="lead">Dr. Adili and the team at Ideal Dental Solutions are here to give you a smile you're genuinely proud of, done right the first time.</p>
<div class="cards">${CARDS.map((c) => `<div class="pc"><img src="${c.photo}" alt="${esc(c.alt)}" loading="lazy"><div><b>${esc(c.title)}</b>${esc(c.line)}</div></div>`).join("")}</div></div></section>
<section class="sec cream c"><div class="w ba"><h2 class="t">Before and After Photos</h2><p class="lead">Dr. Adili and the team at Ideal Dental Solutions are here to give you a smile you're genuinely proud of, done right the first time.</p>
<div class="track">${BA.map((p) => `<img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" width="540" height="540">`).join("")}</div>
<div class="nav"><button type="button" data-dir="-1" aria-label="Previous photos">&#8592;</button><button type="button" data-dir="1" aria-label="Next photos">&#8594;</button></div></div></section>
<section class="sec c"><div class="w"><h2 class="t">What patients say on Google</h2><p class="stars" aria-label="5 stars">★★★★★</p><p class="lead">Real reviews from patients of Ideal Dental Solutions.</p>
<div class="rv">${REVIEWS.map((r) => `<figure><div class="stars" aria-label="5 stars">★★★★★</div><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.who)}<small>Google review</small></figcaption></figure>`).join("")}</div></div></section>
<section class="sec cream c"><div class="w"><h2 class="t">Smile Reimagined at Ideal Dental Solutions</h2><p class="lead">Dr. Adili and the team at Ideal Dental Solutions bring together clinical excellence and genuine care — delivering smiles that look natural, feel right, and last a lifetime.</p>
<div class="steps">${STEPS.map(([t, x]) => `<div><b>${esc(t)}</b>${esc(x)}</div>`).join("")}</div><p style="margin:28px 0 0">${open("Schedule a Consultation", "btn line")}</p></div></section>
<section class="sec"><div class="w who"><img src="${U}2026/05/img-2364234-269x300.png.webp" width="269" height="300" alt="Dr. Mehdi S. Adili, DDS, Prosthodontist at Ideal Dental Solutions" loading="lazy"><div><h2 class="t" style="margin-bottom:8px">Dr. Mehdi S. Adili, DDS</h2><p style="margin:0 0 8px;font-weight:700">Prosthodontist at Ideal Dental Solutions</p><p style="margin:0">Dr. Adili, our principal dentist, received his DDS from Georgetown University and completed advanced training in TMJ disorders and restorative treatments. With over 20 years of clinical experience and a specialization in prosthodontics, he excels in transforming challenging cosmetic problems into beautiful smiles.</p></div></div></section>
<section class="sec dark"><div class="w visit"><div><h2 class="t">Visit us in McLean</h2><p style="margin:0 0 6px"><a href="${MAPS}" target="_blank" rel="noopener" style="color:#fff">${ADDRESS}</a></p><p style="margin:0 0 16px"><a href="${TEL}" style="color:#fff">${PHONE}</a></p>
<table>${HOURS.map(([a, h]) => `<tr><td>${esc(a)}</td><td>${esc(h)}</td></tr>`).join("")}</table><p style="margin:22px 0 0" class="row"><a class="btn" href="${TEL}">Call ${PHONE}</a>${open("Request an appointment", "btn alt")}</p></div>
<img src="${U}2026/07/office-lobby-web-768x579.jpg.webp" width="768" height="579" alt="The Ideal Dental Solutions reception area in McLean" loading="lazy"></div></section>
<section class="sec cream"><div class="w faq"><h2 class="t c">Questions</h2>${faq}</div></section>
<footer class="foot"><div class="w"><strong>Ideal Dental Solutions</strong> · ${ADDRESS} · <a href="${TEL}">${PHONE}</a><br><a href="/">idealdentalsolutions.com</a></div></footer>
<div class="sticky"><a class="btn" href="${TEL}">Call ${PHONE}</a></div>
<dialog id="req" aria-label="Request an appointment"><div class="card"><button type="button" class="x" aria-label="Close">&times;</button><h2>Request an appointment</h2>
<form id="lp-form" data-ttr-skip=""><input type="hidden" name="action" value="elementor_pro_forms_send_form"><input type="hidden" name="ttr_u" value=""><input type="hidden" name="ttr_r" value=""><input type="hidden" name="post_id" value="314"><input type="hidden" name="form_id" value="4c3fd22"><input type="hidden" name="referer_title" value="Emergency landing page"><input type="hidden" name="ttr_ft" value="">
<div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true"><input type="text" name="website_url" value="" tabindex="-1" autocomplete="off"></div>
<label for="n">Full Name <b>*</b></label><input id="n" type="text" name="form_fields[full_name]" autocomplete="name" required>
<label for="e">Email Address <b>*</b></label><input id="e" type="email" name="form_fields[email]" autocomplete="email" required>
<label for="p">Phone Number <b>*</b></label><input id="p" type="tel" name="form_fields[phone]" autocomplete="tel" required>
<label for="t">Preferred Callback Time <b>*</b></label><select id="t" name="form_fields[field_32e2b58]" required><option value="Morning">Morning</option><option value="Afternoon">Afternoon</option><option value="Evening">Evening</option></select>
<label for="c">Comments <b>*</b></label><textarea id="c" name="form_fields[field_e2db4d3]" rows="4" required></textarea>
<div class="g-recaptcha" data-sitekey="${RECAPTCHA_SITE_KEY}" style="margin-top:14px"></div>
<button type="submit" class="go">Schedule Appointment</button><div id="lp-msg" class="msg" role="status" aria-live="polite"></div></form></div></dialog>
<script type="application/ld+json">${faqLd}</script>
<script async src="https://www.google.com/recaptcha/api.js"></script>
${VIDEO}
${SCRIPT}
</body></html>`;
}
