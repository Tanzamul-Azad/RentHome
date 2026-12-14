import { locales } from '@renthome/i18n/locales';

/**
 * The prototype's branded preloader. It shows only on the first landing visit in a session, never under
 * reduced motion or Save-Data. `preloaderDecision` runs from the root layout's <head> before first paint,
 * so nothing flashes; LandingMotion then tracks fonts and the hero video and lifts it (0.45 s at least,
 * 1.6 s at most). The script lives in the layout, not here, because React never runs a <script> it
 * creates on the client: a soft navigation into the landing would render a dead tag and warn.
 */
const landingPath = `^/(${locales.join('|')})/?$`;

export const preloaderDecision = `try{var m=matchMedia('(prefers-reduced-motion: reduce)').matches,s=navigator.connection&&navigator.connection.saveData;if(new RegExp('${landingPath}').test(location.pathname)&&!m&&!s&&sessionStorage.getItem('rah-seen')!=='1'){var r=document.documentElement;r.classList.add('pl-on');setTimeout(function(){r.classList.remove('pl-on')},2400)}}catch(e){}`;

export function PreloaderGate() {
  return (
    <div className="preloader" aria-hidden="true">
      <span className="brand">
        bhara<i>ghor</i>
      </span>
      <span className="pl-bar">
        <b />
      </span>
    </div>
  );
}
