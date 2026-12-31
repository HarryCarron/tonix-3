import * as Tone from "tone";
import { AudioGraph } from "./audio-graph";

/** `patientLoad` id the app's engine is registered under. */
export const AUDIO_ENGINE_SOURCE = "audioEngine";

/**
 * Owns the audio context, master bus and node routing. Holding a reference
 * only means the engine exists; it can't make sound until `ready`, which
 * needs `start()` to have been called from a user gesture.
 */
export class AudioEngine {
  readonly graph: AudioGraph;

  private readonly _context = Tone.getContext();

  private readonly _master = new Tone.Gain(1).toDestination();

  constructor() {
    this.graph = new AudioGraph(this._master);
  }

  get ready(): boolean {
    return this._context.state === "running";
  }

  /** Resolves once audio is running, whoever resumed the context. */
  whenReady(): Promise<void> {
    if (this.ready) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const check = () => {
        if (this.ready) {
          this._context.off("statechange", check);
          resolve();
        }
      };

      this._context.on("statechange", check);
    });
  }

  // Not memoized: a resume() the browser didn't accept as a gesture can stay
  // pending forever, so a later gesture has to be able to try again.
  async start(): Promise<void> {
    if (!this.ready) {
      await Tone.start();
    }
  }
}
