"use client";

import { createContext, type ReactNode } from "react";
import type { Track } from "@/lib/playlist";

/** Development only: hands the speaker's songs (they're asked for on the server,
 *  in the desk's layout) to the music at the end of About. */

export const Songs = createContext<readonly Track[]>([]);

export function SongsProvider({ tracks, children }: { tracks: readonly Track[]; children: ReactNode }) {
  return <Songs.Provider value={tracks}>{children}</Songs.Provider>;
}
