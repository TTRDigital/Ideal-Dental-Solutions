/**
 * Adds the invisible parts of the form protection (lib/form-guard.ts) to every Elementor form:
 * a honeypot input people never see and a token input filled by a small script after the page loads.
 * And where the visit came from (TTR-6106): every page notes the visit's first referrer and landing address (VISIT_SCRIPT), and the form
 * carries them in two hidden inputs, ttr_r and ttr_u, for the TTR OS copy (lib/ttr-os.ts).
 */
const FORM = /(<form class="elementor-form"[^>]*>)/g;
const FIELDS =
  '<input type="hidden" name="ttr_ft" value="">' +
  '<input type="hidden" name="ttr_r" value=""><input type="hidden" name="ttr_u" value="">' +
  '<div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true">' +
  '<input type="text" name="website_url" value="" tabindex="-1" autocomplete="off"></div>';

const SCRIPT =
  "<script>(function(){var t=0;function f(){fetch('/api/form-token/',{cache:'no-store',credentials:'same-origin'})" +
  ".then(function(r){return r.json()}).then(function(j){if(!j||!j.token)return;" +
  "document.querySelectorAll('input[name=ttr_ft]').forEach(function(i){i.value=j.token})})" +
  ".catch(function(){if(t++<4)setTimeout(f,2000*t)})}" +
  "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();" +
  "setInterval(f,5400000)})()</script>";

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
  return html.replace(FORM, `$1${FIELDS}`).replace("</body>", `${SCRIPT}</body>`);
}
