import { beforeEach, describe, expect, it, vi } from "vitest";

/** A stand in for Safari's audio: permission comes from the test, and the phone can take sound away. */
class FakeParam {
  value = 1;
  setTargetAtTime(v: number) {
    this.value = v;
  }
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  cancelScheduledValues() {}
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  detune = new FakeParam();
  threshold = new FakeParam();
  knee = new FakeParam();
  ratio = new FakeParam();
  attack = new FakeParam();
  release = new FakeParam();
  Q = new FakeParam();
  buffer: unknown = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  onended: (() => void) | null = null;
  started = 0;
  stopped = 0;
  constructor(public context: FakeContext) {}
  connect() {}
  disconnect() {}
  start() {
    this.started++;
  }
  stop() {
    this.stopped++;
  }
}
let allowed = false;
let made: FakeContext[] = [];
class FakeContext extends EventTarget {
  state = "suspended";
  currentTime = 0;
  sampleRate = 44100;
  destination = {};
  resumes = 0;
  sources: FakeNode[] = [];
  gains: FakeNode[] = [];
  constructor() {
    super();
    made.push(this);
  }
  node = () => new FakeNode(this);
  createDynamicsCompressor = this.node;
  createOscillator = this.node;
  createBiquadFilter = this.node;
  createGain = () => {
    const n = this.node();
    this.gains.push(n);
    return n;
  };
  createBufferSource = () => {
    const n = this.node();
    this.sources.push(n);
    return n;
  };
  createBuffer = (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) });
  decodeAudioData = async () => ({ duration: 49 });
  resume() {
    this.resumes++;
    if (!allowed) return new Promise<void>(() => undefined); // Safari leaves it hanging
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
  close() {
    this.state = "closed";
    return Promise.resolve();
  }
}

const flush = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

let doc: EventTarget & { visibilityState: string };
let win: EventTarget;
let nav: { audioSession?: { type: string }; userAgent: string; userActivation?: { isActive: boolean } };
let clock = 0;
const touch = async (name = "touchend") => {
  doc.dispatchEvent(new Event(name));
  await flush();
};

async function load() {
  vi.resetModules();
  const { audio } = await import("../../src/audio/engine");
  const inst = await import("../../src/audio/instruments");
  const music = await import("../../src/audio/music");
  audio.installUnlock();
  return { audio, ...inst, ...music };
}

beforeEach(() => {
  allowed = true;
  made = [];
  clock = 1000;
  doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  win = Object.assign(new EventTarget(), { AudioContext: FakeContext, setTimeout: () => 0, clearTimeout: () => undefined });
  nav = { audioSession: { type: "auto" }, userAgent: "iPhone" };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", win);
  vi.stubGlobal("navigator", nav);
  vi.stubGlobal("performance", { now: () => clock });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })),
  );
});

describe("audio unlock on iPhone", () => {
  it("a touch starts sound, with a silent buffer and a playback session so the silent switch does not mute it", async () => {
    const { audio } = await load();
    expect(audio.state).toBe("locked");
    await touch();
    expect(audio.state).toBe("running");
    expect(nav.audioSession?.type).toBe("playback");
    expect(made[0]!.sources[0]!.started).toBe(1);
  });

  it("does not build a context on a finger down the browser would refuse, and does on the lift", async () => {
    nav.userActivation = { isActive: false };
    const { audio } = await load();
    await touch("touchstart");
    expect(made).toHaveLength(0);
    nav.userActivation.isActive = true;
    await touch("touchend");
    expect(audio.state).toBe("running");
  });

  it.each(["suspended", "interrupted"])("the next touch brings sound back after iOS leaves it %s with the page open", async (state) => {
    const { audio } = await load();
    await touch();
    made[0]!.state = state;
    expect(audio.state).toBe("suspended");
    await touch();
    expect(audio.state).toBe("running");
    expect(made).toHaveLength(1);
  });

  it("rebuilds a context that says running while its clock stands still", async () => {
    const { audio } = await load();
    await touch();
    await touch(); // the clock is noted
    clock += 2000;
    await touch();
    expect(made).toHaveLength(2);
    expect(made[0]!.state).toBe("closed");
    expect(audio.state).toBe("running");
  });

  it("leaves a healthy context alone however often it is touched", async () => {
    await load();
    for (let i = 0; i < 6; i++) {
      await touch();
      clock += 2000;
      if (made[0]) made[0].currentTime += 2;
    }
    expect(made).toHaveLength(1);
    expect(made[0]!.resumes).toBe(1);
  });

  it("waking up never undoes the parent's Sound off", async () => {
    const { audio } = await load();
    audio.setMuted(true);
    await touch();
    const master = made[0]!.gains[0]!;
    expect(master.gain.value).toBe(0);
    doc.visibilityState = "hidden";
    doc.dispatchEvent(new Event("visibilitychange"));
    doc.visibilityState = "visible";
    doc.dispatchEvent(new Event("visibilitychange"));
    await flush();
    expect(audio.state).toBe("running");
    expect(master.gain.value).toBe(0);
    audio.setMuted(false);
    expect(master.gain.value).toBeGreaterThan(0);
  });
});

describe("reef notes", () => {
  it("a note asked for while sound is asleep plays once the same touch has woken it", async () => {
    const { audio, steelDrum } = await load();
    await touch();
    made[0]!.state = "interrupted";
    steelDrum(523.25);
    expect(audio.notesPlayed).toBe(0);
    clock += 80;
    await touch();
    expect(audio.notesPlayed).toBe(1);
    await touch();
    expect(audio.notesPlayed).toBe(1); // and only once
  });

  it("a stale note is dropped, not played late", async () => {
    const { audio, steelDrum } = await load();
    await touch();
    made[0]!.state = "interrupted";
    steelDrum(523.25);
    clock += 5000;
    await touch();
    expect(audio.notesPlayed).toBe(0);
  });
});

describe("island tune", () => {
  const loops = () => made.flatMap((c) => c.sources).filter((s) => s.loop);

  it("starts on the first touch, once, looping inside the file", async () => {
    const { setMusicWanted, isMusicPlaying, LOOP_START, LOOP_LENGTH } = await load();
    setMusicWanted(true);
    expect(isMusicPlaying()).toBe(false);
    await touch();
    await touch();
    expect(isMusicPlaying()).toBe(true);
    expect(loops()).toHaveLength(1);
    expect(loops()[0]!.loopEnd - loops()[0]!.loopStart).toBe(LOOP_LENGTH);
    expect(LOOP_START + LOOP_LENGTH).toBeLessThan(49);
  });

  it("the switch stops and restarts it, pauses with the page, and returns after a rebuild", async () => {
    const { setMusicWanted, isMusicPlaying } = await load();
    setMusicWanted(true);
    await touch();
    setMusicWanted(false);
    expect(isMusicPlaying()).toBe(false);
    expect(loops()[0]!.stopped).toBe(1);
    setMusicWanted(true);
    await flush();
    expect(isMusicPlaying()).toBe(true);
    win.dispatchEvent(new Event("pagehide"));
    expect(isMusicPlaying()).toBe(false);
    win.dispatchEvent(new Event("pageshow"));
    await flush();
    expect(isMusicPlaying()).toBe(true);
    expect(loops()).toHaveLength(2); // same source carried on, not a third
    await touch();
    clock += 2000;
    await touch(); // dead clock: new context
    expect(made).toHaveLength(2);
    expect(isMusicPlaying()).toBe(true);
  });
});
