import { birdbrained } from "./birdbrained";
import { cSpace } from "./cSpace";
import { catapult } from "./catapult";
import { forecast } from "./forecast";
import { minesweeper } from "./minesweeper";
import { orchestrator } from "./orchestrator";
import { rotomshell } from "./rotomshell";
import { sparc } from "./sparc";
import { suplex } from "./suplex";
import type { Thing } from "./thing";
import { ticTacToe } from "./ticTacToe";

/** Each project's own thing (`thing.ts`). */
export const THINGS: Record<string, Thing> = {
  sparc,
  "c-space": cSpace,
  birdbrained,
  suplex,
  "time-series-forecasting": forecast,
  "agentic-tool-orchestrator": orchestrator,
  rotomshell,
  tictactoe: ticTacToe,
  minesweeper,
  catapult,
};
export type { Spot, Thing } from "./thing";
