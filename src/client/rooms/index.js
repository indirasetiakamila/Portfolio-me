import { buildGallery } from './gallery.js';
import { buildShop } from './shop.js';
import { buildRotunda } from './rotunda.js';
import { buildLounge } from './lounge.js';
import { buildGarden } from './garden.js';
import { buildRestroom } from './restroom.js';
import { buildCafe } from './cafe.js';
import { buildCinema } from './cinema.js';
import { buildStudio } from './studio.js';

// One builder per layout. To add a layout: write its file, list it here, in config/layouts.js and in the server's list.
export const ROOM_BUILDERS = {
  gallery: buildGallery,
  shop: buildShop,
  rotunda: buildRotunda,
  lounge: buildLounge,
  garden: buildGarden,
  restroom: buildRestroom,
  cafe: buildCafe,
  cinema: buildCinema,
  studio: buildStudio,
};
