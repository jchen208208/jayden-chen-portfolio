/**
 * The desk speaker's sound, for anything that wants to move to it (the
 * footer's equalizer, `FooterEqualizer`).
 *
 * The speaker's `<audio>` (`SpeakerPopup`) plays Apple's previews, whose CDN
 * allows other sites to read them (`Access-Control-Allow-Origin: *`), so
 * with `crossOrigin="anonymous"` its sound can be measured. That takes
 * routing it through Web Audio — the element, then an analyser, then the
 * speakers — which can only be set up once per element and has to start in
 * a press, or the browser keeps the context suspended and the song goes
 * silent. So it's only done if something has asked for it
 * (`wantSpeakerLevels`), and only from the play press itself
 * (`attachSpeaker`); otherwise the speaker plays just as it always has.
 */

let wanted = false;
let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let attached: HTMLAudioElement | null = null;
let playing = false;
const listeners = new Set<() => void>();

/** ask for the speaker's levels: the next play press hooks them up */
export function wantSpeakerLevels() {
  wanted = true;
}

/** from the play press: route `audio` through an analyser, if it's been
 *  asked for and isn't already, and wake the context. Anything that goes
 *  wrong leaves the song playing as before, just unmeasured. */
export function attachSpeaker(audio: HTMLAudioElement) {
  try {
    if (attached === audio) {
      void ctx?.resume();
      return;
    }
    if (!wanted || attached) return;
    const context = new AudioContext();
    const source = context.createMediaElementSource(audio);
    const node = context.createAnalyser();
    // 2048 gives ~21Hz bins, fine enough to split the bass between columns
    node.fftSize = 2048;
    node.smoothingTimeConstant = 0.72;
    source.connect(node);
    node.connect(context.destination);
    void context.resume();
    ctx = context;
    analyser = node;
    attached = audio;
  } catch {
    // no Web Audio, or the element was taken already: just play
  }
}

/** the analyser, once hooked up */
export const speakerAnalyser = () => analyser;
/** its sample rate, for turning frequencies into bins */
export const speakerSampleRate = () => ctx?.sampleRate ?? 44100;

/** the speaker's `<audio>` reports play and pause here */
export function setSpeakerPlaying(on: boolean) {
  if (on === playing) return;
  playing = on;
  for (const fn of listeners) fn();
}
export const speakerPlaying = () => playing;
export function subscribeSpeaker(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
