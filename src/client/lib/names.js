// What the place calls itself and its visitor.

import { state } from '../state.js';

const PLACEHOLDER = 'Your name'; // what the owner field said before anybody filled it in
export const hasOwnerName = () => !!state.content.owner?.trim() && state.content.owner !== PLACEHOLDER;
export const museumName = () => (hasOwnerName() ? state.content.owner : 'The Space');
/** For sentences, such as “Rani at Indira’s space”. A name that already names a place stays as it is. */
export function placeName() {
  if (!hasOwnerName()) {
    return 'the space';
  }
  const name = state.content.owner.trim();
  return /space|studio|gallery|house|['’]s\b/i.test(name) ? name : `${name}’s space`;
}
