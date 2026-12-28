import { PLACES, photoOf } from "@/lib/site";

/** the places I've been, with their photos */
export const STOPS = PLACES.stops.map((stop) => ({ ...stop, ...photoOf(stop.photo) }));
