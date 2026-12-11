/**
 * The prototype's branded preloader. It shows only on the first landing visit in a session, never under
 * reduced motion or Save-Data. The tiny inline script decides before first paint, so nothing flashes;
 * LandingMotion then tracks fonts and the hero video and lifts it (0.45 s at least, 1.6 s at most).
 */
const decide = `try{var m=matchMedia('(prefers-reduced-motion: reduce)').matches,s=navigator.connection&&navigator.connection.saveData;if(!m&&!s&&sessionStorage.getItem('rah-seen')!=='1')document.documentElement.classList.add('pl-on')}catch(e){}`;

export function PreloaderGate() {
  return (
    <>
      <div className="preloader" aria-hidden="true">
        <span className="brand">
          bhara<i>ghor</i>
        </span>
        <span className="pl-bar">
          <b />
        </span>
      </div>
      <script dangerouslySetInnerHTML={{ __html: decide }} />
    </>
  );
}
