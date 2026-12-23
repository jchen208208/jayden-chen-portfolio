/**
 * Made-up visitors, so the designs can be judged with a few souvenirs in
 * them and with a lot. Development only (`Souvenir` never loads it in a
 * build), and never saved.
 */

import { mulberry32 } from "@/lib/svg";
import { PARTS, PHOTO, type Kind, type Souvenir } from "@/lib/souvenirs/types";
import type { Fill } from "./choice";

const NAMES = [
  "Maya", "Theo", "Priya S.", "Lucas", "Wen", "Amara", "Jonah", "Sofia R.", "Kai", "Elif", "Noor", "Mateo", "Hana", "Owen", "Ines",
  "Ravi", "Clara", "Dmitri", "Zoe", "Tomás", "Ada", "Felix", "Yuki", "Sam", "Leila", "Marcus", "Bea", "Arjun", "Nina", "Alexander the 2nd",
];
const SAID = [
  "that desk is unreal",
  "Stayed way too long clicking the printer. Worth it.",
  "hi from Vancouver!",
  "the chair turned by itself and I screamed",
  "Great projects, good luck with the internship hunt!",
  "how long did this take you??",
  "SPARC is so cool",
  "pink theme supremacy",
  "Came for the résumé, stayed for the pixel art.",
  "say hi to the raccoon for me",
  "ok the speaker actually works",
  "Waterloo represent",
];

const PICTURES = [
  // a heart
  "..............|..vvv...xxx...|.vvvvv.xxxxx..|.vvvxxxxxxxxx.|.vvxxxxxxxxxx.|.vxxxxxxxxxxx.|.xxxxxxxxxxzz.|..xxxxxxxxzz..|...xxxxxxzz...|....xxxxzz....|.....xxzz.....|......zz......|..............|..............",
  // a face
  "....xxxxxx....|..xxxxxxxxxx..|.xvvxxxxxxxxx.|.xvxxxxxxxxxx.|xxxxzxxxxzxxxx|xxxxzxxxxzxxxx|xxxxzxxxxzxxxx|xxxxxxxxxxxxxx|xxzxxxxxxxxzxx|xxxzxxxxxxzxxx|.xxxzzzzzzxxx.|.xxxxxxxxxxxx.|..xxxxxxxxxx..|....xxxxxx....",
  // a star
  "......vx......|......vx......|.....vxxx.....|.....vxxx.....|vvvvvvxxxxxxxx|.vvvvvxxxxxxz.|..vvvxxxxxxz..|...vvxxxxxz...|...vxxxxxxz...|..vvxxxxxxxz..|..vxxxxxxxxz..|.vxxxz..xxxxz.|.xxz......xxz.|..............",
  // a cat
  "..x........x..|..xx......xx..|..xvx....xvx..|..xxxxxxxxxx..|..xxxxxxxxxx..|.xxzxxxxxxzxx.|.xxzxxxxxxzxx.|.xxxxxvvxxxxx.|zxxxxzvvzxxxxz|.xxxxxxxxxxxx.|zxxxxxxxxxxxxz|..xxxxxxxxxx..|....xxxxxx....|..............",
  // a rocket
  "......vx......|.....vvxx.....|.....vvxx.....|....vvxxxx....|....vzzzxx....|....vzzzxx....|....vvxxxx....|....vvxxxx....|...zvvxxxxz...|..zzvvxxxxzz..|..zz.vxxx.zz..|......vv......|.....v..v.....|......vv......",
  // a mug
  "...v..v..v....|....v..v..v...|...v..v..v....|..............|.xxxxxxxxxx...|.vxxxxxxxxxzz.|.vxxxxxxxxz.z.|.vxxvxvxxxz.z.|.vxxvvvxxxz.z.|.vxxxvxxxxzz..|.vxxxxxxxxz...|.vxxxxxxxxz...|..xxxxxxxx....|.zzzzzzzzzz...",
  // a plant
  "......x.......|..xx..x..xx...|..xvx.x.xvx...|...xvxxxvx....|.xx.xxxxx.xx..|.xvxxxxxxxvx..|..xvvxxxvvx...|....xxxxx.....|......x.......|...zzzzzzz....|...zvvzzzz....|....zvzzz.....|....zzzzz.....|....zzzzz.....",
  // a cactus
  "......xx......|.....vxxx.....|.....vxxx.....|..x..vxxx.....|.vx..vxxx..x..|.vx..vxxx.vx..|.vx..vxxx.vx..|.vxxxxxxx.vx..|..xxxvxxxxxx..|.....vxxxxx...|.....vxxx.....|....zzzzzz....|....zvzzzz....|.....zzzz.....",
  // a fish
  "..............|..............|....xxxxx.....|..xxvvvxxx...x|.xxvvxxxxxx.xx|.xzxxxzxxxxxxx|xxxxxxzxxxxxx.|xxxxxxzxxxxxx.|.xxxxzxxxxxxxx|.xxxxxxxxxx.xx|..zzxxxxxz...x|....zzzzz.....|..............|..............",
  // a note
  ".....xxxxxxxx.|.....xvvvvvvx.|.....xxxxxxxx.|.....x......x.|.....x......x.|.....x......x.|.....x......x.|.....x......x.|..xxxx...xxxx.|.xvxxx..xvxxx.|.xxxxx..xxxxx.|.xxxxz..xxxxz.|..xxz....xxz..|..............",
];
const INK: Record<string, string> = { ".": "0", v: "1", x: "2", z: "3" };

