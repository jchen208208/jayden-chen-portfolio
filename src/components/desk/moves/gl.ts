/**
 * Just enough WebGL to draw the desk's room as a solid one (`solid.ts`): corners in,
 * colours off a sheet of art pixels, and each pixel's edge as smooth as the screen
 * can show it wherever it's got to, so that nothing jumps from one to the next.
 */

import { EYE, type Eye } from "./camera";

/** numbers to a corner: where it is while it's flat, how much further out it comes
 *  than that, how far it goes down to stand on the floor, where on the sheet its
 *  colour is, and how light */
export const EACH = 8;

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
    far * 1.01 - 80.4, far);
  uv = on.xy; light = on.z;
}`;
const COLOURS = `#version 300 es
precision highp float;
in vec2 uv; in float light; uniform sampler2D sheet; uniform vec2 size; uniform float shows; out vec4 colour;
vec4 look(vec2 p, vec2 w) { vec2 seam = floor(p + .5); return texture(sheet, (seam + clamp((p - seam) / w, -.5, .5)) / size); }
void main() {
  vec2 dx = dFdx(uv), dy = dFdy(uv), w = max(abs(dx) + abs(dy), 1e-4);
  if (max(w.x, w.y) < 1.) colour = look(uv, w);
  else {
    // more than one of the sheet's pixels to one of the screen's: some of each
    vec2 way = dot(dx, dx) > dot(dy, dy) ? dx : dy, less = max(w * .3, 1e-4);
    colour = (look(uv - way * .375, less) + look(uv - way * .125, less) + look(uv + way * .125, less) + look(uv + way * .375, less)) * .25;
  }
  colour *= vec4(vec3(light), 1.) * shows;
}`;

export type How = {
  /** how much of its depth everything has, and how far it's come down to the one
   *  floor: 0 to 1 */
  thick: number;
  level: number;
};

export function begin(el: HTMLCanvasElement) {
  // (a computer that'd have to do it all without a graphics card is better off
  // without it, but it's what there is to try it out with)
  const gl = el.getContext("webgl2", { alpha: true, antialias: true, depth: true, stencil: true, failIfMajorPerformanceCaveat: process.env.NODE_ENV === "production" });
  if (!gl) return null;
  const make = (type: number, code: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, make(gl.VERTEX_SHADER, CORNERS));
  gl.attachShader(program, make(gl.FRAGMENT_SHADER, COLOURS));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [eye, lens, view, much, turn, size, shows] = ["eye", "lens", "view", "much", "turn", "size", "shows"].map(at);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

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
        draw(first: number, many: number) {
          if (!many) return;
          gl.bindVertexArray(vao);
          gl.drawArrays(gl.TRIANGLES, first, many);
        },
      };
    },
    /** a sheet to take colours off */
    sheet(w: number, h: number, pixels: Uint8Array | null) {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return {
        use() {
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.uniform2f(size, w, h);
        },
        paint(x: number, y: number, from: HTMLCanvasElement) {
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, from);
        },
      };
    },
    /** looks from there, at a part of the frame `box` big */
    look({ x, z, yaw, at: to, lens: f }: Eye, box: { x: number; y: number; w: number; h: number }, { thick, level }: How) {
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform4f(eye, x, z, Math.cos(yaw), Math.sin(yaw));
      gl.uniform3f(lens, f, to.x, to.y);
      gl.uniform4f(view, box.x, box.y, box.w, box.h);
      gl.uniform2f(much, thick, level);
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
