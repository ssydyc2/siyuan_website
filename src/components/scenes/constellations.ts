export interface Constellation {
  /** Star positions in a unit box: x and y both run from -1 to 1, y pointing down. */
  points: Array<[number, number]>;
  /** Pairs of point indexes joined by a line, in drawing order. */
  edges: Array<[number, number]>;
  tint: string;
}

/** Joins consecutive points, optionally closing the loop. */
function path(indexes: number[], close = false): Array<[number, number]> {
  const edges = indexes.slice(1).map((to, i): [number, number] => [indexes[i], to]);
  if (close) edges.push([indexes[indexes.length - 1], indexes[0]]);
  return edges;
}

const coinRim = Array.from({ length: 12 }, (_, i): [number, number] => {
  const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(angle) * 0.88, Math.sin(angle) * 0.88];
});

/** One constellation per book, keyed by the book ids in `src/pages/Books.tsx`. */
export const bookConstellations: Record<string, Constellation> = {
  // A sailing ship, for Naval.
  'almanack-of-naval-ravikant': {
    points: [
      [-0.85, 0.42], [-0.5, 0.82], [0.5, 0.82], [0.88, 0.42], [0, 0.42],
      [0, -0.92], [0.68, 0.2], [0, 0.2], [-0.12, -0.6], [-0.62, 0.2], [-0.12, 0.2],
    ],
    edges: [...path([0, 1, 2, 3, 4], true), ...path([4, 7, 5, 6, 7]), ...path([8, 9, 10], true)],
    tint: '#9cc8f2',
  },
  // A round coin with a square hole.
  'the-psychology-of-money': {
    points: [...coinRim, [-0.27, -0.27], [0.27, -0.27], [0.27, 0.27], [-0.27, 0.27]],
    edges: [...path([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], true), ...path([12, 13, 14, 15], true)],
    tint: '#f3c476',
  },
  // A bird in flight, for the freedom to be disliked.
  'the-courage-to-be-disliked-and-happy': {
    points: [
      [0.95, -0.12], [0.68, -0.28], [0.36, -0.02], [0.3, -0.92], [-0.04, 0], [-0.44, -0.78],
      [-0.36, 0.08], [-0.95, 0], [-0.86, 0.34], [-0.2, 0.46], [0.4, 0.3],
    ],
    edges: [...path([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], true), [2, 4], [4, 6]],
    tint: '#f2a99b',
  },
  // A die, for thinking in bets.
  'thinking-in-bets': {
    points: [
      [0, -0.95], [0.82, -0.48], [0.82, 0.48], [0, 0.95], [-0.82, 0.48], [-0.82, -0.48],
      [0, 0], [0, -0.48], [-0.56, -0.02], [-0.26, 0.5], [0.6, -0.06], [0.41, 0.24], [0.22, 0.54],
    ],
    edges: [...path([0, 1, 2, 3, 4, 5], true), [5, 6], [1, 6], [3, 6]],
    tint: '#c3b2f5',
  },
  // An anchor: ACT's "drop anchor" exercise for being present.
  'the-happiness-trap': {
    points: [
      [0, -0.95], [0.2, -0.75], [0, -0.55], [-0.2, -0.75], [-0.42, -0.3], [0.42, -0.3], [0, -0.3],
      [0, 0.92], [-0.5, 0.74], [-0.84, 0.28], [-0.56, 0.38], [0.5, 0.74], [0.84, 0.28], [0.56, 0.38],
    ],
    edges: [...path([0, 1, 2, 3], true), ...path([2, 6, 7]), ...path([4, 6, 5]), ...path([7, 8, 9, 10]), ...path([7, 11, 12, 13])],
    tint: '#8fdcc6',
  },
  // A single guiding star, for the essential few.
  essentialism: {
    points: [
      [0, -0.98], [0.2, -0.2], [0.98, 0], [0.2, 0.2], [0, 0.98], [-0.2, 0.2], [-0.98, 0], [-0.2, -0.2], [0, 0],
    ],
    edges: [...path([0, 1, 2, 3, 4, 5, 6, 7], true), [8, 0], [8, 2], [8, 4], [8, 6]],
    tint: '#fff0c9',
  },
};
