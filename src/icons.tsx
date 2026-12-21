/* ============ ICONS (Crisp stroke SVGs + 3 tied brown jute sacks) ============ */
const SACKS_SVG = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <path d="M9 11C6.5 12.5 5 16.5 5.5 22C5.8 25 8 27 11.5 27H14.5C17 27 18.5 25.5 18.5 23C18.5 17 17 12.5 14.5 11H9Z" fill="#8D5B32" stroke="#4D2602" stroke-width="1.35"/>
  <path d="M17.5 12C15.5 13.5 14.5 17 15 22C15.3 25 17.5 27 20.5 27H23.5C26 27 27.5 25.2 27.5 22.5C27.5 17 26 13.5 23.5 12H17.5Z" fill="#A46E42" stroke="#4D2602" stroke-width="1.35"/>
  <path d="M13 15C11 16.5 10 20 10.5 24.5C10.8 27 12.8 28.5 15.8 28.5H18.5C21 28.5 22.5 27 22.5 24.5C22.5 20 21 16.5 18.8 15H13Z" fill="#BF8558" stroke="#4D2602" stroke-width="1.35"/>
  <path d="M9.6 10.8H14M18 11.8H23M13.6 14.8H18.2" stroke="#4D2602" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M10.2 10.8L8.8 7.6M13.2 10.8L14.5 7.6M19 11.8L18 8.8M22 11.8L23 8.8M14.5 14.8L13.6 12M17.3 14.8L18.2 12" stroke="#6B3D16" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

const ICONS: Record<string, string | null> = {
  mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 6 9 7 9-7"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3"/>',
  hiddenEye:
    '<path d="m3 3 18 18M9 5.5a10 10 0 0 1 13 6.5q-1 2.5-3.5 4.5M6 7Q3 9 2 12q4 9 14 6.5M10 10a3 3 0 0 0 4 4"/>',
  store:
    '<path d="M4 11v9h16v-9M2 9l2-6h16l2 6a3.4 3.4 0 0 1-6.7 0 3.3 3.3 0 0 1-6.6 0A3.4 3.4 0 0 1 2 9ZM9 20v-5h6v5"/>',
  logout:
    '<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m6-13 5 5-5 5M8 12h13"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9q0 2 2 2"/>',
  refresh: '<path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6.5h5V21"/>',
  sacks: null,
  receipt:
    '<path d="M5 3h14v18l-2.5-1.8L14 21l-2-1.8L10 21l-2.5-1.8L5 21V3z"/><path d="M9 8h6M9 12h6M9 16h3.5"/>',
  wallet:
    '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="16.5" cy="13" r="1.2"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  bell: '<path d="M6 16v-4.5a6 6 0 1 1 12 0V16l1.8 2H4.2L6 16z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  checkCircle:
    '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.5 4.8-5.2"/>',
  alert:
    '<path d="M12 9v4M12 16.5h.01"/><path d="M10.3 3.9L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  trendUp: '<path d="M3 16.5l5.5-5.5 4 4L20.5 7"/><path d="M15 7h5.5v5.5"/>',
  arrowUp: '<path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/>',
  arrowDown: '<path d="M12 5v14M6.5 13.5L12 19l5.5-5.5"/>',
  arrowIn: '<path d="M17 7L7 17M7 8v9h9"/>',
  arrowOut: '<path d="M7 17L17 7M8 7h9v9"/>',
  truck:
    '<path d="M2 6h11.5v10H2zM13.5 9.5H18l3.5 3.5V16h-8z"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3.5H5l2.3 11.5h10.5l2-7.5H6.2"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 12h.01M17.5 12h.01"/>',
  handshake:
    '<path d="M11 16.5l2.5 2.5a1.2 1.2 0 0 0 1.7-1.7M14.5 14l2.2 2.2a1.2 1.2 0 0 0 1.7-1.7L15 11.1a2.6 2.6 0 0 0-3.7 0l-1 1a1.1 1.1 0 1 1-1.6-1.6l2.5-2.5a4.5 4.5 0 0 1 5.5-.7L21 4.5"/><path d="M21 4.5L21.5 13h-2M3 4.5L2.5 13l6.5 6.5a1.2 1.2 0 0 0 1.7-1.7"/><path d="M3 4.5h6.5"/>',
  users:
    '<circle cx="9" cy="8.5" r="3.2"/><path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14a4.5 4.5 0 0 1 4.7 4.5"/>',
  sprout:
    '<path d="M12 20V11"/><path d="M12 13c-3.5 0-6-2.2-6-5.5 3.5 0 6 2.2 6 5.5z"/><path d="M12 11c3.5 0 6-2.2 6-5.5-3.5 0-6 2.2-6 5.5z"/>',
  scale:
    '<path d="M12 3.5v17M5.5 20.5h13M4.5 7.5h15"/><path d="M5.5 7.5L3 13.5a2.8 2.8 0 0 0 5 0zM18.5 7.5L16 13.5a2.8 2.8 0 0 0 5 0z"/>',
  report:
    '<path d="M6 3h9l4 4v14H6z"/><path d="M14.5 3v4.5H19M9.5 17v-3M12.5 17v-5M15.5 17v-2.2"/>',
  history:
    '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5"/><path d="M3.5 4v4.5H8M12 7.5V12l3 2"/>',
  download:
    '<path d="M12 4v11M8 11l4 4 4-4"/><path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  upload:
    '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  settings:
    '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  chevLeft: '<path d="M15 6l-6 6 6 6"/>',
  trash:
    '<path d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l1 12.5a1 1 0 0 0 1 .9h7a1 1 0 0 0 1-.9L17.5 7"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield:
    '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6L12 3z"/><path d="M9 12l2 2 4-4"/>',
  bank: '<path d="M3 10l9-6 9 6"/><path d="M5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18"/>',
};

Object.assign(ICONS, {
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7.5 3v4m9-4v4M3 10h18M8 14h.2m4 0h.2m4 0h.2M8 17h.2m4 0h.2"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  minus: '<path d="M5 12h14"/>',
  chart: '<path d="M3 3v15a3 3 0 0 0 3 3h15M8 16v-4m5 4V6m5 10V9"/>',
});

// Only artwork defined in this module is inserted as SVG markup.
export function ico(name: string, size = 19) {
  const markup =
    name === "sacks"
      ? SACKS_SVG
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.info}</svg>`;
  return (
    <span
      className="mi"
      aria-hidden="true"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
