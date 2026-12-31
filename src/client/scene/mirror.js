// Real mirrors. They show the room, you and everybody else in it.
// Drawing a mirror means drawing the room twice, so only the ones in your own room are switched on.

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { state } from '../state.js';

/** You are drawn on this layer only, so that the mirror sees you and your own eyes do not. */
export const SELF_LAYER = 1;

const TINT = 0xd9dbd8;

/** Puts a mirror in front of a surface with the same shape. */
export function addMirror(room, geometry, x, y, z, rotationY = 0) {
  const sharp = matchMedia('(pointer:coarse)').matches ? 512 : 1024;
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const scale = sharp / Math.max(size.x, size.y);
  const mirror = new Reflector(geometry, {
    color: TINT,
    textureWidth: Math.round(size.x * scale),
    textureHeight: Math.round(size.y * scale),
    clipBias: 0.002,
    multisample: 4,
  });
  mirror.camera.layers.enable(SELF_LAYER);
  mirror.position.set(x, y, z);
  mirror.rotation.y = rotationY;
  mirror.visible = false;
  state.parentGroup.add(mirror);
  room.mirrors.push(mirror);
  return mirror;
}

export function switchMirrors(currentRoom) {
  for (const room of state.builtRooms) {
    for (const mirror of room.mirrors) {
      mirror.visible = room === currentRoom;
    }
  }
}
