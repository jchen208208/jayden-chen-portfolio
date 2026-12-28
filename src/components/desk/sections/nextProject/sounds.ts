import { audio, envelope, noiseSource } from "@/lib/stickerSound";

/**
 * What the buttons to the next project sound like. They're quiet
 * and short, made as the stickers' are (`lib/stickerSound.ts`), and only ever heard
 * when something's pressed.
 */

/** one sound, from `t` on, s */
export type Sound = (ac: AudioContext, t: number) => void;
/** when it's heard, ms into the page's change, and what */
export type Cue = readonly [at: number, sound: Sound];

/** gets the sound going: it has to be asked for in a press */
export const wake = () => void audio();
export function play(sound: Sound) {
  const ac = audio();
  if (ac) sound(ac, ac.currentTime);
}

/* ── what they're made of ── */

type Air = { from: number; to?: number; ms: number; peak: number; q?: number; type?: BiquadFilterType; attack?: number };
/** air, or something that rubs: noise, let through around `from`, on its way to `to` */
const air =
  ({ from, to = from, ms, peak, q = 1, type = "bandpass", attack = 0.3 }: Air): Sound =>
  (ac, t) => {
    const end = ms / 1000;
    const src = noiseSource(ac);
    src.loop = true;
    const some = ac.createBiquadFilter();
    some.type = type;
    some.Q.value = q;
    some.frequency.setValueAtTime(from, t);
    some.frequency.exponentialRampToValueAtTime(to, t + end);
    src.connect(some).connect(envelope(ac, t, peak, end * attack, end)).connect(ac.destination);
    src.start(t, Math.random() * 0.5, end + 0.02);
  };

type Note = { from: number; to?: number; ms: number; peak: number; type?: OscillatorType; attack?: number };
/** a note, or a knock if it's low and short */
const note =
  ({ from, to = from, ms, peak, type = "sine", attack = 0.004 }: Note): Sound =>
  (ac, t) => {
    const end = ms / 1000;
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + end);
    osc.connect(envelope(ac, t, peak, attack, end)).connect(ac.destination);
    osc.start(t);
    osc.stop(t + end + 0.02);
  };

const both =
  (...all: Sound[]): Sound =>
  (ac, t) =>
    all.forEach((one) => one(ac, t));

/** something small and hard: the higher, the smaller */
const tick = (pitch: number, peak = 0.12) => air({ from: pitch, ms: 22, peak, q: 2.5, attack: 0.08 });
const knock = (pitch: number, peak: number, ms = 90) => note({ from: pitch, to: pitch * 0.45, ms, peak });
const swish = (ms: number, peak = 0.09) => air({ from: 500, to: 1500, ms, peak, q: 0.8, attack: 0.45 });

/* ── each project's own ── */

const many = (count: number, from: number, to: number, sound: (n: number) => Sound, pace = 1): Cue[] =>
  Array.from({ length: count }, (_, n) => [from + (to - from) * (n / Math.max(1, count - 1)) ** pace, sound(n)]);
const chalk = (ms: number, peak = 0.09) => air({ from: 2600, to: 3400, ms, peak, q: 1.4, attack: 0.15 });
/** paper, against paper */
const paperRubs = (ms: number, peak: number) => air({ from: 1500, to: 3300, ms, peak, q: 0.7, attack: 0.35 });
const wing = air({ from: 420, to: 240, ms: 85, peak: 0.12, q: 0.7, attack: 0.3 });
const chirp = note({ from: 2900, to: 3900, ms: 55, peak: 0.04, attack: 0.012 });

export const SOUNDS = {
  // the song's skipped
  sparc: [[215, both(swish(180, 0.07), note({ from: 523, ms: 110, peak: 0.05 }))], [300, note({ from: 784, ms: 170, peak: 0.05 })], [420, swish(480)]],
  // the card's read, and it's logged, one set after another
  cSpace: [[290, both(note({ from: 1760, ms: 120, peak: 0.05, attack: 0.008 }), tick(1500, 0.1))], ...many(4, 480, 1215, (n) => both(tick(1000 + n * 160, 0.1), note({ from: 440 * 2 ** (n / 6), ms: 90, peak: 0.035 })))],
  birdbrained: [[20, chirp], [105, chirp], ...many(3, 150, 480, () => wing), ...many(5, 640, 1300, () => wing)],
  // paper: it's stood up, and unrolled. Then it's drawn on, a stroke here and there
  suplex: [[110, paperRubs(430, 0.07)], [640, paperRubs(580, 0.13)], [1235, knock(170, 0.07, 60)], ...many(6, 1270, 1680, (n) => chalk(60 + (n % 3) * 25, 0.045)), ...many(4, 1790, 2140, (n) => tick(1100 + n * 170, 0.07))],
  /** (when it gets rougher, and when it gets closer: higher each time, till it's right) */
  forecast: (rougher: readonly number[], closer: readonly number[]): Cue[] => [
    ...rougher.map((at, n): Cue => [at, note({ from: 392 / 2 ** (n / 4), ms: 70, peak: 0.045, type: "triangle" })]),
    ...closer.map((at, n): Cue => [at, note({ from: 262 * 2 ** ([0, 4, 7, 12, 16, 19][n] / 12), ms: n === closer.length - 1 ? 260 : 80, peak: 0.045, type: "triangle" })]),
  ],
  // each arm gets a hold, and they pull
  orchestrator: [...many(4, 330, 440, (n) => note({ from: 260 + n * 40, to: 620 + n * 60, ms: 45, peak: 0.09 })), [520, air({ from: 700, to: 320, ms: 760, peak: 0.09, q: 0.8, attack: 0.5 })], [1370, knock(120, 0.12)]],
  // what it types, and off
  rotomshell: [...many(4, 0, 210, (n) => tick(1800 + (n % 2) * 500, 0.09)), [380, note({ from: 300, to: 900, ms: 420, peak: 0.045, type: "triangle", attack: 0.12 })], [1130, note({ from: 1175, ms: 180, peak: 0.04 })]],
  tictactoe: [[0, chalk(110)], [135, chalk(110)], [300, chalk(230, 0.13)], [650, swish(420, 0.07)]],
  minesweeper: [[40, note({ from: 300, to: 760, ms: 70, peak: 0.07 })], [320, tick(1300, 0.16)], ...many(13, 420, 1250, (n) => tick(1000 + ((n * 7) % 5) * 220, 0.085 - n * 0.004), 0.8)],
  // wound back a tooth at a time, let go, and it's nearer and nearer
  catapult: [...many(5, 30, 350, (n) => tick(620 + n * 45, 0.13)), [425, both(knock(150, 0.26, 120), swish(140, 0.1))], [500, air({ from: 170, to: 620, ms: 470, peak: 0.12, q: 0.7, attack: 0.93 })], [985, both(knock(105, 0.24, 150), air({ from: 1500, to: 380, ms: 170, peak: 0.13, q: 0.7, attack: 0.05 }))]],
} satisfies Record<string, Cue[] | ((...a: never[]) => Cue[])>;
