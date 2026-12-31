/**
 * Just enough WebGL to draw the desk's room as a solid one in pixels (`solid.ts`), in
 * three goes. Each thing's drawn by itself, `FINE` times too big, on a sheet they share.
 * Then that's brought down to the desk's own pixels, one colour to each. And then each
 * goes where it is on the page.
 *
 * So a thing's pixels are its own and go with it, however smoothly it does: only what
 * it looks like from there goes from one to the next.
 */

import { DESK_GREYS } from "../pixel/palette";
import { parse } from "../sections/passage/stage";
import { EYE, type Eye } from "./camera";

/** numbers to a corner: where it is while it's flat, how much further out it comes
 *  than that, how far it goes down to stand on the floor, where on the sheet its
 *  colour is, and how light. -1: all of it, and with an outline round what it's part of */
export const EACH = 8;
/** how many times too big things are first drawn */
const FINE = 3;

/** how near something can be and still be seen, about */
const NEAR = 80.4;
/** how solid what's to have an outline is, till it does */
const OUTLINED = 0.98;
/** a colour of the desk's, for a shader */
const inked = (letter: "a" | "b") => `vec4(${parse(DESK_GREYS[letter]).map((v) => (v / 255).toFixed(5))}, 1.)`;

const CORNERS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec2 comes; layout(location=2) in vec3 on;
uniform vec4 eye; uniform vec3 lens; uniform vec4 view; uniform vec2 much; uniform vec4 turn;
out vec2 uv; out float light;
void main() {
  vec2 off = vec2(at.x - turn.x, at.z + comes.x - turn.y);
  float x = turn.x + off.x * turn.z - off.y * turn.w;
  float z = at.z + much.x * (turn.y + off.y * turn.z + off.x * turn.w - at.z);
  vec2 d = vec2(x - eye.x, z - eye.y);
  float across = d.x * eye.z + d.y * eye.w, far = d.x * eye.w - d.y * eye.z;
  float down = at.y + comes.y * much.y - ${EYE}.;
  gl_Position = vec4(
    (2. * (lens.y - view.x) / view.z - 1.) * far + 2. * lens.x * across / view.z,
    (1. - 2. * (lens.z - view.y) / view.w) * far - 2. * lens.x * down / view.w,
    far * 1.01 - ${NEAR}, far);
  uv = on.xy; light = on.z;
}`;
const COLOURS = `#version 300 es
precision highp float;
in vec2 uv; in float light; uniform sampler2D sheet; uniform float shows; uniform bool bare; out vec4 colour;
void main() {
  colour = texelFetch(sheet, ivec2(floor(uv)), 0) * vec4(vec3(abs(light)), light < 0. ? ${OUTLINED} : 1.) * shows;
  if (bare && colour.a == 0.) discard;
}`;

const ALL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
/** the colour there's most of under a pixel. But a line that's only a pixel wide has to
 *  stay one: where some of it's in this and some in the next, it goes in whichever
 *  there's more of it in, and never both or neither. Unless that'd be instead of the
 *  most there is of something else. And then what's to have an outline gets it, as all
 *  the desk's things have: pale along its left and its top, dim along the rest */
const FEWER = `#version 300 es
precision highp float;
uniform sampler2D fine; uniform highp sampler2D deep; out vec4 colour;
const int N = ${FINE}, MANY = N * N;
// (nothing there, and a hole that's seen through, are neither of them a colour)
vec4 one(ivec2 p) {
  vec4 c = texelFetch(fine, p, 0);
  return c.a > 0. ? c : vec4(0., 0., 0., texelFetch(deep, p, 0).r < 1. ? -.5 : -1.);
}
bool same(vec4 a, vec4 b) { vec4 d = abs(a - b); return max(max(d.r, d.g), max(d.b, d.a)) < .012; }
int much(vec4 c, ivec2 px) {
  int n = 0;
  for (int i = 0; i < MANY; i++) if (same(c, one(px * N + ivec2(i % N, i / N)))) n++;
  return n;
}
bool none(ivec2 px) { return much(vec4(0., 0., 0., -1.), px) * 2 >= MANY; }
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  vec4 c[MANY];
  bool all = true;
  for (int i = 0; i < MANY; i++) {
    c[i] = one(px * N + ivec2(i % N, i / N));
    all = all && c[i] == c[0];
  }
  if (all && c[0].a == -1.) discard;
  int most = all ? MANY : 0, best = 0;
  int count[MANY];
  // (most are all the one colour)
  for (int i = 0; i < MANY && !all; i++) {
    count[i] = 0;
    bool had = false;
    for (int j = 0; j < i; j++) if (same(c[i], c[j])) { had = true; break; }
    if (had) continue;
    for (int j = i; j < MANY; j++) if (same(c[i], c[j])) count[i]++;
    if (count[i] >= most) { most = count[i]; best = i; }
  }
  if (most < MANY) {
    int line = -1, wide = MANY / 4;
    for (int i = 0; i < MANY; i++) {
      if (i == best || count[i] < wide || c[i].a < 0.) continue;
      // which of its edges it's cut off by
      bvec4 cut = bvec4(false);
      for (int k = 0; k < N; k++) {
        cut.x = cut.x || same(c[i], c[k * N]);
        cut.y = cut.y || same(c[i], c[k * N + N - 1]);
        cut.z = cut.z || same(c[i], c[k]);
        cut.w = cut.w || same(c[i], c[MANY - N + k]);
      }
      int mine = count[i];
      // and so which way it goes, and not to look for more of it along there
      bvec2 along = bvec2(cut.x && cut.y, cut.z && cut.w);
      if (along.x) cut.xy = bvec2(false);
      if (along.y) cut.zw = bvec2(false);
      bool spare = false;
      if (!along.x || along.y) spare = much(c[best], px - ivec2(1, 0)) >= most || much(c[best], px + ivec2(1, 0)) >= most;
      if (!spare && (!along.y || along.x)) spare = much(c[best], px - ivec2(0, 1)) >= most || much(c[best], px + ivec2(0, 1)) >= most;
      if (!spare) continue;
      if (cut.x && much(c[i], px - ivec2(1, 0)) >= mine) continue;
      if (cut.y && much(c[i], px + ivec2(1, 0)) > mine) continue;
      if (cut.z && much(c[i], px - ivec2(0, 1)) >= mine) continue;
      if (cut.w && much(c[i], px + ivec2(0, 1)) > mine) continue;
      line = i;
      wide = mine + 1;
    }
    if (line >= 0) best = line;
  }
  // (as far as any of it is: what's standing on something isn't cut off by it)
  float d = 0.;
  for (int i = 0; i < MANY; i++) if (same(c[best], c[i])) d = max(d, texelFetch(deep, px * N + ivec2(i % N, i / N), 0).r);
  colour = max(c[best], 0.);
  if (colour.a > .9 && colour.a < .99) {
    colour.a = 1.;
    if (none(px - ivec2(1, 0)) || none(px + ivec2(0, 1))) colour = ${inked("a")};
    else if (none(px + ivec2(1, 0)) || none(px - ivec2(0, 1))) colour = ${inked("b")};
  }
  gl_FragDepth = d;
}`;

const PLACED = `#version 300 es
uniform vec4 to; uniform vec4 from; uniform vec4 view; out vec2 p;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  p = from.xy + vec2(c.x, 1. - c.y) * from.zw;
  vec2 at = (to.xy + c * to.zw - view.xy) / view.zw;
  gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
}`;
/** each pixel with its edges as smooth as the screen can show them wherever it's got to */
const SMOOTH = `#version 300 es
precision highp float;
in vec2 p; uniform sampler2D pixels; uniform highp sampler2D deep; uniform bool holes; uniform float nearer; out vec4 colour;
void main() {
  vec2 seam = floor(p + .5), q = seam + clamp((p - seam) / max(fwidth(p), 1e-4), -.5, .5) - .5;
  ivec2 at = ivec2(floor(q));
  vec2 f = q - floor(q);
  colour = vec4(0.);
  float d = 1., hole = 0.;
  for (int i = 0; i < 4; i++) {
    ivec2 by = ivec2(i & 1, i >> 1);
    float part = (by.x == 1 ? f.x : 1. - f.x) * (by.y == 1 ? f.y : 1. - f.y);
    if (part < .004) continue;
    vec4 c = texelFetch(pixels, at + by, 0);
    float far = texelFetch(deep, at + by, 0).r;
    colour += c * part;
    if (c.a == 0. && far < 1.) hole += part;
    d = min(d, far);
  }
  if (holes) colour = vec4(0., 0., 0., hole);
  if (colour.a < .004) discard;
  gl_FragDepth = d - nearer;
}`;

export type How = {
  /** how much of its depth everything has, and how far it's come down to the one
   *  floor: 0 to 1 */
  thick: number;
  level: number;
};
export type Box = { x: number; y: number; w: number; h: number };

export function begin(el: HTMLCanvasElement) {
  // (a computer that'd have to do it all without a graphics card is better off
  // without it, but it's what there is to try it out with)
  const gl = el.getContext("webgl2", { alpha: true, antialias: false, depth: true, failIfMajorPerformanceCaveat: process.env.NODE_ENV === "production" });
  if (!gl) return null;
  const programOf = (corners: string, colours: string, ...names: string[]) => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, colours]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return { program, at: names.map((name) => gl.getUniformLocation(program, name)) };
  };
  const drawn = programOf(CORNERS, COLOURS, "eye", "lens", "view", "much", "turn", "shows", "bare");
  const fewer = programOf(ALL, FEWER, "fine", "deep");
  const placed = programOf(PLACED, SMOOTH, "to", "from", "view", "holes", "nearer", "pixels", "deep");
  if (!drawn || !fewer || !placed) return null;
  const [eye, lens, view, much, turn, shows, bare] = drawn.at;
  const [to, from, seen, holes, nearer] = placed.at;
  for (const { program, at } of [fewer, placed]) {
    gl.useProgram(program);
    gl.uniform1i(at[at.length - 2], 0);
    gl.uniform1i(at[at.length - 1], 1);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const none = gl.createVertexArray();

  const texture = (w: number, h: number, pixels: Uint8Array | null, deep = false) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return made;
  };
  /** a sheet to draw on, and how far off what's drawn is */
  const board = (w: number, h: number) => {
    const [colour, deep] = [texture(w, h, null), texture(w, h, null, true)];
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colour, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, deep, 0);
    return {
      on() {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.viewport(0, 0, w, h);
      },
      use() {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, deep);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, colour);
      },
    };
  };
  gl.clearColor(0, 0, 0, 0);
  const clear = () => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  };

  return {
    gl,
    /** corners, kept: as they are for good, or till they're filled again */
    corners(data: Float32Array | number) {
      const vao = gl.createVertexArray();
      const buffer = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data * EACH * 4, gl.DYNAMIC_DRAW);
      else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [i, many, from] of [[0, 3, 0], [1, 2, 3], [2, 3, 5]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, many, gl.FLOAT, false, EACH * 4, from * 4);
      }
      return {
        fill(from: Float32Array, many: number) {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, from, 0, many * EACH);
        },
        draw([first, many]: readonly [number, number]) {
          if (!many) return;
          gl.bindVertexArray(vao);
          gl.drawArrays(gl.TRIANGLES, first, many);
        },
      };
    },
    /** a sheet to take colours off */
    sheet(w: number, h: number, pixels: Uint8Array | null) {
      const made = texture(w, h, pixels);
      return {
        use: () => gl.bindTexture(gl.TEXTURE_2D, made),
        paint(x: number, y: number, from: HTMLCanvasElement) {
          gl.bindTexture(gl.TEXTURE_2D, made);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, from);
        },
      };
    },
    /** what the things are each drawn on by themselves, `w` by `h` pixels */
    things(w: number, h: number) {
      const [fine, pixels] = [board(w * FINE, h * FINE), board(w, h)];
      return {
        /** to draw them, all in the first `tall` rows */
        begin(tall: number) {
          gl.useProgram(drawn.program);
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(0, 0, w * FINE, tall * FINE);
          fine.on();
          gl.depthMask(true);
          clear();
        },
        /** the next is `on` there, and `box` of the frame's what's seen of it from `eye` */
        look({ x, z, yaw, at, lens: f }: Eye, on: Box, box: Box, { thick, level }: How) {
          gl.viewport(on.x * FINE, on.y * FINE, on.w * FINE, on.h * FINE);
          gl.uniform4f(eye, x, z, Math.cos(yaw), Math.sin(yaw));
          gl.uniform3f(lens, f, at.x, at.y);
          gl.uniform4f(view, box.x, box.y, box.w, box.h);
          gl.uniform2f(much, thick, level);
        },
        /** they're all there: into pixels */
        done(tall: number) {
          gl.useProgram(fewer.program);
          pixels.on();
          gl.scissor(0, 0, w, tall);
          clear();
          fine.use();
          gl.disable(gl.BLEND);
          gl.depthMask(true);
          gl.depthFunc(gl.ALWAYS);
          gl.bindVertexArray(none);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.depthFunc(gl.LEQUAL);
          gl.disable(gl.SCISSOR_TEST);
        },
        /** to put them on the page, of which there's `box` to see: from the furthest */
        page(box: Box) {
          gl.useProgram(placed.program);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, el.width, el.height);
          clear();
          pixels.use();
          gl.enable(gl.BLEND);
          gl.bindVertexArray(none);
          gl.uniform4f(seen, box.x, box.y, box.w, box.h);
        },
        /** `through`: there are holes in it, that nothing behind it's seen in. `far`: how
         *  far off it is, and `lift` how much nearer than that it counts as */
        put(on: Box, box: Box, { through, far, lift }: { through: boolean; far: number; lift: number }) {
          gl.uniform1f(nearer, (NEAR * lift) / (2 * far * far));
          gl.uniform4f(from, on.x, on.y, on.w, on.h);
          gl.uniform4f(to, box.x, box.y, box.w, box.h);
          for (const only of through ? [true, false] : [false]) {
            gl.uniform1i(holes, +only);
            gl.blendFunc(only ? gl.ZERO : gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        },
      };
    },
    /** what's drawn next is over what's there, and where there's nothing to it it's as if
     *  it weren't. Or else it's instead of it, and that's a hole */
    over(is: boolean) {
      if (is) gl.enable(gl.BLEND);
      else gl.disable(gl.BLEND);
      gl.uniform1i(bare, +is);
    },
    /** how much of what's drawn next there is to see */
    shows(much: number) {
      gl.uniform1f(shows, much);
    },
    /** turns what's drawn next about something upright */
    turned(x: number, z: number, by: number) {
      gl.uniform4f(turn, x, z, Math.cos(by), Math.sin(by));
    },
  };
}
export type Gl = NonNullable<ReturnType<typeof begin>>;
