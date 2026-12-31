// The opening and navigation keep their own symbol sheet. Below the fold,
// controls and category badges share a 24-unit drawing grid.
const paths = {
  bell:'M4 17h16c-2-3-2-5-2-8a6 6 0 0 0-12 0c0 3 0 5-2 8Zm6 3q2 2 4 0',
  mail:'M3 5h18v14H3zM3 6l9 7 9-7',
  wallet:'M4 7h6l2 2h8v10H4zM6 4h6l2 2h4',
  phone:'m7 3 3 5-2 3q1 3 5 5l3-2 5 3-1 3q-1 2-5 1A19 19 0 0 1 3 9Q1 4 4 3Z',
  chevron:'m6 9 6 6 6-6',
  swap:'M8 20V4L4 8m12-4v16l4-4',

  next:'m9 6 6 6-6 6',
  flow:'M4 4h6v6H4zM14 14h6v6h-6zM7 10v7h7m0-10h6m-3-3v6',
  stack:'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  grid:'M4 3h5v7H3V4a1 1 0 0 1 1-1Zm11 0h6v7h-6zM3 15h6v6H3zm12 0h6v5a1 1 0 0 1-1 1h-5z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',

  bars:'M4 20V10m5 10V4m6 16v-7m5 7V7',
  pulse:'M2 12h5l3-8 4 16 3-8h5',
  joint:'M8 6a2.5 2.5 0 1 0-4 2.6A2.5 2.5 0 0 0 7 13l4-4Zm8 12a2.5 2.5 0 1 0 4-2.6 2.5 2.5 0 0 0-3-4.4l-4 4ZM13 4l-1 2m8 2-2 1M5 18l2-1m4 3 1-2',
  building:'M2 21h20M4 21V8l9-5v18m0-12 7 3v9M8 10v1m0 4v1m9-1v1',
  factory:'M3 21V9l6-4v6l6-4v5h2l1-9h2l1 18H3Zm4-5h1m4 0h1m4 0h1',
  reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  pin:'M19 10q0 4-7 12-7-8-7-12a7 7 0 0 1 14 0Zm-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  house:'M3 11 12 3l9 8m-16-1v9q0 2 2 2h10q2 0 2-2v-9M10 21v-7h4v7',
  clinic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  solar:'M9 7a3 3 0 0 1 6 0M12 1v1M6 3l1 1m11-1-1 1M5 10h14l2 8H3ZM9 10l-1 8m7-8 1 8M4 14h16M12 18v3m-3 0h6',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21a7.5 6 0 0 1 15 0',
  team:'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20a6.5 5.5 0 0 1 13 0m0-15a3.5 3.5 0 0 1 0 7m2 3c3 0 5 2.5 5 5',
  paper:'M6 3h8l5 5v11q0 2-2 2H6q-1 0-1-2V5q0-2 1-2ZM14 3v6h5m-10 4h6m-6 4h4',
  chat:'M8 10h8m-8 4h5m-9 7 1-4q-2-2-2-5V9q0-5 5-5h8q5 0 5 5v4q0 5-5 5h-6Z',
  calendar:'M7 3v4m10-4v4M4 10h16M7 5h10q3 0 3 3v10q0 3-3 3H7q-3 0-3-3V8q0-3 3-3Zm2 10 2 2 4-4',
  listen:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
  map:'M4 4h6v6H4zM14 14h6v6h-6zM7 10v5q0 2 2 2h5m0-10h4m-2-2 2 2-2 2',
  build:'m3 7 9-4 9 4-9 4ZM3 12l9 4 9-4M3 17l9 4 9-4',
  adjust:'M4 7h4m6 0h6M4 17h9m6 0h1M14 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm5 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  repeat:'M4 10V9q0-3 3-3h13l-3-3m3 3-3 3m3 5v1q0 3-3 3H4l3 3m-3-3 3-3',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
  play:'M7 4 20 12 7 20Z',
  menu:'M4 7h16M4 12h16M4 17h10',
  up:'M5.5 18.5 18.5 5.5M6 5.5h12.5V18',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  down:'M12 4v16m-7-7 7 7 7-7',
  check:'m4 12 5 5L20 6',
  close:'m6 6 12 12M18 6 6 18',
  branch:'M5 20v-3c0-5 9-3 9-9V4m-3 3 3-3 3 3M5 5v3q0 3 3 4m5 2q5 0 5 6m-3-3 3 3 3-3'
}

export function Icon({name}) {
  return <svg aria-hidden="true" className="ico" data-icon={name} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}
