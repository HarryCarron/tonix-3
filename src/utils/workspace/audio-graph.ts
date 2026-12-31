import type { InputNode, ToneAudioNode } from "tone";

export interface AudioGraphEntry {
  input?: ToneAudioNode;
  output?: ToneAudioNode;
}

/**
 * Maps a canvas node's id to its audio input/output, so routing code can
 * address a node's audio without reaching into its component. The registry
 * owns what it's given: `deregister` disposes it.
 */
export class AudioGraph {
  private readonly _entries = new Map<string, AudioGraphEntry>();

  private readonly _master: InputNode;

  constructor(master: InputNode) {
    this._master = master;
  }

  register(id: string, entry: AudioGraphEntry): void {
    if (this._entries.has(id)) {
      throw new Error(`Audio node "${id}" is already registered`);
    }

    this._entries.set(id, entry);
  }

  get(id: string): AudioGraphEntry | undefined {
    return this._entries.get(id);
  }

  /** Default routing until patch cables carry audio. */
  connectToMaster(id: string): void {
    const output = this._entries.get(id)?.output;

    if (!output) {
      throw new Error(`Audio node "${id}" has no registered output`);
    }

    output.connect(this._master);
  }

  deregister(id: string): void {
    const entry = this._entries.get(id);

    if (!entry) {
      return;
    }

    this._entries.delete(id);

    // an effect can expose one node as both its input and its output
    new Set([entry.input, entry.output]).forEach((node) => node?.dispose());
  }
}
