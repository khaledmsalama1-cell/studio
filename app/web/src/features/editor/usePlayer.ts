import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

/** Where playback is, in seconds. Kept outside React state: it moves sixty times a second, and few things need to follow */
export type Clock = { get: () => number; set: (t: number) => void; subscribe: (on: () => void) => () => void };
function makeClock(): Clock {
  let t = 0;
  const listeners = new Set<() => void>();
  return {
    get: () => t,
    set: (next) => ((t = next), listeners.forEach((on) => on())),
    subscribe: (on) => (listeners.add(on), () => void listeners.delete(on)),
  };
}
/** Something worked out from the clock. The component only draws again when it changes, so return a number or string */
export const useClock = <T extends string | number | boolean>(clock: Clock, pick: (t: number) => T) => useSyncExternalStore(clock.subscribe, () => pick(clock.get()));

/** Plays the scenes in the page. The voiceover leads the clock, so words and pictures can't drift apart; without one it runs by itself */
export function usePlayer({ total, voice, music, volume = 0.12 }: { total: number; voice?: string; music?: string; volume?: number }) {
  const clock = useMemo(makeClock, []);
  const [playing, setPlaying] = useState(false);
  const sound = useRef<{ voice?: HTMLAudioElement; music?: HTMLAudioElement }>({});

  useEffect(() => {
    const load = (url?: string) => (url ? Object.assign(new Audio(url), { preload: "auto" }) : undefined);
    sound.current = { voice: load(voice), music: load(music) };
    setPlaying(false);
    return () => (sound.current.voice?.pause(), sound.current.music?.pause());
  }, [voice, music]);
  useEffect(() => {
    if (sound.current.music) sound.current.music.volume = volume;
  }, [volume, music, voice]);

  /** Put both tracks where the clock is, and playing if it is */
  const line = (on: boolean) => {
    const t = clock.get();
    for (const track of [sound.current.voice, sound.current.music]) {
      if (!track) continue;
      const over = track.duration && t >= track.duration;
      if (!over) track.currentTime = t;
      if (on && !over) track.play().catch(() => {});
      else track.pause();
    }
  };
  useEffect(() => {
    if (!playing) return;
    line(true);
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const v = sound.current.voice;
      const t = v && !v.paused && !v.ended ? v.currentTime : clock.get() + (now - last) / 1000;
      last = now;
      if (t >= total) return clock.set(total), setPlaying(false);
      clock.set(t);
      frame = requestAnimationFrame(tick);
    });
    return () => (cancelAnimationFrame(frame), line(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total]);

  return {
    clock,
    playing,
    toggle: () => {
      if (!playing && clock.get() >= total - 0.05) clock.set(0);
      setPlaying(!playing);
    },
    pause: () => setPlaying(false),
    seek: (t: number) => {
      clock.set(Math.min(Math.max(0, t), total));
      if (playing) line(true);
    },
  };
}
