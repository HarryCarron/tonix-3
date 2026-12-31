import type { ToneAudioNode } from "tone";
import { describe, expect, it, vi } from "vitest";
import { AudioGraph } from "./audio-graph";

const master = {} as ToneAudioNode;
const createNode = () =>
  ({ connect: vi.fn(), dispose: vi.fn() }) as unknown as ToneAudioNode;

describe("AudioGraph", () => {
  it("returns the registered entry for an id", () => {
    const graph = new AudioGraph(master);
    const entry = { output: createNode() };
    graph.register("synth-1", entry);

    expect(graph.get("synth-1")).toBe(entry);
    expect(graph.get("synth-2")).toBeUndefined();
  });

  it("rejects a duplicate id rather than leaking the first entry", () => {
    const graph = new AudioGraph(master);
    graph.register("synth-1", {});

    expect(() => graph.register("synth-1", {})).toThrow(/already registered/);
  });

  it("connects only the addressed node's output to master", () => {
    const graph = new AudioGraph(master);
    const first = createNode();
    const second = createNode();
    graph.register("synth-1", { output: first });
    graph.register("synth-2", { output: second });

    graph.connectToMaster("synth-1");

    expect(first.connect).toHaveBeenCalledExactlyOnceWith(master);
    expect(second.connect).not.toHaveBeenCalled();
  });

  it("throws when connecting an unknown or output-less node", () => {
    const graph = new AudioGraph(master);
    graph.register("sink-1", { input: createNode() });

    expect(() => graph.connectToMaster("sink-1")).toThrow(/no registered output/);
    expect(() => graph.connectToMaster("nope")).toThrow(/no registered output/);
  });

  it("disposes both ends on deregister and frees the id", () => {
    const graph = new AudioGraph(master);
    const input = createNode();
    const output = createNode();
    graph.register("filter-1", { input, output });

    graph.deregister("filter-1");
    graph.deregister("filter-1");

    expect(input.dispose).toHaveBeenCalledOnce();
    expect(output.dispose).toHaveBeenCalledOnce();
    expect(() => graph.register("filter-1", {})).not.toThrow();
  });

  it("disposes a node shared by input and output once", () => {
    const graph = new AudioGraph(master);
    const node = createNode();
    graph.register("filter-1", { input: node, output: node });

    graph.deregister("filter-1");

    expect(node.dispose).toHaveBeenCalledOnce();
  });
});
