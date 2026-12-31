// Sign-in and saving. The server checks every request; nothing here is trusted.

import { state } from '../state.js';
import { DRAFT_KEY, openEditor, renderEditor, saveDraft, updateSaveBar } from './editor.js';
import { $ } from '../lib/dom.js';
import { buildMuseum } from '../museum/build.js';
import { applyPalette } from '../scene/setup.js';
import { enterMuseum, updateDoor } from '../ui/entrance.js';

export let isOwner = false;
/* Save sends the content to the server, which only accepts it from the owner. */
export async function request(method, path, body) {
  let x;
  try {
    x = await fetch(path, {
      method,
      body: body instanceof Blob || body == null ? body : JSON.stringify(body),
    });
  } catch {
    throw {
      message: 'No connection. Try again in a moment.',
    };
  }
  const j = await x.json().catch(() => ({}));
  if (!x.ok) {
    throw {
      status: x.status,
      message: j.error || 'Something went wrong. Try again.',
    };
  }
  return j;
}

export async function saveMuseum() {
  if (state.isBusy) {
    return;
  }
  state.isBusy = true;
  state.saveNote = 'Saving…';
  updateSaveBar();
  try {
    const sent = structuredClone(state.content);
    const { rev } = await request('PUT', '/api/museum', {
      base: state.baseRevision,
      museum: sent,
    });
    sent.rev = state.content.rev = state.baseRevision = rev;
    state.savedContent = sent;
    state.hasChanges = JSON.stringify(state.content) !== JSON.stringify(sent);
    if (state.hasChanges) {
      saveDraft();
    } else {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
    }
    state.saveNote = state.hasChanges ? '' : 'Saved. Visitors now see this version.';
  } catch (x) {
    saveDraft();
    state.saveNote = x.message + ' Your changes are kept on this device.';
    if (x.status === 401) {
      isOwner = false;
      openSignIn();
    }
  }
  state.isBusy = false;
  updateSaveBar();
}

export async function loadAccount() {
  try {
    isOwner = (await request('GET', '/api/me')).owner;
  } catch {}
  if (!isOwner) {
    if (location.pathname === '/kelola') {
      openSignIn();
    }
    return;
  }
  $('toEdit').hidden = false;
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (d?.s?.rooms) {
      if (d.base === state.savedContent.rev) {
        state.content = d.s;
        state.hasChanges = true;
        applyPalette();
        if (state.scene) {
          buildMuseum();
        }
        updateDoor();
      } else {
        state.olderDraft = d;
      }
    }
  } catch {}
  if (location.pathname === '/kelola') {
    if (!state.entered) {
      enterMuseum(true);
    }
    openEditor({
      v: 'home',
    });
  } else if (!$('edit').hidden) {
    renderEditor();
  }
}
/* sign-in with an emailed code, at /kelola */
export function openSignIn() {
  const d = $('login');
  d.hidden = false;
  $('door').inert = true;
  let mail = '';
  const say = (t) => ($('loginNote').textContent = t);
  $('loginCode').hidden = true;
  $('loginMail').hidden = false;
  $('email').focus();
  $('loginMail').onsubmit = async (e) => {
    e.preventDefault();
    mail = $('email').value;
    say('Sending…');
    try {
      await request('POST', '/api/auth/code', {
        email: mail,
      });
      say('If this is the owner’s email, a 6-digit code is on its way. It works for 10 minutes.');
      $('loginMail').hidden = true;
      $('loginCode').hidden = false;
      $('code').value = '';
      $('code').focus();
    } catch (x) {
      say(x.message);
    }
  };
  $('loginCode').onsubmit = async (e) => {
    e.preventDefault();
    say('Checking…');
    try {
      await request('POST', '/api/auth/verify', {
        email: mail,
        code: $('code').value,
      });
      d.hidden = true;
      $('door').inert = state.entered;
      loadAccount();
    } catch (x) {
      say(x.message);
    }
  };
  $('again').onclick = () => {
    $('loginCode').hidden = true;
    $('loginMail').hidden = false;
    say('');
  };
  $('loginX').onclick = () => {
    d.hidden = true;
    $('door').inert = state.entered;
  };
}
