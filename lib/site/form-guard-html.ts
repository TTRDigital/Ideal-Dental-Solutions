/**
 * Adds the invisible parts of the form protection (lib/form-guard.ts) to every Elementor form:
 * a honeypot input people never see and a token input filled by a small script after the page loads.
 * Also (TTR-4674): data-ttr-skip on the form, since the server sends TTR OS its copy of the lead (lib/ttr-os-lead.ts), and the
 * visit's landing address and referrer as ttr_u and ttr_r (kept for the visit in sessionStorage, as the tracker keeps them), so
 * TTR OS still sees where the lead came from.
 */
const FORM = /(<form class="elementor-form"[^>]*>)/g;
const FIELDS =
  '<input type="hidden" name="ttr_ft" value=""><input type="hidden" name="ttr_u" value=""><input type="hidden" name="ttr_r" value="">' +
  '<div style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden" aria-hidden="true">' +
  '<input type="text" name="website_url" value="" tabindex="-1" autocomplete="off"></div>';

/** The visit's first address and referrer, kept for the visit and put in every form's ttr_u and ttr_r. */
export const VISIT_SCRIPT =
  "<script>(function(){try{var s=window.sessionStorage;if(!s.getItem('ids_u')){s.setItem('ids_u',location.href);s.setItem('ids_r',document.referrer||'')}" +
  "var u=s.getItem('ids_u')||location.href,r=s.getItem('ids_r')||'';" +
  "document.querySelectorAll('input[name=ttr_u]').forEach(function(i){i.value=u.slice(0,1000)});" +
  "document.querySelectorAll('input[name=ttr_r]').forEach(function(i){i.value=r.slice(0,1000)})}catch(e){}})()</script>";

const SCRIPT =
  "<script>(function(){var t=0;function f(){fetch('/api/form-token/',{cache:'no-store',credentials:'same-origin'})" +
  ".then(function(r){return r.json()}).then(function(j){if(!j||!j.token)return;" +
  "document.querySelectorAll('input[name=ttr_ft]').forEach(function(i){i.value=j.token})})" +
  ".catch(function(){if(t++<4)setTimeout(f,2000*t)})}" +
  "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',f);else f();" +
  "setInterval(f,5400000)})()</script>";

export function withFormGuard(html: string) {
  if (!FORM.test(html)) return html;
  FORM.lastIndex = 0;
  return html
    .replace(FORM, (tag) => `${tag.replace(/>$/, ' data-ttr-skip="">')}${FIELDS}`)
    .replace("</body>", `${SCRIPT}${VISIT_SCRIPT}</body>`);
}
