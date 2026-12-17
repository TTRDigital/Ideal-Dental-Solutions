/**
 * The Google Ads landing page for the emergency and general dentistry search campaign (TTR-4646).
 * One job: get a visitor with tooth trouble to call (703) 442-0442 or request an appointment.
 *
 * Words come only from what the practice has approved: the About Us bio of Dr. Adili (word for word), the opening hours
 * in the site footer, the service names and the live service pages' own descriptions. Held back on purpose until the
 * practice confirms them (brain rules, Dec 2026): same-day, 24/7 and walk-in wording, insurance or payment lines,
 * any booking process beyond the site's appointment request, and any claim about results.
 * Standalone (no menu to leave by), noindex, and not in the sitemap.
 */

const PHONE = "(703) 442-0442";
const TEL = "tel:+17034420442";
const U = "/wp-content/uploads/";
const RECAPTCHA_SITE_KEY = "6Le8tSguAAAAAEPtlyu5mntgQIQD43g-H92mgeZW";
const TITLE = "Tooth Pain or a Broken Tooth in McLean, VA | Ideal Dental Solutions";
const DESCRIPTION = "Tooth pain, a broken tooth or a dental problem in McLean or Tysons? Call Ideal Dental Solutions at (703) 442-0442 or request an appointment online.";

const HOURS: [string, string][] = [
  ["Monday to Thursday", "9am – 5pm"],
  ["Friday", "8:30am – 3pm"],
  ["Every other Saturday", "8am – 2pm"],
  ["Sunday", "Closed"],
];

const CARDS: { title: string; line: string; href: string }[] = [
  { title: "Toothache or infection", line: "Root Canal Therapy, to save an infected tooth and stop tooth pain.", href: "/services/restorative-dentistry/root-canal-therapy/" },
  { title: "Cavity or damaged tooth", line: "Dental Fillings that repair cavities and blend with your smile.", href: "/services/restorative-dentistry/dental-fillings/" },
  { title: "A tooth that cannot be saved", line: "Tooth Extractions, when a tooth cannot be saved.", href: "/services/restorative-dentistry/tooth-extractions/" },
];