/** a head and shoulders, some with glasses, lit from the upper left */
function face(rnd: () => number) {
  const { side, inks } = PHOTO;
  const wide = 8.5 + rnd() * 2;
  const hair = 9 + rnd() * 5;
  const long = rnd() < 0.45;
  const dark = 0.6 + rnd() * 1.4;
  const skin = 3.8 + rnd() * 1.6;
  const glasses = rnd() < 0.35;
  const shirt = 1.5 + rnd() * 2.5;
  let out = "";
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const [dx, dy] = [x - 19.5, y - 18];
      let v = 0.7 + (y / side) * 0.7;
      const lit = -dx * 0.06 - dy * 0.03;
      if (long && Math.abs(dx) < wide + 3 && y > 8 && y < 30) v = dark;
      if (y > 30 && Math.abs(dx) < 9 + (y - 30) * 1.4) v = shirt + lit;
      if (Math.abs(dx) < 4 && y > 26 && y < 33) v = skin - 1.2;
      if ((dx / wide) ** 2 + (dy / 12) ** 2 < 1) {
        v = skin + lit;
        if (y < hair + Math.abs(dx) * 0.35) v = dark + lit * 0.5;
        if (y === 17 && Math.abs(Math.abs(dx) - 4) < 1.6) v = 0;
        if (glasses && (((y === 15 || y === 19) && Math.abs(Math.abs(dx) - 4) < 3) || (y > 14 && y < 20 && [1.5, 6.5].includes(Math.abs(dx))))) v = 0.6;
        if (y === 21 && Math.abs(dx) < 1) v = skin - 1.4;
        if ((y === 24 && Math.abs(dx) < 3) || (y === 23 && Math.abs(dx) === 3.5)) v = 1;
      } else if (dy < 0 && (dx / (wide + 1.6)) ** 2 + (dy / 13.6) ** 2 < 1) v = dark + lit * 0.5;
      out += Math.max(0, Math.min(inks, Math.round(v)));
    }
  return out;
}

const DAY = 86_400_000;
const COUNTS: Record<Fill, Partial<Record<Kind, number>> & { other: number }> = {
  empty: { other: 0 },
  few: { other: 3, commit: 7 },
  full: { other: 26, commit: 74, photo: 11, note: 11 },
};

/** `now`: when the page was opened, so the days come out right */
export function samples(kind: Kind, fill: Fill, now: number): Souvenir[] {
  const rnd = mulberry32(kind.length * 97 + kind.charCodeAt(1));
  const many = COUNTS[fill][kind] ?? COUNTS[fill].other;
  const span = kind === "commit" ? 184 : 90;
  const ages = Array.from({ length: many }, () => 0.15 + rnd() ** 1.25 * span).sort((a, b) => a - b);
  return ages.map((age, i) => ({
    id: `sample-${kind}-${i}`,
    kind,
    name: NAMES[(i * 7 + kind.length) % NAMES.length],
    message: kind === "note" || kind === "commit" || rnd() < 0.7 ? SAID[(i * 5 + kind.length) % SAID.length] : "",
    data:
      kind === "part"
        ? PARTS[Math.floor(rnd() * PARTS.length)]
        : kind === "print"
          ? [...PICTURES[i % PICTURES.length].replaceAll("|", "")].map((l) => INK[l]).join("")
          : kind === "photo"
            ? face(rnd)
            : "",
    at: new Date(now - age * DAY).toISOString(),
  }));
}
