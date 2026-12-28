import type { Player } from "../../scroll/Pinned";

/** what's drawn for the music: it's also told whether a song's on */
export type MusicPlayer = Player & { playing(on: boolean, id: number | null): void };
