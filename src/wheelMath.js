export const DEFAULT_ACTIVITIES = [
  'Novel Reading',
  'Manga Reading',
  'Movies',
  'Series',
  'Gaming',
  'Calling Friends',
  'Instagram',
  'YouTube',
  'Cleaning',
  'Cooking',
  'Meditation',
  'Making Apps',
  'chat with friends',
];

export const TAU = Math.PI * 2;

export function normalizeAngle(angle) {
  return ((angle % TAU) + TAU) % TAU;
}

export function getIndexAtPointer(rotation, count) {
  if (count < 1) return -1;
  const slice = TAU / count;
  return Math.min(count - 1, Math.floor(normalizeAngle(-rotation) / slice));
}

export function getRotationForIndex(index, count) {
  if (count < 1) return 0;
  const slice = TAU / count;
  return normalizeAngle(-(index + 0.5) * slice);
}

export function randomInteger(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive < 1) {
    throw new RangeError('maxExclusive must be a positive integer');
  }

  if (globalThis.crypto?.getRandomValues) {
    const range = 0x100000000;
    const limit = range - (range % maxExclusive);
    const value = new Uint32Array(1);
    do {
      globalThis.crypto.getRandomValues(value);
    } while (value[0] >= limit);
    return value[0] % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

export function fisherYatesShuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInteger(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function getRandomSpinTarget(currentRotation, selectedIndex, count) {
  const desiredRotation = getRotationForIndex(selectedIndex, count);
  const extraTurns = 5 + randomInteger(3);
  const clockwiseDistance = normalizeAngle(desiredRotation - normalizeAngle(currentRotation));
  return currentRotation + clockwiseDistance + extraTurns * TAU;
}
