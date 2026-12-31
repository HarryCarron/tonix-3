import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ToneAudioNode } from "tone";
import { AudioEngine } from "./audio-engine";

const { context, start, master } = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    context: {
      state: "suspended",
      listeners,
      on: (_: string, fn: () => void) => listeners.add(fn),
      off: (_: string, fn: () => void) => listeners.delete(fn),
      setState(state: string) {
        this.state = state;
        [...listeners].forEach((fn) => fn());
      },
    },
    start: vi.fn(),
    master: { toDestination: vi.fn() },
  };
});

vi.mock("tone", () => ({
  getContext: () => context,
  start,
  Gain: class {
    constructor() {
      return master;
    }
  },
}));

beforeEach(() => {
  context.state = "suspended";
  context.listeners.clear();
  master.toDestination.mockReset().mockReturnValue(master);
  start.mockReset().mockImplementation(async () => context.setState("running"));
});

describe("AudioEngine", () => {
  it("is constructed with a master bus but not ready", () => {
    const engine = new AudioEngine();

    expect(master.toDestination).toHaveBeenCalledOnce();
    expect(engine.ready).toBe(false);
    expect(start).not.toHaveBeenCalled();
  });

  it("becomes ready on start and doesn't resume again", async () => {
    const engine = new AudioEngine();
    await engine.start();
    await engine.start();

    expect(engine.ready).toBe(true);
    expect(start).toHaveBeenCalledOnce();
  });

  it("retries while an earlier start is still pending", async () => {
    start.mockImplementationOnce(() => new Promise(() => {}));
    const engine = new AudioEngine();
    void engine.start();
    await engine.start();

    expect(engine.ready).toBe(true);
  });

  it("resolves whenReady only once running, then stops listening", async () => {
    const engine = new AudioEngine();
    const onReady = vi.fn();
    const pending = engine.whenReady().then(onReady);

    context.setState("suspended");
    await Promise.resolve();
    expect(onReady).not.toHaveBeenCalled();

    context.setState("running");
    await pending;
    expect(onReady).toHaveBeenCalledOnce();
    expect(context.listeners.size).toBe(0);
    await expect(engine.whenReady()).resolves.toBeUndefined();
  });

  it("routes graph outputs to its master bus", () => {
    const engine = new AudioEngine();
    const output = { connect: vi.fn() };
    engine.graph.register("synth-1", {
      output: output as unknown as ToneAudioNode,
    });
    engine.graph.connectToMaster("synth-1");

    expect(output.connect).toHaveBeenCalledWith(master);
  });
});
