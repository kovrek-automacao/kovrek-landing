export function Icon({name}) {
  return <svg aria-hidden="true" className="ico"><use href={'#i-' + name} /></svg>
}

export function Brand({inverse=false}) {
  const logo = inverse ? 'maatup-logo-tricolor-light' : 'maatup-logo-modular'
  return <a className="brand" href="#inicio" aria-label="MaatUp — Início">
    <img src={'assets/brand/'+logo+'.svg'+(inverse?'':'?v=m-vortex-1')} width={inverse?265:309} height="64" alt="MaatUp"/>
  </a>
}

export function Artwork() {
  return (
  <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true"><defs>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></symbol>
<symbol id="i-up" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></symbol>
<symbol id="i-down" viewBox="0 0 24 24"><path d="M12 3v17m-7-7 7 7 7-7"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M3 7h18M3 16h13l4-4"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="m5 5 14 14M5 19 19 5"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><path d="m7 4 13 8-13 8Z"/></symbol>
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
