const glyphs = {
  chat:'M12 3C6 3 2 6.6 2 11.5c0 2.6 1.2 4.7 3.4 6.3L4 22l5.7-2.3 2.3.2c6 0 10-3.5 10-8.4S18 3 12 3Z',
  map:'M3 2h7v7H3zM14 15h7v7h-7zM3 15h7v7H3zM5 8h3v3h11v5h-3v-2H8v2H5z',
  team:'M9 12a4.7 4.7 0 1 0 0-9.4A4.7 4.7 0 1 0 9 12ZM1 21v-1a8 6.5 0 0 1 16 0v1Zm14-17a4 4 0 1 1 0 7c1.4-2 1.4-5 0-7Zm.8 9Q23 13 23 20h-4q0-4-3.2-7Z',
  plus:'M10.4 4h3.2v6.4H20v3.2h-6.4V20h-3.2v-6.4H4v-3.2h6.4Z',
  arrow:'M11 4l2-2 10 10-10 10-2-2 6.3-6.4H2v-3.2h15.3Z',
  up:'M5 4h15v15h-3V9.2L5.2 21 3 18.8 14.8 7H5Z',
  down:'M2 9l2.6-2.6 7.4 7.4 7.4-7.4L22 9 12 19Z',
  check:'M2 12l2.8-2.8 5 5L19.5 4.5l2.8 2.8L9.8 20Z',
  play:'M6 2l16 10L6 22Z',
  build:'M12 2l10 5-10 5L2 7zm-8 9 8 4 8-4 2 2-10 5L2 13zm0 6 8 4 8-4 2 1-10 5-10-5z',
  adjust:'M2 5h9V2h4v3h7v3h-7v3h-4V8H2ZM2 16h4v-3h4v3h12v3H10v3H6v-3H2Z',
  menu:'M3 6h18v3H3zm0 9h18v3H3Z',
  close:'M4 6l2-2 6 6 6-6 2 2-6 6 6 6-2 2-6-6-6 6-2-2 6-6Z'
}

export function BrandGlyph({name, className=''}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"
    className={'ico brand-glyph glyph-'+name+' '+className}>
    <path fill="#fff" stroke="none" d={glyphs[name==='listen'?'chat':name]}/>
  </svg>
}
