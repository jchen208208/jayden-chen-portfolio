import { EYE } from "../view";
import { chairModel, CORNER } from "./cubes";
import { AWAY, POST } from "./parts";

/**
 * The chair's model (`cubes.ts`) with its top turned any way round, as it's seen from the
 * top of the page: you're level with row `EYE`, right in front of its post. Not turned,
 * and with no depth, it's the desk's own picture of it.
 */

/** how near and how far off any of it can be */
const [NEAR, FAR] = [500, 740];
/** it's never quite flat, so that what's nearest on it still is */
const LEAST = 0.004;

const CORNERS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec4 own; layout(location=2) in vec4 was;
uniform vec4 part; uniform vec2 turn; uniform float thick;
flat out vec3 colour;
void main() {
  vec3 p = at - vec3(${POST}., ${EYE}., 0.);
  if (was.a < .5) p.xz = vec2(p.x * turn.x - p.z * turn.y, p.z * turn.x + p.x * turn.y);
  float far = ${AWAY}. - p.z * max(thick, ${LEAST});
  vec2 mid = (2. * (vec2(${POST}., ${EYE}.) - part.xy) / part.zw - 1.) * far + 2. * ${AWAY}. * p.xy / part.zw;
  gl_Position = vec4(mid.x, -mid.y, (far * ${NEAR + FAR}. - ${2 * NEAR * FAR}.) / ${FAR - NEAR}., far);
  colour = mix(was.rgb, own.rgb, thick);
}`;
const COLOURS = `#version 300 es
precision mediump float;
flat in vec3 colour; out vec4 on;
void main() { on = vec4(colour, 1.); }`;

/** a part of the desk, in its art pixels */
export type Box = { x: number; y: number; w: number; h: number };

/** a canvas of it over `part` of the desk, `dots` of its own to an art pixel. Nothing, if
 *  there's no drawing it here */
export async function turningChair(part: Box, dots: number) {
  const { corners, index } = await chairModel();
  const el = document.createElement("canvas");
  [el.width, el.height] = [part.w * dots, part.h * dots];
  const gl = el.getContext("webgl2", { antialias: true });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, COLOURS]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, CORNER, 0);
  gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, CORNER, 12);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, CORNER, 16);
  for (const k of [0, 1, 2]) gl.enableVertexAttribArray(k);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  const [turnAt, thickAt] = ["turn", "thick"].map((name) => gl.getUniformLocation(program, name));
  gl.uniform4f(gl.getUniformLocation(program, "part"), part.x, part.y, part.w, part.h);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);

  return {
    el,
    /** whether it can still be drawn: the graphics card can take it back */
    ready: () => !gl.isContextLost(),
    /** turned `by`, with that much of its depth, 0 to 1 */
    turn(by: number, thick: number) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(turnAt, Math.cos(by), Math.sin(by));
      gl.uniform1f(thickAt, thick);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
    },
    remove() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      el.remove();
    },
  };
}
