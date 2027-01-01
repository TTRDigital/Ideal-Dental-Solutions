import { MIN_SECONDS } from "../form-guard.ts";

/**
 * Adds the invisible parts of the form protection (lib/form-guard.ts) to every Elementor form:
 * a honeypot input people never see and a token input filled by a small script after the page loads.
 * Also keeps a press on the button that comes before the page can send the form (HOLD below).
 * And where the visit came from (TTR-6106): every page notes the visit's first referrer and landing address (VISIT_SCRIPT), and the form
 * carries them in two hidden inputs, ttr_r and ttr_u, for the TTR OS copy (lib/ttr-os.ts).
 */
const FORM = /(<form class="elementor-form"[^>]*>)/g;
const FIRST_FORM = new RegExp(FORM.source);
const FIELDS =
  '<input type="hidden" name="ttr_ft" value="">' +
  '<input type="hidden" name="ttr_r" value=""><input type="hidden" name="ttr_u" value="">' +
  '<div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true">' +
  '<input type="text" name="website_url" value="" tabindex="-1" autocomplete="off"></div>';

const SCRIPT =
  "<script>(function(){var t=0;function f(){fetch('/api/form-token/',{cache:'no-store',credentials:'same-origin'})" +
  ".then(function(r){return r.json()}).then(function(j){if(!j)return;window.ttrFtAt=j.token?Date.now():1;if(!j.token)return;" +
  "document.querySelectorAll('input[name=ttr_ft]').forEach(function(i){i.value=j.token})})" +
  ".catch(function(){setTimeout(f,Math.min(2000*++t,8000))})}" +
  "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();" +
  "setInterval(f,5400000)})()</script>";

/**
 * Elementor's script sends the form, and on a slow phone it is ready seconds after the form can be filled in.
 * A press before that is held, with a note under the form, and pressed again once the form is ready: Elementor
 * listens, and the token is old enough for the server (MIN_SECONDS in lib/form-guard.ts, plus a margin; ttrFtAt is
 * 1 when the site has no token).
 * It goes through the same button, so every check applies. The note has its own light box: forms sit on dark and
 * on white. This script sits before the first form: it has to be there before the button is.
 */
const TOKEN_AGE_MS = (MIN_SECONDS + 1) * 1000;
const HOLD =
  "<script>(function(){function ready(f){var q=window.jQuery,e=q&&q._data&&q._data(f,'events');" +
  `return !!(e&&e.submit&&window.ttrFtAt&&Date.now()-window.ttrFtAt>${TOKEN_AGE_MS})}` +
  "function note(f,t){var n=f.querySelector('[data-early-note]');if(!n){n=document.createElement('div');" +
  "n.style.cssText='margin:12px 5px 0;padding:12px 16px;border:1px solid #ccc;border-radius:4px;background:#fff;color:#1a1a1a;font-size:16px;line-height:1.5';n.setAttribute('role','status');n.setAttribute('data-early-note','');f.appendChild(n)}n.innerHTML=t;n.scrollIntoView({block:'nearest'})}" +
  "window.addEventListener('submit',function(e){var f=e.target;" +
  "if(!f.classList||!f.classList.contains('elementor-form')||!f.ttrHeld&&ready(f))return;" +
  "e.preventDefault();e.stopImmediatePropagation();if(f.ttrHeld)return;f.ttrHeld=true;" +
  "note(f,'Sending your request. One moment, please.');var since=Date.now(),late=false;" +
  "var i=setInterval(function(){" +
  "if(ready(f)){clearInterval(i);f.ttrHeld=false;f.querySelector('[data-early-note]').remove();" +
  "var b=f.querySelector('[type=submit]');if(f.requestSubmit)f.requestSubmit(b);else b.click();return}" +
  "if(!late&&Date.now()-since>15000){late=true;note(f,'Your request has not been sent yet. We are still trying. To reach us now, " +
  `call <a href="tel:+17034420442" style="color:inherit;white-space:nowrap">(703) 442-0442</a>.')}` +
  "},200)},true)})()</script>";

/**
 * The first page of the visit keeps its referrer and address in the tab's session storage; a later page with new campaign codes
 * (utm_*, gclid, fbclid) starts again from there. The form's ttr_r and ttr_u get them. Without storage, the page's own. Plain old JavaScript.
 */
export const VISIT_SCRIPT = `(function(){
var at={r:document.referrer||'',u:location.href};
try{var ss=sessionStorage,old=ss.getItem('ids_visit'),codes=/[?&](utm_[a-z]+|gclid|fbclid|gbraid|wbraid)=/i.test(location.search);
if(old&&!codes)at=JSON.parse(old)||at;else ss.setItem('ids_visit',JSON.stringify(at))}catch(e){}
function fill(){document.querySelectorAll('input[name=ttr_r]').forEach(function(i){i.value=String(at.r||'').slice(0,1000)});
document.querySelectorAll('input[name=ttr_u]').forEach(function(i){i.value=String(at.u||'').slice(0,1000)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fill);else fill()
})()`;

export function withFormGuard(html: string) {
  // Every page notes where the visit came from (most first pages have no form).
  if (html.includes("</head>") && !html.includes('id="ttr-form-visit"')) html = html.replace("</head>", `<script id="ttr-form-visit">${VISIT_SCRIPT}</script>\n</head>`);
  if (!FORM.test(html)) return html;
  FORM.lastIndex = 0;
  return html.replace(FORM, `$1${FIELDS}`).replace(FIRST_FORM, `${HOLD}$1`).replace("</body>", `${SCRIPT}</body>`);
}