const FAQ: [string, string][] = [
  ["What should I do first?", `Call us at ${PHONE} and tell us what is going on. We will tell you the next step.`],
  ["Where is the office?", "8280 Greensboro Drive, Unit 105, McLean, VA 22102, close to Tysons."],
  ["What are your opening hours?", "Monday to Thursday 9am to 5pm, Friday 8:30am to 3pm, and every other Saturday 8am to 2pm. We are closed on Sundays."],
  ["Can I ask for an appointment online?", "Yes. Send the short form on this page and our team will call you back, or call us directly."],
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CSS = `
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:"Urbanist",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:17px;line-height:1.6;color:#333;background:#fff}
a{color:#c94a06}img{max-width:100%;height:auto;display:block}
.w{max-width:1100px;margin:0 auto;padding:0 20px}
.top{background:#fef8f3}
.top .w{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:68px}
.top img{width:150px;height:auto}.top .r{display:flex;align-items:center;gap:16px}.top .ph{color:#1a1a1a;font-weight:700;text-decoration:none;font-size:17px;display:none}
.call{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:#ff6310;color:#fff;text-decoration:none;font-weight:700;border-radius:8px;padding:14px 22px;min-height:48px;font-size:18px}
.call:hover{background:#c94a06}
.call.alt{background:transparent;color:#fff;border:2px solid #fff;border-radius:999px}.call{border-radius:999px}
.call.alt:hover{background:rgba(255,255,255,.14)}
.top .call{padding:10px 14px;font-size:15px;min-height:44px;white-space:nowrap}
.hero{position:relative;color:#fff;min-height:min(86vh,780px);display:flex;align-items:flex-end;overflow:hidden;background:#1a1a1a url(${U}2026/07/treatment-room-web.jpg.webp) center 55%/cover no-repeat}
.hero .vid{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 1.2s}.hero .vid.on{opacity:1}
.hero .vid iframe{position:absolute;top:50%;left:50%;width:max(100vw,177.78vh);height:max(56.25vw,100vh);transform:translate(-50%,-50%);border:0;pointer-events:none}
.hero:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(to top,rgba(20,14,18,.78),rgba(20,14,18,.18) 55%,rgba(20,14,18,.32))}
.hero .w{position:relative;z-index:2;width:100%;padding-top:96px;padding-bottom:56px}
.hero h1{font-size:36px;line-height:1.1;font-weight:600;margin:0 0 14px;max-width:760px}
.hero p{font-size:19px;margin:0 0 26px;max-width:560px}
.hero .row{display:flex;flex-wrap:wrap;gap:12px}
.req{padding:56px 0;background:#fff}.card{background:#fff;color:#333;border-radius:16px;padding:28px;max-width:560px;margin:0 auto;border:1px solid #e7e4d8;box-shadow:0 10px 36px rgba(0,0,0,.08)}
.card h2{margin:0 0 4px;font-size:22px;color:#1a1a1a}
.card p.s{margin:0 0 16px;font-size:15px;color:#555}
label{display:block;font-weight:600;font-size:15px;margin:12px 0 4px;color:#1a1a1a}
input[type=text],input[type=tel],input[type=email],textarea{width:100%;font:inherit;padding:12px;border:1px solid #bdb9ab;border-radius:8px;background:#fff;min-height:48px}
textarea{min-height:84px;resize:vertical}
.card button{margin-top:16px;width:100%;border:0;cursor:pointer;background:#ff6310;color:#fff;font:inherit;font-weight:700;font-size:18px;border-radius:8px;min-height:50px}
.card button:disabled{opacity:.6}
.msg{margin-top:12px;font-size:15px}.msg.ok{color:#1b6b2f;font-weight:600}.msg.err{color:#a32020}
.sec{padding:52px 0}.sec.cream{background:#fafaf4}.sec.dark{background:#1a1a1a;color:#fff}
h2.t{font-size:28px;line-height:1.2;margin:0 0 20px;color:#1a1a1a}.dark h2.t{color:#fff}
.cards{display:grid;gap:16px;grid-template-columns:1fr}
.cards a{display:block;background:#fff;border:1px solid #e7e4d8;border-radius:12px;padding:20px;text-decoration:none;color:#333}
.cards a b{display:block;font-size:20px;color:#1a1a1a;margin-bottom:6px}
.who{display:grid;gap:24px;align-items:center;grid-template-columns:1fr}
.who img{border-radius:12px;max-width:240px}
.faq details{border-bottom:1px solid #e7e4d8;padding:14px 0}.faq summary{cursor:pointer;font-weight:700;font-size:18px;color:#1a1a1a}.faq p{margin:8px 0 0}
.band{text-align:center}.band p{max-width:560px;margin:0 auto 22px;font-size:19px}.band .row{justify-content:center;display:flex;flex-wrap:wrap;gap:12px}
.foot{background:#111;color:#cfcdc4;font-size:14px;padding:26px 0}.foot a{color:#fff}
.sticky{display:none}
@media(min-width:860px){.top .ph{display:inline}.hero .w{padding-bottom:72px}.hero h1{font-size:50px}.cards{grid-template-columns:repeat(3,1fr)}.who{grid-template-columns:240px 1fr}}
@media(max-width:859px){.sticky{display:block;position:fixed;left:0;right:0;bottom:0;z-index:20;background:#fff;border-top:1px solid #e7e4d8;padding:10px 16px}.sticky .call{width:100%}body{padding-bottom:72px}}
`;

const VIDEO = `<script>(function(){var v=document.getElementById("vid");if(!v||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))return;var id=v.getAttribute("data-id");function go(){var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&mute=1&loop=1&playlist="+id+"&controls=0&modestbranding=1&playsinline=1&rel=0&disablekb=1&iv_load_policy=3";f.setAttribute("allow","autoplay;encrypted-media");f.setAttribute("title","Ideal Dental Solutions");f.setAttribute("aria-hidden","true");f.tabIndex=-1;f.onload=function(){setTimeout(function(){v.className="vid on"},700)};v.appendChild(f)}if(document.readyState==="complete")setTimeout(go,300);else addEventListener("load",function(){setTimeout(go,300)})})();</script>`;
const SCRIPT = `<script>(function(){
var f=document.getElementById("lp-form"),m=document.getElementById("lp-msg"),b=f.querySelector("button");
function tok(){fetch("/api/form-token/",{cache:"no-store",credentials:"same-origin"}).then(function(r){return r.json()}).then(function(j){if(j&&j.token)f.querySelector("[name=ttr_ft]").value=j.token}).catch(function(){})}
tok();setInterval(tok,5400000);
var q=new URLSearchParams(location.search);["gclid","gbraid","wbraid","utm_source","utm_medium","utm_campaign","utm_term"].forEach(function(k){if(q.get(k)){var i=document.createElement("input");i.type="hidden";i.name="form_fields["+k+"]";i.value=q.get(k).slice(0,200);f.appendChild(i)}});
f.addEventListener("submit",function(e){e.preventDefault();m.className="msg";m.textContent="";b.disabled=true;
var d=new FormData(f);fetch("/wp-admin/admin-ajax.php",{method:"POST",body:d,credentials:"same-origin"}).then(function(r){return r.json()}).then(function(j){
if(j&&j.success){m.className="msg ok";m.textContent="Thank you. We received your request and will call you back. If it cannot wait, call ${PHONE}.";f.reset();tok();try{window.gtag("event","generate_lead",{form_name:"emergency-landing",page_path:location.pathname,transport_type:"beacon"})}catch(x){}}
else{m.className="msg err";m.textContent=(j&&j.data&&j.data.message)||"Something went wrong. Please call ${PHONE}.";b.disabled=false}
}).catch(function(){m.className="msg err";m.textContent="Something went wrong. Please call ${PHONE}.";b.disabled=false})});
})();</script>`;

export function emergencyLandingHtml(origin: string): string {
  const faq = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
  const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(TITLE)}</title><meta name="description" content="${esc(DESCRIPTION)}"><meta name="robots" content="noindex,nofollow">
<link rel="canonical" href="${origin}/emergency-dentist-mclean/"><link rel="icon" href="/favicon.ico">
<link rel="preload" as="image" href="${U}2026/07/treatment-room-web.jpg.webp">
<style>${CSS}</style></head><body>
<header class="top"><div class="w"><img src="${U}2026/07/image__4_-removebg-preview-300x108.png.webp" width="150" height="54" alt="Ideal Dental Solutions"><div class="r"><a class="ph" href="${TEL}">${PHONE}</a><a class="call" href="${TEL}">Call now</a></div></div></header>
<section class="hero"><div class="vid" id="vid" data-id="bgo-jxA1cKY"></div><div class="w">
<h1>Tooth pain or a broken tooth in McLean? Call Ideal Dental Solutions.</h1>
<p>Call ${PHONE} and tell us what is going on. Our McLean office is near Tysons.</p>
<div class="row"><a class="call" href="${TEL}">Call ${PHONE}</a><a class="call alt" href="#request">Request an appointment</a></div></div></section>
<section class="req"><div class="w"><div class="card" id="request"><h2>Request an appointment</h2><p class="s">Send us a few details and our team will call you back.</p>
<form id="lp-form" novalidate><input type="hidden" name="action" value="elementor_pro_forms_send_form"><input type="hidden" name="post_id" value="lp-emergency"><input type="hidden" name="form_id" value="emergency"><input type="hidden" name="referrer" value=""><input type="hidden" name="ttr_ft" value="">
<div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true"><input type="text" name="website_url" value="" tabindex="-1" autocomplete="off"></div>
<label for="n">Full name</label><input id="n" type="text" name="form_fields[Full Name]" autocomplete="name" required>
<label for="p">Phone number</label><input id="p" type="tel" name="form_fields[Phone Number]" autocomplete="tel" required>
<label for="e">Email address</label><input id="e" type="email" name="form_fields[Email Address]" autocomplete="email">
<label for="c">What is going on?</label><textarea id="c" name="form_fields[Comments]"></textarea>
<div class="g-recaptcha" data-sitekey="${RECAPTCHA_SITE_KEY}" style="margin-top:12px"></div>
<button type="submit">Send my request</button><div id="lp-msg" class="msg" role="status" aria-live="polite"></div></form></div></section>
<section class="sec cream"><div class="w"><h2 class="t">What is bothering you?</h2><div class="cards">${CARDS.map((c) => `<a href="${c.href}"><b>${esc(c.title)}</b>${esc(c.line)}</a>`).join("")}</div>
<p style="margin:20px 0 0">Not sure which one it is? <a href="${TEL}">Call ${PHONE}</a> and tell us.</p></div></section>
<section class="sec"><div class="w who"><img src="${U}2026/05/img-2364234-269x300.png.webp" width="269" height="300" alt="Dr. Mehdi S. Adili, DDS, Prosthodontist at Ideal Dental Solutions" loading="lazy"><div><h2 class="t" style="margin-bottom:8px">Dr. Mehdi S. Adili, DDS</h2><p style="margin:0 0 8px;font-weight:700">Prosthodontist at Ideal Dental Solutions</p><p style="margin:0">Dr. Adili, our principal dentist, received his DDS from Georgetown University and completed advanced training in TMJ disorders and restorative treatments. With over 20 years of clinical experience and a specialization in prosthodontics, he excels in transforming challenging cosmetic problems into beautiful smiles.</p></div></div></section>
<section class="sec cream"><div class="w faq"><h2 class="t">Questions</h2>${faq}</div></section>
<section class="sec dark band"><div class="w"><h2 class="t">Tooth trouble? Give us a call.</h2><p>${PHONE}<br>8280 Greensboro Drive, Unit 105, McLean, VA 22102</p><div class="row"><a class="call" href="${TEL}">Call ${PHONE}</a><a class="call alt" href="#request">Request an appointment</a></div></div></section>
<footer class="foot"><div class="w"><strong>Ideal Dental Solutions</strong> · 8280 Greensboro Drive, Unit 105, McLean, VA 22102 · <a href="${TEL}">${PHONE}</a><br>${HOURS.map(([d, h]) => `${esc(d)} ${esc(h)}`).join(" · ")}<br><a href="/">idealdentalsolutions.com</a></div></footer>
<div class="sticky"><a class="call" href="${TEL}">Call ${PHONE}</a></div>
<script type="application/ld+json">${faqLd}</script>
<script async src="https://www.google.com/recaptcha/api.js"></script>
${VIDEO}
${SCRIPT}
</body></html>`;
}
