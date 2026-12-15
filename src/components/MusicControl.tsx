import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, VolumeX } from 'lucide-react';

const SRC = `${import.meta.env.BASE_URL}audio/title-song.mp3`;
const KEY = 'mahabharata.music';

interface Prefs {
  on: boolean;
  paused: boolean;
  volume: number;
}

function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '');
    return { on: p.on !== false, paused: p.paused === true, volume: Math.min(1, Math.max(0, Number(p.volume ?? 0.4))) };
  } catch {
    return { on: true, paused: false, volume: 0.4 };
  }
}

export function MusicControl() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [playing, setPlaying] = useState(false);

  const tryPlay = useCallback(() => {
    audioRef.current?.play().catch(() => undefined);
  }, []);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.volume = prefs.volume;
    if (prefs.on && !prefs.paused) tryPlay();
    else a.pause();
    if (!prefs.on) a.currentTime = 0;
  }, [prefs, tryPlay]);

  // Browsers block autoplay: start on the first interaction instead.
  useEffect(() => {
    if (!prefs.on || prefs.paused || playing) return;
    const start = () => tryPlay();
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, [prefs.on, prefs.paused, playing, tryPlay]);

  const toggle = () => setPrefs((p) => ({ ...p, on: !p.on, paused: false }));
  const togglePause = () => setPrefs((p) => ({ ...p, paused: !p.paused }));
  const muted = !prefs.on || prefs.volume === 0;

  return (
    <div className="music-control">
      <audio
        ref={audioRef}
        src={SRC}
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className={`hud-btn music-toggle${prefs.on ? ' is-on' : ''}`}
        onClick={toggle}
        aria-pressed={prefs.on}
        aria-label={prefs.on ? 'Turn music off' : 'Turn music on'}
        title={prefs.on ? 'Music on' : 'Music off'}
      >
        {muted ? <VolumeX size={15} aria-hidden="true" /> : <Music size={15} aria-hidden="true" />}
      </button>
      <button
        type="button"
        className="hud-btn music-pause"
        onClick={togglePause}
        disabled={!prefs.on}
        aria-label={prefs.paused ? 'Resume music' : 'Pause music'}
        title={prefs.paused ? 'Resume' : 'Pause'}
      >
        {prefs.paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
      </button>
      <input
        className="music-volume"
        type="range"
        min={0}
        max={100}
        value={Math.round(prefs.volume * 100)}
        onChange={(e) => setPrefs((p) => ({ ...p, volume: Number(e.target.value) / 100 }))}
        aria-label="Music volume"
        disabled={!prefs.on}
      />
    </div>
  );
}
