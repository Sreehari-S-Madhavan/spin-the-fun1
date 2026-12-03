import { useCallback, useEffect, useRef, useState } from 'react';
import { loadSoundEnabled, loadVolume, saveSoundEnabled, saveVolume } from './storage.js';

export function useSound() {
  const [enabled, setEnabled] = useState(loadSoundEnabled);
  const [volume, setVolume] = useState(loadVolume);
  const audioRef = useRef(null);
  const spinOscillatorRef = useRef(null);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      const context = new AudioContextClass();
      const master = context.createGain();
      master.gain.value = enabled ? volume : 0;
      master.connect(context.destination);
      audioRef.current = { context, master };
    }
    const audio = audioRef.current;
    if (audio.context.state === 'suspended') void audio.context.resume();
    return audio;
  }, [enabled, volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.master.gain.setTargetAtTime(enabled ? volume : 0, audio.context.currentTime, 0.04);
    }
    saveSoundEnabled(enabled);
  }, [enabled, volume]);

  useEffect(() => {
    saveVolume(volume);
  }, [volume]);

  const playTone = useCallback((frequency, duration, level, type = 'sine', delay = 0) => {
    if (!enabled) return;
    const audio = ensureAudio();
    if (!audio) return;
    const { context, master } = audio;
    const now = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.001, level), now + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }, [enabled, ensureAudio]);

  const startSpin = useCallback(() => {
    if (!enabled || spinOscillatorRef.current) return;
    const audio = ensureAudio();
    if (!audio) return;
    const { context, master } = audio;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(92, context.currentTime);
    oscillator.frequency.linearRampToValueAtTime(138, context.currentTime + 4.8);
    envelope.gain.setValueAtTime(0.0001, context.currentTime);
    envelope.gain.linearRampToValueAtTime(0.035, context.currentTime + 0.25);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start();
    spinOscillatorRef.current = { oscillator, envelope, context };
  }, [enabled, ensureAudio]);

  const stopSpin = useCallback(() => {
    const spin = spinOscillatorRef.current;
    if (!spin) return;
    const now = spin.context.currentTime;
    spin.envelope.gain.cancelScheduledValues(now);
    spin.envelope.gain.setTargetAtTime(0.0001, now, 0.025);
    spin.oscillator.stop(now + 0.12);
    spinOscillatorRef.current = null;
  }, []);

  const tick = useCallback(() => playTone(1040, 0.035, 0.16, 'square'), [playTone]);

  const win = useCallback(() => {
    playTone(660, 0.22, 0.24, 'sine');
    playTone(880, 0.3, 0.2, 'sine', 0.12);
    playTone(1100, 0.38, 0.16, 'sine', 0.24);
  }, [playTone]);

  return {
    enabled,
    setEnabled,
    volume,
    setVolume,
    startSpin,
    stopSpin,
    tick,
    win,
  };
}
