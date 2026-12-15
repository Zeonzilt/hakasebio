// MP3 player singleton. Put your file at  public/hakase.mp3
// The <audio> element lives outside React, so the music keeps playing from the
// login screen into the main page and across tab changes.

export const MUSIC_SRC = `${import.meta.env.BASE_URL}hakase.mp3`;

export interface MusicState { playing: boolean; muted: boolean; blocked: boolean; error: boolean }

let state: MusicState = { playing: false, muted: false, blocked: false, error: false };
const listeners = new Set<() => void>();
let audio: HTMLAudioElement | null = null;

function set(patch: Partial<MusicState>) {
  state = { ...state, ...patch };
  listeners.forEach(l => l());
}

export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getState = () => state;

export function getAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(MUSIC_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.addEventListener('play', () => set({ playing: true, blocked: false }));
    audio.addEventListener('pause', () => set({ playing: false }));
    audio.addEventListener('volumechange', () => set({ muted: audio!.muted }));
    audio.addEventListener('error', () => set({ error: true, playing: false }));
    audio.addEventListener('loadeddata', () => set({ error: false }));
  }
  return audio;
}

/** Call from a click/tap handler (PRESS START). Browsers only allow sound after a gesture. */
export function playMusic() {
  getAudio()
    .play()
    .catch((err: unknown) => {
      if ((err as DOMException)?.name === 'NotAllowedError') set({ blocked: true });
    });
}

/** Try on page load. Works only if the browser already trusts the site; fails silently otherwise. */
export function tryAutoplay() {
  getAudio().play().catch(() => {});
}

export function pauseMusic() { getAudio().pause(); }

export function stopMusic() {
  const a = getAudio();
  a.pause();
  a.currentTime = 0;
}

export function toggleMute() {
  const a = getAudio();
  a.muted = !a.muted;
}
