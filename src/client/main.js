// Starts the museum: connects the controls, builds the rooms and begins drawing.

import './style.css';
import { setupBookshelf } from './features/bookshelf.js';
import { companions, setupCompany } from './features/company.js';
import { setupGuard } from './features/guard.js';
import { setupReader } from './features/reader.js';
import { setupLightbox } from './features/lightbox.js';
import { setupActions } from './ui/actions.js';
import { setupPanels } from './ui/panels.js';
import { setupEditor } from './editor/editor.js';
import { setupWriter } from './editor/writer.js';
import { setupEntrance } from './ui/entrance.js';
import { setupInput } from './museum/input.js';
import { state } from './state.js';
import { loadAccount } from './editor/account.js';
import { renderShelves, selectBook, selectedBook } from './features/bookshelf.js';
import { held } from './features/handheld.js';
import { useSpot } from './features/spots.js';
import { $ } from './lib/dom.js';
import { buildMuseum } from './museum/build.js';
import { arrangeRooms } from './museum/floorplan.js';
import { renderLoop, resize } from './museum/loop.js';
import { goToRoom, keepInside, sitDown, visitStop } from './museum/movement.js';
import { look, pos } from './scene/constants.js';
import { applyPalette, initScene } from './scene/setup.js';
import { updateDoor } from './ui/entrance.js';

// Connect the buttons, keys and panels before the museum opens.
setupBookshelf();
setupReader();
setupLightbox();
setupActions();
setupPanels();
setupEditor();
setupWriter();
setupEntrance();
setupInput();
setupCompany();
setupGuard();

async function startMuseum() {
  // Signs in the rooms are drawn with these fonts, so give them a moment to arrive.
  const fonts = ['40px Marcellus', '40px Figtree'].map((font) => document.fonts.load(font));
  await Promise.race([Promise.allSettled(fonts), new Promise((done) => setTimeout(done, 2500))]);

  updateDoor();
  applyPalette();
  try {
    initScene();
    applyPalette();
    buildMuseum();
    resize();
    addEventListener('resize', () => {
      resize();
      if (!$('shelf').hidden) {
        renderShelves();
        selectBook(selectedBook);
      }
    });
    requestAnimationFrame(renderLoop);
  } catch (error) {
    console.error(error);
    state.scene = null;
    $('sample').hidden = false;
    $('sample').textContent = 'This device cannot show the 3D rooms, so you will get the list view.';
  }
  loadAccount();
}
startMuseum();

// For the browser console and automated checks.
window.museum = {
  visit: visitStop,
  goRoom: goToRoom,
  sitDown,
  pos,
  look,
  confine: keepInside,
  layoutOf: arrangeRooms,
  get at() {
    return state.currentRoom;
  },
  get S() {
    return state.content;
  },
  get RM() {
    return state.builtRooms;
  },
  get stops() {
    return state.stops;
  },
  get busy() {
    return !!state.path || $('veil').classList.contains('on');
  },
  get sit() {
    return state.sitting;
  },
  get hold() {
    return held;
  },
  get people() {
    return companions();
  },
  useSpot,
  get info() {
    return state.renderer.info.render;
  },
};
