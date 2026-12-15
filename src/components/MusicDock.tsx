import { useEffect, useState, useSyncExternalStore } from 'react';
import { Play, Pause, Square, Volume2, VolumeX } from 'lucide-react';
import { getState, subscribe, getAudio, tryAutoplay, playMusic, pauseMusic, stopMusic, toggleMute } from '../utils/Music';

const fmt = (t: number) => {
  if (!isFinite(t) || t < 0) t = 0;
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
};

// Always mounted (also during login) so the music never restarts between screens.
export default function MusicDock() {
  const s = useSyncExternalStore(subscribe, getState);
  const [time, setTime] = useState({ cur: 0, dur: 0 });

  useEffect(() => {
    const a = getAudio();
    const update = () => setTime({ cur: a.currentTime, dur: isFinite(a.duration) ? a.duration : 0 });
    a.addEventListener('timeupdate', update);
    a.addEventListener('loadedmetadata', update);
    update();
    tryAutoplay();
    return () => {
      a.removeEventListener('timeupdate', update);
      a.removeEventListener('loadedmetadata', update);
    };
  }, []);

  const label = s.error ? 'hakase.mp3 NOT FOUND' : s.blocked && !s.playing ? 'TAP ▶ TO PLAY' : s.playing ? 'NOW PLAYING // HAKASE' : 'HAKASE // PAUSED';

  return (
    <div className="p3-dock" role="region" aria-label="Music player">
      <div className="p3-dock__top">
        <span className={`p3-eq ${s.playing ? 'on' : ''}`} aria-hidden="true"><i /><i /><i /></span>
        <span className="p3-dock__label" aria-live="polite">{label}</span>
        <span className="p3-dock__time">{fmt(time.cur)} / {fmt(time.dur)}</span>
      </div>

      <div className="p3-dock__ctrl">
        <button className="p3-dock__btn" onClick={() => (s.playing ? pauseMusic() : playMusic())} aria-label={s.playing ? 'Pause music' : 'Play music'}>
          {s.playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button className="p3-dock__btn" onClick={stopMusic} aria-label="Stop music">
          <Square size={14} />
        </button>
        <button className="p3-dock__btn" onClick={toggleMute} aria-label={s.muted ? 'Unmute music' : 'Mute music'} aria-pressed={s.muted}>
          {s.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <input
          className="p3-dock__seek"
          type="range"
          min={0}
          max={time.dur || 1}
          step={1}
          value={Math.min(time.cur, time.dur || 1)}
          onChange={e => { getAudio().currentTime = Number(e.target.value); }}
          disabled={!time.dur}
          aria-label="Seek"
        />
      </div>
    </div>
  );
}
