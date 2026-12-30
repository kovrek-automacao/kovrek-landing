export function Icon({name}) {
  return <svg aria-hidden="true" className="ico"><use href={'#i-' + name} /></svg>
}

export function Brand() {
  return (
  <a className="brand assinar" href="#inicio" aria-label="Kovrek — Início">
  <svg viewBox="0 -1 246 50" aria-hidden="true" focusable="false">
   <g className="monograma" fill="none" strokeLinecap="round" strokeWidth="9.6">
    <use className="haste" href="#kv-haste" stroke="url(#kv-vertical)" strokeWidth="10.8"/>
    <use className="volta" href="#kv-volta" stroke="url(#kv-dobra)"/>
    <use className="reflexo volta" href="#kv-volta"/>
    <use className="laco" href="#kv-laco" stroke="url(#kv-frente)"/>
    <use className="reflexo laco" href="#kv-laco"/>
   </g>
   <g className="nome" fill="currentColor" fillRule="evenodd" transform="translate(61 2)">
    <use href="#kv-inicial" x="0"/>
    <use href="#kv-o" x="35.2"/>
    <use href="#kv-v" x="66.85"/>
    <use href="#kv-r" x="100.35"/>
    <use href="#kv-e" x="120"/>
    <use href="#kv-final" x="152.45"/>
   </g>
  </svg>
 </a>
  )
}

