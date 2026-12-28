// Bespoke TeenSchools Monochrome Duotone Vector Icon System
// Unified single-tone currentColor strokes + soft interior depth (.14 opacity) so icons
// harmonize calmly in both Light & Dark modes without competing with 3D scenes or photos.
// Reserved metallic gold accent strictly for TeenCoin & Rank 1 trophy.
const fullColor = new Set(['coin', 'trophy'])

const emblems = {
  // === Reserved Gold Accent (strict 60-30-10 economy/rank highlights) ===
  trophy:
    '<defs><linearGradient id="tsTR" x1="5" y1="2" x2="19" y2="21" gradientUnits="userSpaceOnUse"><stop stop-color="#fde047"/><stop offset=".55" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs>' +
    '<path d="M6.6 5H4.2a2 2 0 0 0 0 4.1h2.7M17.4 5h2.4a2 2 0 0 1 0 4.1h-2.7" fill="none" stroke="#f59e0b" stroke-width="1.9" stroke-linecap="round"/>' +
    '<path d="M6.6 3h10.8v5.8a5.4 5.4 0 0 1-10.8 0V3Z" fill="url(#tsTR)"/>' +
    '<path d="M12 14v3.4" stroke="#b45309" stroke-width="2"/>' +
    '<path d="M7.4 20.6h9.2l-1-3.3H8.4l-1 3.3Z" fill="#d97706"/>' +
    '<path d="m12 5.6.85 1.75 1.9.28-1.38 1.35.33 1.92L12 10l-1.7.9.33-1.92-1.38-1.35 1.9-.28L12 5.6Z" fill="#fff"/>',

  coin:
    '<defs><linearGradient id="tsCN" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse"><stop stop-color="#fef08a"/><stop offset=".55" stop-color="#fbbf24"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs>' +
    '<circle cx="12" cy="12" r="9.8" fill="url(#tsCN)"/>' +
    '<circle cx="12" cy="12" r="7.1" fill="#f59e0b" stroke="#fff3c4" stroke-width="1.2"/>' +
    '<path d="M8.6 8.9h6.8v2h-2.3v5.3h-2.2v-5.3H8.6v-2Z" fill="#fffbeb"/>',

  // === Unified Monochrome Duotone Emblems (currentColor + soft .14 fill plane) ===
  bell:
    '<path d="M12 3a6 6 0 0 0-6 6v3.7c0 1.3-.5 2.6-1.4 3.5l-.4.4a.9.9 0 0 0 .6 1.5h14.4a.9.9 0 0 0 .6-1.5l-.4-.4a5 5 0 0 1-1.4-3.5V9a6 6 0 0 0-6-6Z" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M9.6 18.8a2.5 2.5 0 0 0 4.8 0M12 3v-.5"/>',

  examBolt:
    '<circle cx="12" cy="12" r="9.4" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M13 6.2 8.2 12.6h3.7l-.8 5.2 4.9-6.6h-3.7l.7-5Z" fill="currentColor" fill-opacity=".22"/>',

  aiPrism:
    '<path d="M12 2.4c.9 4.9 4.7 8.7 9.6 9.6-4.9.9-8.7 4.7-9.6 9.6-.9-4.9-4.7-8.7-9.6-9.6 4.9-.9 8.7-4.7 9.6-9.6Z" fill="currentColor" fill-opacity=".14"/>' +
    '<circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/>' +
    '<path d="M18.6 4.2v2.4m-1.2-1.2h2.4" stroke-width="1.6"/>',

  examShield:
    '<path d="M12 2.6 4.4 5.9v5.9c0 4.7 3.2 8.6 7.6 9.7 4.4-1.1 7.6-5 7.6-9.7V5.9L12 2.6Z" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="m8.8 12.2 2.3 2.3 4.4-4.7"/>',

  labPotion:
    '<path d="M9.2 3h5.6m-4.8 0v5.5L4.9 18.2A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.8-2.8L14 8.5V3" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M6.8 14.8h10.4M9.6 17.6h.01M13.8 16.8h.01"/>',

  edufitCompass:
    '<circle cx="12" cy="12" r="9.4" fill="currentColor" fill-opacity=".14"/>' +
    '<polygon points="16.5 7.5 13.7 13.7 7.5 16.5 10.3 10.3" fill="currentColor" fill-opacity=".2"/>' +
    '<circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',

  compass:
    '<circle cx="12" cy="12" r="9.4" fill="currentColor" fill-opacity=".14"/>' +
    '<polygon points="16.2 7.8 13.5 13.5 7.8 16.2 10.5 10.5" fill="currentColor" fill-opacity=".18"/>' +
    '<circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',

  route:
    '<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="5" fill="currentColor" fill-opacity=".12"/>' +
    '<path d="M7.2 16.4h5.6a2.2 2.2 0 0 0 0-4.4h-1.6a2.2 2.2 0 0 1 0-4.4h5.2"/>' +
    '<circle cx="7" cy="16.4" r="1.5" fill="currentColor" stroke="none"/>' +
    '<circle cx="16.8" cy="7.6" r="1.7" fill="currentColor" stroke="none"/>',

  gamepad:
    '<path d="M6.8 7h10.4a4.2 4.2 0 0 1 4.1 3.4l.9 4.8a2.5 2.5 0 0 1-4.3 2.2l-2.1-2.2H8.2l-2.1 2.2a2.5 2.5 0 0 1-4.3-2.2l.9-4.8A4.2 4.2 0 0 1 6.8 7Z" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M7.8 10.4v3.4M6.1 12.1h3.4"/>' +
    '<circle cx="16" cy="11.2" r=".95" fill="currentColor" stroke="none"/>' +
    '<circle cx="17.8" cy="12.9" r=".95" fill="currentColor" stroke="none"/>',

  cap:
    '<path d="M2.4 9.2 12 4.4l9.6 4.8L12 14 2.4 9.2Z" fill="currentColor" fill-opacity=".16"/>' +
    '<path d="M6.2 11.4v4.4c0 1.4 2.6 2.9 5.8 2.9s5.8-1.5 5.8-2.9v-4.4M21 9.6v5.8"/>',

  book:
    '<path d="M3 5.2c2.8-.8 6.2-.3 9 1.9v12.4c-2.8-1.9-6.2-2.3-9-1.5V5.2Z" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M21 5.2c-2.8-.8-6.2-.3-9 1.9v12.4c2.8-1.9 6.2-2.3 9-1.5V5.2Z" fill="currentColor" fill-opacity=".06"/>',

  phone:
    '<path d="M15.8 19.2c-5.4 0-11-5.6-11-11 0-1.2.8-2.2 2-2.5l1.6-.4c.8-.2 1.6.2 1.9.9l.8 1.8c.3.7.1 1.5-.4 2l-1 1c1 1.8 2.5 3.3 4.3 4.3l1-1c.5-.5 1.3-.7 2-.4l1.8.8c.7.3 1.1 1.1.9 1.9l-.4 1.6c-.3 1.2-1.3 2-2.5 2Z" fill="currentColor" fill-opacity=".14"/>',

  mail:
    '<rect x="3" y="5.5" width="18" height="13" rx="2.6" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="m3.8 7 7.1 5.1a1.9 1.9 0 0 0 2.2 0L20.2 7"/>',

  physicsLife:
    '<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="5" fill="currentColor" fill-opacity=".1"/>' +
    '<ellipse cx="12" cy="12" rx="7.2" ry="3" transform="rotate(36 12 12)"/>' +
    '<ellipse cx="12" cy="12" rx="7.2" ry="3" transform="rotate(-36 12 12)"/>' +
    '<circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',

  physics:
    '<ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(35 12 12)" fill="currentColor" fill-opacity=".1"/>' +
    '<ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-35 12 12)" fill="currentColor" fill-opacity=".1"/>' +
    '<circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/>',

  maths:
    '<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="4.8" fill="currentColor" fill-opacity=".12"/>' +
    '<path d="M5.4 12.6h1.8l2.4 5.2 2.8-10.6h6.4M14.8 11.8l4 4m0-4-4 4"/>',

  flask:
    '<path d="M7.6 14.4h8.8l2.4 4.8a1.4 1.4 0 0 1-1.2 2H6.4a1.4 1.4 0 0 1-1.2-2l2.4-4.8Z" fill="currentColor" fill-opacity=".18" stroke="none"/>' +
    '<path d="M9 3h6m-4.9 0v5.7L4.9 19.1A1.45 1.45 0 0 0 6.2 21.2h11.6a1.45 1.45 0 0 0 1.3-2.1L13.9 8.7V3"/>' +
    '<circle cx="10.4" cy="17.8" r=".9" fill="currentColor" stroke="none"/>',

  code:
    '<rect x="2.6" y="3.8" width="18.8" height="16.4" rx="4" fill="currentColor" fill-opacity=".12"/>' +
    '<path d="m9.2 9.4-2.8 2.6 2.8 2.6m5.6-5.2 2.8 2.6-2.8 2.6m-1.6-6.2-2.4 7.2"/>',

  blocks:
    '<rect x="3.2" y="3.2" width="7.4" height="7.4" rx="2" fill="currentColor" fill-opacity=".2"/>' +
    '<rect x="13.4" y="3.2" width="7.4" height="7.4" rx="2" fill="currentColor" fill-opacity=".08"/>' +
    '<rect x="13.4" y="13.4" width="7.4" height="7.4" rx="2" fill="currentColor" fill-opacity=".2"/>' +
    '<rect x="3.2" y="13.4" width="7.4" height="7.4" rx="2" fill="currentColor" fill-opacity=".08"/>',

  wave:
    '<rect x="2.6" y="4" width="18.8" height="16" rx="4.2" fill="currentColor" fill-opacity=".12"/>' +
    '<path d="M4.2 12h2.6l2-5.4 3.4 10.8 2.8-7.4 1.8 2h3"/>',

  bolt:
    '<path d="M13.5 2.6 5.2 13h5.8l-1.3 8.4 9.1-10.4h-5.8l.5-8.4Z" fill="currentColor" fill-opacity=".16"/>',

  target:
    '<circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity=".1"/>' +
    '<circle cx="12" cy="12" r="5.4"/>' +
    '<circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/>',

  test:
    '<rect x="4.4" y="3" width="15.2" height="18" rx="3" fill="currentColor" fill-opacity=".12"/>' +
    '<path d="M8.4 8.8h7.2M8.4 12.8h4.2m-4.2 3.6h2.8m2.8-.6 1.4 1.4 2.8-3"/>',

  exam:
    '<rect x="4.8" y="4.2" width="14.4" height="16.6" rx="2.8" fill="currentColor" fill-opacity=".12"/>' +
    '<rect x="8.4" y="2.4" width="7.2" height="3.6" rx="1.2" fill="currentColor" fill-opacity=".2"/>' +
    '<path d="m8.8 13.6 2.2 2.2 4.3-4.3"/>',

  tree:
    '<rect x="9" y="3.2" width="6" height="4.8" rx="1.5" fill="currentColor" fill-opacity=".18"/>' +
    '<rect x="3" y="16" width="6" height="4.8" rx="1.5" fill="currentColor" fill-opacity=".12"/>' +
    '<rect x="15" y="16" width="6" height="4.8" rx="1.5" fill="currentColor" fill-opacity=".12"/>' +
    '<path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>',

  chart:
    '<rect x="5.8" y="12.2" width="3.4" height="7" rx="1" fill="currentColor" fill-opacity=".18"/>' +
    '<rect x="10.8" y="7.8" width="3.4" height="11.4" rx="1" fill="currentColor" fill-opacity=".12"/>' +
    '<rect x="15.8" y="4.4" width="3.4" height="14.8" rx="1" fill="currentColor" fill-opacity=".22"/>' +
    '<path d="M3.2 3.6v16a1.2 1.2 0 0 0 1.2 1.2h16.4"/>',

  people:
    '<circle cx="9.2" cy="7.8" r="3.4" fill="currentColor" fill-opacity=".16"/>' +
    '<path d="M3.4 19.6a5.8 5.8 0 0 1 11.6 0" fill="currentColor" fill-opacity=".1"/>' +
    '<circle cx="16.4" cy="8.4" r="2.5"/>' +
    '<path d="M20.6 19.6a4.6 4.6 0 0 0-3.6-4.4"/>',

  orbit:
    '<circle cx="12" cy="12" r="3.1" fill="currentColor" fill-opacity=".22"/>' +
    '<path d="M3 16.5C3.5 13 8.5 8.5 14 6.5s8-1 7 2.5S15.5 16 10 18s-7.5 2-7-1.5Z"/>' +
    '<circle cx="18.6" cy="5.6" r="1.4" fill="currentColor" stroke="none"/>',

  files:
    '<path d="M20.2 19.2a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2V5.8a2 2 0 0 1 2-2h3.4l1.9 2.4h7.1a2 2 0 0 1 2 2v11Z" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M4 9.8h16"/>',

  keys:
    '<rect x="2.6" y="4.8" width="18.8" height="14.4" rx="3" fill="currentColor" fill-opacity=".14"/>' +
    '<path d="M6.6 9h.01M10.2 9h.01M13.8 9h.01M17.4 9h.01M8.2 12.2h.01M12 12.2h.01M15.8 12.2h.01M7.8 15.6h8.4"/>',

  // Micro utility & navigation icons (clean adaptive currentColor strokes)
  user: '<circle cx="12" cy="7.8" r="3.8" fill="currentColor" fill-opacity=".12"/><path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0"/>',
  smartphone: '<rect x="5.6" y="2.4" width="12.8" height="19.2" rx="3" fill="currentColor" fill-opacity=".1"/><path d="M10.6 17.8h2.8"/>',
  pencil: '<path d="M20.6 6.8a1.2 1.2 0 0 0-3.4-3.4L4.2 16.4l-.8 4.2 4.2-.8L20.6 6.8Z" fill="currentColor" fill-opacity=".12"/><path d="m14.8 5.6 3.6 3.6"/>',
  signIn: '<path d="M14.4 3.4h3.8a2.2 2.2 0 0 1 2.2 2.2v12.8a2.2 2.2 0 0 1-2.2 2.2h-3.8"/><path d="m10 16.6 4.6-4.6L10 7.4M14.6 12H3.6"/>',
  search: '<circle cx="11" cy="11" r="7.4" fill="currentColor" fill-opacity=".08"/><path d="m20.6 20.6-4.2-4.2"/>',
  settings: '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3"/><circle cx="4" cy="12" r="2.2" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="10" r="2.2" fill="currentColor" fill-opacity=".18"/><circle cx="20" cy="14" r="2.2" fill="currentColor" fill-opacity=".18"/>',
  pause: '<rect x="6" y="4.2" width="4.4" height="15.6" rx="1.4" fill="currentColor" stroke="none"/><rect x="13.6" y="4.2" width="4.4" height="15.6" rx="1.4" fill="currentColor" stroke="none"/>',
  play: '<path d="M7.2 4.6a1.1 1.1 0 0 1 1.65-.95l11.2 6.8a1.1 1.1 0 0 1 0 1.9l-11.2 6.8a1.1 1.1 0 0 1-1.65-.95V4.6Z"/>',
  mouse: '<rect x="5.4" y="2.4" width="13.2" height="19.2" rx="6.6" fill="currentColor" fill-opacity=".1"/><path d="M12 6.4v4"/>',
  down: '<path d="m6.5 9.2 5.5 5.6 5.5-5.6" stroke-width="2"/>',
  diagonal: '<path d="M7.5 7.5h9v9M7.5 16.5l9-9" stroke-width="2"/>',
  up: '<path d="m5.5 11.8 6.5-6.5 6.5 6.5M12 18.8V5.6" stroke-width="2"/>',
  arrow: '<path d="M5 12h14m-6.4-6.4L19 12l-6.4 6.4" stroke-width="2"/>',
  back: '<path d="M19 12H5m6.4 6.4L5 12l6.4-6.4" stroke-width="2"/>',
  menu: '<path d="M4.5 6.5h15M4.5 12h15M4.5 17.5h15" stroke-width="2"/>',
  close: '<path d="M17.8 6.2 6.2 17.8m0-11.6 11.6 11.6" stroke-width="2"/>',
  expand: '<path d="M15 3.4h5.6V9m0-5.6-6.6 6.6M3.4 20.6l6.6-6.6M9 20.6H3.4V15" stroke-width="2"/>',
  plus: '<path d="M5 12h14M12 5v14" stroke-width="2"/>',

  // Official solid brand marks (clean monochrome currentColor)
  facebook:
    '<path d="M15.4 13.4l.45-2.9h-2.75V8.6c0-.8.38-1.57 1.65-1.57H16V4.56s-1.15-.2-2.26-.2c-2.3 0-3.82 1.4-3.82 3.93v2.21H7.35v2.9h2.57v8.2h3.18v-8.2h2.3Z"/>',
  discord:
    '<path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.11 13.11 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/>',
  github:
    '<path d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-1.86c-3.06.66-3.71-1.47-3.71-1.47-.5-1.27-1.22-1.61-1.22-1.61-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.19 3.2.91.1-.71.38-1.19.7-1.47-2.44-.28-5.01-1.22-5.01-5.43 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.75 1.13 2.95 0 4.22-2.57 5.15-5.02 5.42.39.34.74 1.01.74 2.03v3.01c0 .29.2.63.76.53A11 11 0 0 0 12 1Z"/>'
}

let iconUid = 0
export function icon(name) {
  const isColor = fullColor.has(name)
  const solid = name === 'play' || name === 'discord' || name === 'github' || name === 'facebook' || name === 'pause'
  let body = emblems[name] || ''
  if (!body) {
    console.warn('[ts-icon] missing:', name)
  }
  if (isColor) {
    if (body.includes('linearGradient') || body.includes('radialGradient')) {
      const uid = ++iconUid
      body = body
        .replace(/id="(ts[A-Za-z0-9]+)"/g, (_, id) => `id="${id}_${uid}"`)
        .replace(/url\(#(ts[A-Za-z0-9]+)\)/g, (_, id) => `url(#${id}_${uid})`)
    }
    return `<svg viewBox="0 0 24 24" aria-hidden="true" shape-rendering="geometricPrecision" fill="none">${body}</svg>`
  }
  return `<svg viewBox="0 0 24 24" aria-hidden="true" shape-rendering="geometricPrecision" fill="${solid ? 'currentColor' : 'none'}" fill-rule="evenodd" stroke="${solid ? 'none' : 'currentColor'}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
}
