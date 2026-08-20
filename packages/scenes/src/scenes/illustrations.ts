export type Stroke = {
  d: string;
  fill?: "none" | "paper" | "accent" | "ink";
  width?: number;
};

export type Illustration = {
  strokes: Stroke[];
  box: number;
};

const I = (strokes: Stroke[]): Illustration => ({ strokes, box: 100 });

export const ILLUSTRATIONS: Record<string, Illustration> = {
  tree: I([
    { d: "M28 92 L72 92" },
    { d: "M44 92 L45 52 L55 52 L56 92 Z", fill: "paper" },
    {
      d: "M50 7 C 39 7 32 13 31 20 C 21 19 14 27 17 35 C 10 41 14 52 24 54 C 29 60 39 62 46 57 L54 57 C 61 62 71 60 76 54 C 86 52 90 41 83 35 C 86 27 79 19 69 20 C 68 13 61 7 50 7 Z",
      fill: "paper",
    },
  ]),

  brain: I([
    {
      d: "M50 13 C 40 6 26 10 22 22 C 12 26 9 40 16 48 C 11 59 18 71 30 72 C 34 83 48 87 56 80 C 69 85 81 76 80 63 C 89 57 89 44 82 39 C 86 27 75 15 63 18 C 60 12 54 10 50 13 Z",
      fill: "paper",
    },
    { d: "M50 16 L50 80", width: 1.6 },
    { d: "M36 28 C 46 33 38 42 30 44", width: 1.6 },
    { d: "M64 28 C 54 34 63 43 71 45", width: 1.6 },
    { d: "M38 56 C 46 60 40 68 34 68", width: 1.6 },
    { d: "M62 56 C 55 61 61 69 67 68", width: 1.6 },
  ]),

  heart: I([
    {
      d: "M50 88 C 20 66 8 45 8 30 C 8 16 20 8 32 8 C 40 8 47 13 50 20 C 53 13 60 8 68 8 C 80 8 92 16 92 30 C 92 45 80 66 50 88 Z",
      fill: "accent",
    },
  ]),

  lightbulb: I([
    {
      d: "M50 10 C 34 10 23 22 23 36 C 23 46 30 53 34 59 L34 66 L66 66 L66 59 C 70 53 77 46 77 36 C 77 22 66 10 50 10 Z",
      fill: "paper",
    },
    { d: "M36 72 L64 72" },
    { d: "M39 80 L61 80" },
    { d: "M44 88 L56 88" },
    { d: "M50 2 L50 -4", width: 1.6 },
    { d: "M14 36 L6 36", width: 1.6 },
    { d: "M86 36 L94 36", width: 1.6 },
    { d: "M22 12 L16 6", width: 1.6 },
    { d: "M78 12 L84 6", width: 1.6 },
  ]),

  book: I([
    { d: "M50 22 L50 88", width: 1.6 },
    {
      d: "M50 22 C 42 15 26 12 12 14 L12 78 C 26 76 42 79 50 88 Z",
      fill: "paper",
    },
    {
      d: "M50 22 C 58 15 74 12 88 14 L88 78 C 74 76 58 79 50 88 Z",
      fill: "paper",
    },
    { d: "M20 30 L40 33", width: 1.4 },
    { d: "M20 44 L40 47", width: 1.4 },
    { d: "M60 33 L80 30", width: 1.4 },
    { d: "M60 47 L80 44", width: 1.4 },
  ]),

  cloud: I([
    {
      d: "M26 74 C 13 74 4 65 4 53 C 4 42 13 33 24 33 C 27 19 39 9 53 9 C 67 9 79 19 81 33 C 91 34 97 43 97 53 C 97 65 88 74 77 74 Z",
      fill: "paper",
    },
  ]),

  database: I([
    { d: "M16 24 C 16 15 31 8 50 8 C 69 8 84 15 84 24 C 84 33 69 40 50 40 C 31 40 16 33 16 24 Z", fill: "paper" },
    { d: "M16 24 L16 72 C 16 81 31 88 50 88 C 69 88 84 81 84 72 L84 24" },
    { d: "M16 48 C 16 57 31 64 50 64 C 69 64 84 57 84 48", width: 1.8 },
  ]),

  rocket: I([
    { d: "M50 5 C 62 18 69 34 69 51 L69 69 L31 69 L31 51 C 31 34 38 18 50 5 Z", fill: "paper" },
    { d: "M31 55 L15 78 L31 71" },
    { d: "M69 55 L85 78 L69 71" },
    { d: "M50 36 m -9 0 a 9 9 0 1 0 18 0 a 9 9 0 1 0 -18 0", fill: "accent" },
    { d: "M42 71 L50 95 L58 71", width: 1.8 },
  ]),

  key: I([
    { d: "M30 44 m -20 0 a 20 20 0 1 0 40 0 a 20 20 0 1 0 -40 0", fill: "paper" },
    { d: "M30 44 m -7 0 a 7 7 0 1 0 14 0 a 7 7 0 1 0 -14 0" },
    { d: "M50 44 L92 44" },
    { d: "M82 44 L82 60" },
    { d: "M68 44 L68 56" },
  ]),

  lock: I([
    { d: "M30 44 L30 30 C 30 18 39 9 50 9 C 61 9 70 18 70 30 L70 44" },
    { d: "M18 44 L82 44 L82 90 L18 90 Z", fill: "paper" },
    { d: "M50 60 m -6 0 a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0", fill: "ink" },
    { d: "M50 66 L50 78", width: 2.4 },
  ]),

  magnifier: I([
    { d: "M44 42 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0", fill: "paper" },
    { d: "M66 64 L92 90", width: 4 },
  ]),

  clock: I([
    { d: "M50 50 m -42 0 a 42 42 0 1 0 84 0 a 42 42 0 1 0 -84 0", fill: "paper" },
    { d: "M50 50 L50 22", width: 2.6 },
    { d: "M50 50 L70 60", width: 2.6 },
    { d: "M50 10 L50 16", width: 1.6 },
    { d: "M90 50 L84 50", width: 1.6 },
    { d: "M50 90 L50 84", width: 1.6 },
    { d: "M10 50 L16 50", width: 1.6 },
  ]),

  scales: I([
    { d: "M50 10 L50 78" },
    { d: "M22 78 L78 78" },
    { d: "M50 22 L18 40" },
    { d: "M50 22 L82 40" },
    { d: "M4 40 L32 40 L18 60 Z", fill: "paper" },
    { d: "M68 40 L96 40 L82 60 Z", fill: "paper" },
  ]),

  funnel: I([
    { d: "M8 12 L92 12 L58 54 L58 84 L42 93 L42 54 Z", fill: "paper" },
    { d: "M28 28 L72 28", width: 1.4 },
  ]),

  person: I([
    { d: "M50 24 m -15 0 a 15 15 0 1 0 30 0 a 15 15 0 1 0 -30 0", fill: "paper" },
    { d: "M20 90 C 20 64 33 50 50 50 C 67 50 80 64 80 90", fill: "paper" },
  ]),

  gear: I([
    { d: "M50 50 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0", fill: "paper" },
    { d: "M50 50 m -12 0 a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0" },
    { d: "M50 20 L50 6" },
    { d: "M50 80 L50 94" },
    { d: "M20 50 L6 50" },
    { d: "M80 50 L94 50" },
    { d: "M29 29 L19 19" },
    { d: "M71 29 L81 19" },
    { d: "M29 71 L19 81" },
    { d: "M71 71 L81 81" },
  ]),

  server: I([
    { d: "M10 12 L90 12 L90 38 L10 38 Z", fill: "paper" },
    { d: "M10 44 L90 44 L90 70 L10 70 Z", fill: "paper" },
    { d: "M22 25 L60 25", width: 1.6 },
    { d: "M22 57 L60 57", width: 1.6 },
    { d: "M76 25 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0", fill: "accent" },
    { d: "M76 57 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0", fill: "accent" },
    { d: "M30 76 L70 76" },
    { d: "M50 70 L50 88" },
  ]),

  shield: I([
    { d: "M50 6 L88 20 C 88 56 72 82 50 94 C 28 82 12 56 12 20 Z", fill: "paper" },
    { d: "M34 48 L46 62 L68 34", width: 3.4 },
  ]),

  stairs: I([
    { d: "M8 88 L8 68 L34 68 L34 48 L60 48 L60 28 L92 28 L92 88 Z", fill: "paper" },
  ]),

  bridge: I([
    { d: "M4 62 C 30 30 70 30 96 62" },
    { d: "M4 76 L96 76", width: 2.6 },
    { d: "M20 76 L20 51", width: 1.4 },
    { d: "M36 76 L36 42", width: 1.4 },
    { d: "M50 76 L50 39", width: 1.4 },
    { d: "M64 76 L64 42", width: 1.4 },
    { d: "M80 76 L80 51", width: 1.4 },
  ]),
};

export const ILLUSTRATION_NAMES = Object.keys(ILLUSTRATIONS);

export function hasIllustration(name: string | undefined): name is string {
  return name !== undefined && name in ILLUSTRATIONS;
}
