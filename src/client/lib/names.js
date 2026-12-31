// What the museum calls itself and its visitor.

import { state } from '../state.js';

const PLACEHOLDER = 'Your name'; // what the owner field said before anybody filled it in
export const hasOwnerName = () => !!state.content.owner?.trim() && state.content.owner !== PLACEHOLDER;
export const museumName = () => (hasOwnerName() ? state.content.owner : 'The Museum');