export function Artwork() {
  return (
  <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true"><defs>
<linearGradient id="kv-vertical" gradientUnits="userSpaceOnUse" x1="6" y1="1" x2="6" y2="47">
   <stop offset="0" stopColor="#ff7528"/><stop offset="0.23" stopColor="#df4409"/><stop offset="0.48" stopColor="#9c2600"/><stop offset="0.68" stopColor="#af2f00"/><stop offset="1" stopColor="#f8610b"/>
  </linearGradient>
  <linearGradient id="kv-dobra" gradientUnits="userSpaceOnUse" x1="7" y1="24" x2="44" y2="24">
   <stop offset="0" stopColor="#e74606"/><stop offset="0.19" stopColor="#ff8526"/><stop offset="0.36" stopColor="#e64c08"/><stop offset="0.53" stopColor="#8d1c00"/><stop offset="0.78" stopColor="#e54a04"/><stop offset="1" stopColor="#ff842c"/>
  </linearGradient>
  <linearGradient id="kv-frente" gradientUnits="userSpaceOnUse" x1="7" y1="24" x2="44" y2="24">
   <stop offset="0" stopColor="#e74606"/><stop offset="0.19" stopColor="#ff8526"/><stop offset="0.48" stopColor="#ff6415"/><stop offset="0.84" stopColor="#cd3100"/><stop offset="1" stopColor="#ea4c0b"/>
  </linearGradient>
  <path id="kv-haste" pathLength="100" d="M6 42V6"/>
  <path id="kv-volta" pathLength="100" d="M44 5.5C31 5.5 29 32.7 16.5 32.7C10.8 32.7 7 28.8 7 24"/>
  <path id="kv-laco" pathLength="100" d="M7 24C7 19.2 10.8 15.3 16.5 15.3C29 15.3 31 42.5 44 42.5"/>
  <path id="kv-inicial" d="M0 5Q0 3 2 3H9V18H10.5C14 18 16 15 18.5 11.3L22.4 5.6Q24.2 3 27.3 3H35L26 16C24 19 22.4 20.7 20 21.6C22.7 22.6 24.5 24.6 26.4 27.5L35.5 41H27.8Q24.7 41 22.9 38.4L18 31C15.6 27.3 14 26 10 26H9V41H0Z"/>
  <path id="kv-o" d="M15.9 10.4C25.4 10.4 31.7 16.4 31.7 26C31.7 35.4 25.4 41.6 15.9 41.6C6.4 41.6 0 35.4 0 26C0 16.4 6.4 10.4 15.9 10.4ZM15.9 17.4C11.5 17.4 8.6 20.3 8.6 26C8.6 31.6 11.5 34.6 15.9 34.6C20.3 34.6 23.1 31.6 23.1 26C23.1 20.3 20.3 17.4 15.9 17.4Z"/>
  <path id="kv-v" d="M0 11H7Q9.1 11 9.8 13.2L16.1 33.1L22.6 13.2Q23.3 11 25.5 11H32L21.3 38.4Q20.3 41 17.7 41H12Z"/>
  <path id="kv-r" d="M0 11H8.2V17C10.1 12.7 13.1 10.5 18.9 10.8V19.1C12.4 18.6 8.6 21.5 8.6 28.5V41H0Z"/>
  <path id="kv-e" d="M29.4 31.6C27.4 38.2 22.3 41.6 15.2 41.6C5.8 41.6 0 35.3 0 26C0 16.9 6 10.4 15 10.4C24.9 10.4 29.7 17.3 29.7 25.9L8.9 30Q10.6 35 15.9 35C19.2 35 21.3 33.6 22.5 31.6ZM8.1 24.4L21.3 21.6C20.6 18.4 18.3 16.8 15 16.8C11.1 16.8 8.4 19.5 8.1 24.4Z"/>
  <path id="kv-final" d="M0 3Q0 1 2 1H8.6V22H9.4C12 22 13.7 20.7 15.5 18L18.6 13.4Q20.2 11 22.9 11H30L23.2 20.3Q20.9 23.6 18.3 24.9Q21.4 26 23.6 29.6L31.3 41H24.3Q21.6 41 20 38.6L16 32.6C14.4 30.2 12.5 29 9.8 29H8.6V41H0Z"/>

<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></symbol>
<symbol id="i-up" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></symbol>
<symbol id="i-down" viewBox="0 0 24 24"><path d="M12 3v17m-7-7 7 7 7-7"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M3 7h18M3 16h13l4-4"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="m5 5 14 14M5 19 19 5"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><path d="m7 4 13 8-13 8Z"/></symbol>
<symbol id="i-pause" viewBox="0 0 24 24"><path d="M8 5v14m8-14v14"/></symbol>
<symbol id="i-fold" viewBox="0 0 24 24"><path d="M2 17 9 4l6 16 7-13M5 20l5-9 3 8m4-13 2-3"/></symbol>
<symbol id="i-listen" viewBox="0 0 24 24"><path d="M2 11v3m4-7v11m4-15v17m4-14v10m4-6v4m4-6-4 4"/></symbol>
<symbol id="i-map" viewBox="0 0 24 24"><path d="M3 6h4v4H3zM17 3h4v4h-4zm0 14h4v4h-4zM7 8h3l3-3h4m-7 3v7l4 4h3"/></symbol>
<symbol id="i-build" viewBox="0 0 24 24"><path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/></symbol>
<symbol id="i-adjust" viewBox="0 0 24 24"><path d="M3 6h8l2-2h4v5h-6V6m6 0h4M3 17h4v-3h6v5H7v-2m6 0h8"/></symbol>
<symbol id="i-house" viewBox="0 0 24 24"><path d="M2 11 12 3l10 8M5 9v12h14V9m-9 12v-6l4-3v9"/></symbol>
<symbol id="i-clinic" viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6zm0 12 6-6"/></symbol>
<symbol id="i-solar" viewBox="0 0 24 24"><path d="M2 16h20M5 16a7 7 0 0 1 14 0M12 3v2M3 6l2 2m16-2-2 2M8 16l-3 5m12-5 2 5m-7-5v5M4 19h16"/></symbol>
<symbol id="i-person" viewBox="0 0 24 24"><path d="M3 21v-2c0-4 4-6 9-6s9 2 9 6v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M6 21l4-4"/></symbol>
<symbol id="i-team" viewBox="0 0 24 24"><path d="M2 20v-2c0-5 14-5 14 0v2M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0m3-4c5 0 5 8 0 8m2 2 4 4v2"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></symbol>
<symbol id="i-plus" viewBox="0 0 24 24"><path d="M4 12h16M12 4v16"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9m0 4v5l4 3m0-8 4-4"/></symbol>
<symbol id="i-paper" viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h5"/></symbol>
<symbol id="i-repeat" viewBox="0 0 24 24"><path d="M7 7h13v14H7zm-4 9V3h12M10 13l3-3m-3 7h6"/></symbol>
<symbol id="i-chat" viewBox="0 0 24 24"><path d="M3 4h18v13h-9l-6 4v-4H3zM7 9h10m-10 4h6"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><path d="M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-2 5 6 6M8 10l3-3"/></symbol>
<symbol id="i-calendar" viewBox="0 0 24 24"><path d="M3 6h18v15H3zM8 3v6m8-6v6M3 12h18m-12 5 2 2 4-4"/></symbol>
<symbol id="i-go" viewBox="0 0 24 24"><path d="M3 12h9l6-6m-4 0h4v4m-6 2 6 6m-4 0h4v-4"/></symbol>
<linearGradient id="sunfold" x1="0" y1="0" x2="1" y2=".7"><stop stopColor="#fff6cf"/><stop offset=".55" stopColor="#ffae5f"/><stop offset="1" stopColor="#d74707"/></linearGradient>
<linearGradient id="shadowfold" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#ff9949"/><stop offset=".5" stopColor="#e04c0b"/><stop offset="1" stopColor="#7c2106"/></linearGradient>
<linearGradient id="brightfold" x1=".35" y1="0" x2=".6" y2="1"><stop stopColor="#fffef6"/><stop offset="1" stopColor="#ffcf97"/></linearGradient>
<symbol id="paper-house" viewBox="0 0 148 104">
 <path fill="url(#brightfold)" d="m16 50 34-38 34 38v46H16z"/>
 <path fill="url(#sunfold)" d="m84 49 43-12v45L84 96z"/>
 <path fill="url(#shadowfold)" d="m50 12 45-8 42 38-53 13z"/>
 <path stroke="#fdb87a" strokeWidth="1.2" d="m60 10 36 42m-25-44 38 41M82 6l39 39"/>
 <path fill="url(#sunfold)" d="m6 55 44-43 43 43H79L50 26 20 55Z"/>
 <path fill="#a53404" d="M36 96V60h25v36z"/><path className="door" fill="url(#sunfold)" d="M36 96V60l21 4v35z"/>
 <path fill="url(#shadowfold)" d="m96 61 10-3v13l-10 3zm15-4 10-3v13l-10 3z"/>
</symbol>
<symbol id="paper-date" viewBox="0 0 148 104">
 <path fill="url(#shadowfold)" d="m44 14 74 5 22 61-81 9z"/>
 <path fill="#992e04" d="m19 98 40-9 81-9-47 18z"/>
 <path fill="url(#sunfold)" d="m36 13 82 6-20 79H15z"/>
 <path fill="url(#brightfold)" d="m34 11 80 6-21 76H9z"/>
 <path fill="url(#shadowfold)" d="m34 11 80 6-6 21-81-4z"/>
 <path stroke="#ffe9c8" strokeWidth="6" strokeLinecap="round" d="M51 22 55 7m29 17 4-15"/>
 <path fill="url(#sunfold)" d="m34 45 12 .4-3 11H31zm21 1 12 .4-3 11H52zm21 1 12 .4-3 11H73zM29 65h12l-3 11H26zm21 1h12l-3 11H47z"/>
 <path className="date" stroke="#a62d06" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" d="m68 71 5 5 13-13"/>
</symbol>
<symbol id="paper-sun" viewBox="0 0 148 104">
 <circle cx="102" cy="33" r="29" fill="url(#sunfold)"/>
 <path fill="url(#shadowfold)" d="m34 39 80-8 22 52-78 15z"/>
 <path fill="url(#sunfold)" d="m34 39 24 59-45-8z"/>
 <path fill="url(#brightfold)" d="m34 39 80-8-23 51-81 9z"/>
 <path className="panel" fill="url(#shadowfold)" d="m36 42 72-7-20 44-72 8z"/>
 <path stroke="#ffebca" strokeWidth="1.5" d="M29 57l72-7M23 72l72-8M54 40 34 85m38-47L52 83m38-46L70 81"/>
</symbol>
</defs></svg>
  )
}
