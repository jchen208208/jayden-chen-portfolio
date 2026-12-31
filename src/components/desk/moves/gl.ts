/**
 * Just enough WebGL to draw the desk's models (`cubes.ts`) from wherever you are
 * (`camera.ts`).
 */

import { EYE, MIDDLE, type Eye } from "./camera";
import { CORNER } from "./cubes";

/** how near and how far off something can be and still be seen */
const [NEAR, FAR] = [120, 1500];
/** a thing's never quite flat, so that what's nearest on it still is */
const LEAST = 0.004;

const CORNERS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec4 own; layout(location=2) in vec4 was; layout(location=3) in vec2 lit;
uniform vec4 eye; uniform vec3 lens; uniform vec4 view; uniform vec2 much; uniform vec4 thing; uniform vec4 turn; uniform sampler2D live;
flat out vec4 colour;
void main() {
  vec3 p = at;
  if (was.a < .5) {
    vec2 off = p.xz - turn.xy;
    p.xz = turn.xy + vec2(off.x * turn.z - off.y * turn.w, off.y * turn.z + off.x * turn.w);
  }
  float x = ${MIDDLE}. + (p.x - ${MIDDLE}.) * thing.y + thing.w * much.y - eye.x;
  float down = (p.y - ${EYE}.) * thing.y + thing.z * much.y;
  float z = thing.x + (p.z - thing.x) * thing.y * max(much.x, ${LEAST}) - eye.y;
  float across = x * eye.z + z * eye.w, far = x * eye.w - z * eye.z;
  gl_Position = vec4(
    (2. * (lens.y - view.x) / view.z - 1.) * far + 2. * lens.x * across / view.z,
    (1. - 2. * (lens.z - view.y) / view.w) * far - 2. * lens.x * down / view.w,
    (far * ${NEAR + FAR}. - ${2 * NEAR * FAR}.) / ${FAR - NEAR}., far);
  colour = vec4(mix(was.rgb, own.rgb, much.x), 1.) * own.a;
  if (lit.x >= 0.) {
    vec4 on = texelFetch(live, ivec2(lit), 0);
    if (own.a == 0. && on.a == 0.) gl_Position = vec4(2., 2., 2., 1.);
    colour = colour * (1. - on.a) + on;
  }
}`;
const COLOURS = `#version 300 es
precision mediump float;
flat in vec4 colour; out vec4 out_;
void main() { out_ = colour; }`;

/** how much of their depth things have, and how far they've gone down to stand on the
 *  one floor, 0 to 1 */
export type How = { thick: number; level: number };
export type Box = { x: number; y: number; w: number; h: number };

export function begin(el: HTMLCanvasElement) {
  const gl = el.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, COLOURS]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const [eyeAt, lensAt, viewAt, muchAt, thingAt, turnAt] = ["eye", "lens", "view", "much", "thing", "turn"].map((name) => gl.getUniformLocation(program, name));
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const live = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, live);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  for (const which of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, which, gl.NEAREST);

  return {
    gl,
    /** what's lit, a pixel to each of the desk's */
    lights(from: HTMLCanvasElement) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    },
    /** some faces (`cubes.ts`), ready to draw */
    faces({ corners, index }: { corners: ArrayBuffer; index: Uint32Array }) {
      const all = gl.createVertexArray();
      gl.bindVertexArray(all);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, CORNER, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, CORNER, 12);
      gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, CORNER, 16);
      gl.vertexAttribPointer(3, 2, gl.SHORT, false, CORNER, 20);
      for (const k of [0, 1, 2, 3]) gl.enableVertexAttribArray(k);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      return () => {
        gl.bindVertexArray(all);
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
      };
    },
    /** from `eye`, with nothing there yet but a part of the frame */
    look({ x, z, yaw, at, lens }: Eye, part: Box, { thick, level }: How) {
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(eyeAt, x, z, Math.cos(yaw), Math.sin(yaw));
      gl.uniform3f(lensAt, lens, at.x, at.y);
      gl.uniform4f(viewAt, part.x, part.y, part.w, part.h);
      gl.uniform2f(muchAt, thick, level);
    },
    /** what's drawn next is as far out as `flat`, this small, and goes down that far to
     *  stand on something, and that far across */
    thing: (flat: number, small: number, falls: number, aside = 0) => gl.uniform4f(thingAt, flat, small, falls, aside),
    /** and what of it swivels does by that much, round there */
    turned: (x: number, z: number, by: number) => gl.uniform4f(turnAt, x, z, Math.cos(by), Math.sin(by)),
    /** and can be seen through, or can't */
    through(is: boolean) {
      gl.depthMask(!is);
      if (is) gl.enable(gl.BLEND);
      else gl.disable(gl.BLEND);
    },
    lose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
