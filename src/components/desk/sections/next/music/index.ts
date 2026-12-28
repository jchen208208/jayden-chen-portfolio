import type { Join, SceneKind } from "../chain/links";
import { becomes } from "./becomes";
import { Cassette } from "./Cassette";
import { folds } from "./folds";
import { RecordCrate } from "./RecordCrate";

/** The music on trial. */
export const MUSICS = {
  cassette: { name: "Cassette", screens: 2.2, View: Cassette },
  crate: { name: "Record crate", screens: 3, View: RecordCrate },
} satisfies Record<string, SceneKind>;

/** the ways from the places into it */
export const INTO_MUSIC = { becomes, folding: folds } satisfies Record<string, Join>;
