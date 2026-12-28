import type { SceneKind } from "../chain/links";
import { BakeAlong } from "./BakeAlong";
import { KitchenCounter } from "./KitchenCounter";
import { NextPage } from "./NextPage";

/** The kitchens on trial. */
export const KITCHENS = {
  page: { name: "Next page", screens: 3.6, View: NextPage },
  bake: { name: "Bake along", screens: 3.6, View: BakeAlong },
  counter: { name: "Kitchen counter", screens: 3.6, View: KitchenCounter },
} satisfies Record<string, SceneKind>;
