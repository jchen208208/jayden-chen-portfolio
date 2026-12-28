import type { Cut } from "./cuts";

/**
 * The sheet itself: white backing with a sheen, its heading, and every sticker's
 * shape cut in it, down to the glossy paper underneath. Nothing on it changes: the
 * stickers cover their own shapes till they're peeled off.
 */

/** a sticker on it: where its middle is, px from its top left, and how big, as a
 *  share of its own size */
export type Printed = { cut: Cut; x: number; y: number; size: number };

/** room round it for its shadow */
const ROOM = 60;
const PAPER = ["#f3f1ec", "#e4e1da"];
const UNDER = ["#b9b6b0", "#cfcdc8", "#aeaba5"];
const [INK, FAINT] = ["#1d1d22", "#6d6a66"];

const canvasOf = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.ceil(w), height: Math.ceil(h) });
const fontOf = (name: string) => getComputedStyle(document.body).getPropertyValue(name).trim() || "sans-serif";

/** `k` px to one in a big window */
export async function drawSheet(stickers: readonly Printed[], w: number, h: number, k: number, small: string) {
  const fine = Math.min(2, Math.max(1.5, window.devicePixelRatio));
  const canvas = canvasOf((w + ROOM * 2) * fine, (h + ROOM * 2) * fine);
  canvas.style.cssText = `left:${-ROOM}px;top:${-ROOM}px;width:${w + ROOM * 2}px;height:${h + ROOM * 2}px`;
  const ctx = canvas.getContext("2d")!;
  const fromCorner = () => ctx.setTransform(fine, 0, 0, fine, ROOM * fine, ROOM * fine);
  fromCorner();
  const across = (c: CanvasRenderingContext2D, colours: readonly string[]) => {
    const light = c.createLinearGradient(0, 0, w * 0.8, h);
    colours.forEach((colour, i) => light.addColorStop(i / (colours.length - 1), colour));
    return light;
  };

  // the paper, and its shadow on the mat
  const page = () => {
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 12 * k);
  };
  for (const [colour, blur, down] of [
    ["rgb(0 0 0 / 0.55)", 34, 16],
    ["rgb(0 0 0 / 0.7)", 7, 3],
  ] as const) {
    ctx.shadowColor = colour;
    ctx.shadowBlur = blur * fine;
    ctx.shadowOffsetY = down * fine;
    ctx.fillStyle = across(ctx, PAPER);
    page();
    ctx.fill();
  }
  ctx.shadowColor = "transparent";
  // the light across it
  ctx.save();
  page();
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, h * 0.1, w, h * 0.72);
  for (const [at, strong] of [
    [0.18, 0],
    [0.3, 0.75],
    [0.36, 0.75],
    [0.37, 0.25],
    [0.44, 0.5],
    [0.56, 0],
  ])
    sheen.addColorStop(at, `rgb(255 255 255 / ${strong})`);
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgb(255 255 255 / 0.9)";
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, w - 1, h - 1, 11.5 * k);
  ctx.stroke();

  // its heading
  const [title, plain] = [fontOf("--font-orbitron"), fontOf("--font-jetbrains")];
  await Promise.all([document.fonts.load(`800 30px ${title}`), document.fonts.load(`500 14px ${plain}`)]).catch(() => {});
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${34 * k}px ${title}`;
  ctx.letterSpacing = `${1.5 * k}px`;
  ctx.fillText("SKILLS", 32 * k, 56 * k);
  ctx.letterSpacing = "0px";
  ctx.textAlign = "right";
  ctx.font = `500 ${Math.max(13, 15 * k)}px ${plain}`;
  ctx.fillText(small, w - 32 * k, 37 * k);
  ctx.fillStyle = FAINT;
  ctx.fillText("peel from a corner", w - 32 * k, 56 * k);

  // the shapes
  const hole = document.createElement("canvas");
  const own = hole.getContext("2d")!;
  for (const { cut, x, y, size } of stickers) {
    const [cw, ch] = [cut.w * size, cut.h * size];
    // the line it's cut along
    ctx.shadowColor = "transparent";
    const line = (grow: number, colour: string) => {
      hole.width = Math.ceil(cw * fine);
      hole.height = Math.ceil(ch * fine);
      own.drawImage(cut.shape, 0, 0, hole.width, hole.height);
      own.globalCompositeOperation = "source-in";
      own.fillStyle = colour;
      own.fillRect(0, 0, hole.width, hole.height);
      for (let a = 0; a < 16; a++) ctx.drawImage(hole, x - cw / 2 + Math.cos((a * Math.PI) / 8) * grow, y - ch / 2 + Math.sin((a * Math.PI) / 8) * grow, cw, ch);
    };
    line(1.5, "#a5a29b");
    // the paper under it, a little lower: the edge's shadow falls in from the top left
    hole.width = Math.ceil(cw * fine);
    hole.height = Math.ceil(ch * fine);
    own.drawImage(cut.shape, 0, 0, hole.width, hole.height);
    own.globalCompositeOperation = "source-atop";
    own.setTransform(fine, 0, 0, fine, (cw / 2 - x) * fine, (ch / 2 - y) * fine);
    own.fillStyle = across(own, UNDER);
    own.fillRect(0, 0, w, h);
    own.setTransform(1, 0, 0, 1, 0, 0);
    const rest = canvasOf(hole.width, hole.height);
    const outside = rest.getContext("2d")!;
    outside.fillRect(0, 0, rest.width, rest.height);
    outside.globalCompositeOperation = "destination-out";
    outside.drawImage(cut.shape, 0, 0, rest.width, rest.height);
    own.shadowColor = "rgb(0 0 0 / 0.55)";
    own.shadowBlur = 5 * fine;
    own.shadowOffsetX = rest.width * 2 + 1.5 * fine;
    own.shadowOffsetY = 2.5 * fine;
    own.drawImage(rest, -rest.width * 2, 0);
    ctx.drawImage(hole, x - cw / 2, y - ch / 2, cw, ch);
  }

  const el = document.createElement("div");
  el.className = "skills-sheet";
  el.append(canvas);
  return el;
}
