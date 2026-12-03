import { DEFAULT_ACTIVITIES } from './wheelMath.js';

const ACTIVITY_KEY = 'freespin.activities';
const SOUND_KEY = 'freespin.soundEnabled';
const VOLUME_KEY = 'freespin.volume';

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    console.error(`Unable to read ${key} from local storage.`, error);
    return fallback;
  }
}

export function loadActivities() {
  const stored = readStorage(ACTIVITY_KEY, null);
  if (stored === null) return DEFAULT_ACTIVITIES;

  try {
    const parsed = JSON.parse(stored);
    if (
      Array.isArray(parsed) &&
      parsed.length > 0 &&
      parsed.every((activity) => typeof activity === 'string' && activity.trim().length > 0)
    ) {
      const unique = new Set(parsed.map((activity) => activity.trim().toLocaleLowerCase()));
      if (unique.size === parsed.length) return parsed.map((activity) => activity.trim());
    }
    console.warn('Saved activities are invalid; using the default activities.');
  } catch (error) {
    console.error('Unable to parse saved activities; using the default activities.', error);
  }
  return DEFAULT_ACTIVITIES;
}

export function saveActivities(activities) {
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activities));
}

export function loadSoundEnabled() {
  return readStorage(SOUND_KEY, 'true') !== 'false';
}

export function saveSoundEnabled(enabled) {
  localStorage.setItem(SOUND_KEY, String(enabled));
}

export function loadVolume() {
  const volume = Number(readStorage(VOLUME_KEY, '0.55'));
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0.55;
}

export function saveVolume(volume) {
  localStorage.setItem(VOLUME_KEY, String(volume));
}
