// Names, notes and plan icons of the room layouts, and how full their walls are.

export const LAYOUTS = {
  gallery: {
    name: 'Gallery hall',
    perWall: 4,
    note: 'Long vaulted hall',
    svg: '<rect x="9" y="3" width="26" height="38"/><path class="f" d="M9 10h3v7H9zM32 10h3v7h-3zM9 26h3v7H9zM32 26h3v7h-3zM20 16h4v12h-4z"/>',
  },
  rotunda: {
    name: 'Rotunda',
    perWall: 3,
    note: 'Round room, dome',
    svg: '<circle cx="22" cy="22" r="18"/><circle class="f" cx="22" cy="22" r="4"/><path class="f" d="M4 19h3v7H4zM37 19h3v7h-3zM9 8l5-3 2 3-5 3zM30 5l5 3-2 3-5-3z"/>',
  },
  lounge: {
    name: 'Reading lounge',
    perWall: 3,
    note: 'Sofas and bookshelves',
    svg: '<rect x="7" y="5" width="30" height="34"/><path class="f" d="M14 15h4v14h-4zM26 15h4v6h-4zM26 23h4v6h-4zM7 5h3v8H7zM34 5h3v8h-3z"/>',
  },
  garden: {
    name: 'Garden courtyard',
    perWall: 3,
    note: 'Open sky and trees',
    svg: '<rect x="5" y="4" width="34" height="36"/><circle cx="22" cy="22" r="7"/><circle class="f" cx="22" cy="22" r="3"/><path class="f" d="M5 9h3v7H5zM36 9h3v7h-3zM5 28h3v7H5zM36 28h3v7h-3z"/>',
  },
  cafe: {
    name: 'Café',
    perWall: 0,
    note: 'Bar, drinks to order',
    svg: '<rect x="7" y="5" width="30" height="34"/><path class="f" d="M28 11h5v22h-5z"/><circle cx="15" cy="15" r="4"/><circle cx="15" cy="29" r="4"/>',
  },
  cinema: {
    name: 'Cinema',
    perWall: 0,
    note: 'Films you recommend',
    svg: '<rect x="6" y="5" width="32" height="34"/><path class="f" d="M8 11h3v22H8zM20 12h4v4h-4zM20 20h4v4h-4zM20 28h4v4h-4zM28 12h4v4h-4zM28 20h4v4h-4zM28 28h4v4h-4z"/>',
  },
  studio: {
    name: 'Photo studio',
    perWall: 0,
    note: 'Booth with frames',
    svg: '<rect x="7" y="5" width="30" height="34"/><path class="f" d="M9 14h10v16H9zM34 12h3v20h-3z"/><circle cx="26" cy="22" r="3"/>',
  },
  restroom: {
    name: 'Restroom',
    perWall: 0,
    note: 'Yes, it all works',
    svg: '<rect x="7" y="5" width="30" height="34"/><path d="M7 14h11M7 23h11M7 32h11"/><path class="f" d="M9 16h6v5H9zM9 25h6v5H9zM31 12h4v20h-4z"/>',
  },
  shop: {
    name: 'Shop',
    note: 'Lit niches, big stand',
    svg: '<rect x="7" y="5" width="30" height="34"/><circle class="f" cx="22" cy="9" r="4"/><circle cx="22" cy="25" r="6"/><path class="f" d="M7 14h5v6H7zM32 14h5v6h-5zM7 28h5v6H7zM32 28h5v6h-5z"/>',
  },
};
/** How many frames hang on each side wall at least. The shop has its own niches instead. */
export const framesPerWall = (r) => r.perWall ?? LAYOUTS[r.layout]?.perWall ?? 0;

export function layoutIcon(k) {
  return `<svg class="plan" viewBox="0 0 44 44" aria-hidden="true">${LAYOUTS[k].svg}</svg>`;
}
