import { existsSync, readdirSync, statSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clipId, PHRASES } from "../../src/audio/phrases";
import { allPhrases } from "../../src/audio/script";
import { type ClipPlayer, REPLACE_GAP_MS, SpeechManager, type UtteranceLike } from "../../src/audio/speech";

const DIR = "public/audio/voice";

describe("recorded lines", () => {
  it("every line the app can say has a recording, and there are no strays", () => {
    const want = [...new Set(allPhrases().map((p) => `${clipId(p)}.mp3`))].sort();
    expect(want).toHaveLength(69);
    expect(readdirSync(DIR).sort()).toEqual(want);
    for (const f of want) expect(statSync(`${DIR}/${f}`).size, f).toBeGreaterThan(3000);
  });

  it("stays small enough to save on a phone", () => {
    const voice = readdirSync(DIR).reduce((sum, f) => sum + statSync(`${DIR}/${f}`).size, 0);
    expect(voice).toBeLessThan(900_000);
    expect(existsSync("public/audio/music/tropical-loop.mp3")).toBe(true);
    expect(statSync("public/audio/music/tropical-loop.mp3").size).toBeLessThan(600_000);
  });

  it("names files by the written line", () => {
    expect(clipId(PHRASES.hello)).toBe("hello-neave");
    expect(clipId(PHRASES.welcome)).toBe("lets-go-sailing");
    expect(clipId({ text: "Where is the crab?" })).toBe("where-is-the-crab");
  });
});

describe("recording first, phone voice as the spare", () => {
  let plays: { text: string; end: () => void; fail: () => void; stopped: boolean }[];
  let spoken: UtteranceLike[];
  let cancels: number;
  let mgr: SpeechManager;
  beforeEach(() => {
    vi.useFakeTimers();
    plays = [];
    spoken = [];
    cancels = 0;
    const clips: ClipPlayer = {
      play(p, end, fail) {
        const rec = { text: p.text, end, fail, stopped: false };
        plays.push(rec);
        return () => {
          rec.stopped = true;
        };
      },
    };
    mgr = new SpeechManager({
      clips,
      synth: { speak: (u) => void spoken.push(u), cancel: () => void cancels++, getVoices: () => [] },
      makeUtterance: (text) => ({ text, lang: "", rate: 1, pitch: 1, volume: 1, voice: null, onend: null, onerror: null }),
      setTimer: (fn, ms) => setTimeout(fn, ms) as unknown as number,
      clearTimer: (id) => clearTimeout(id),
    });
  });

  it("plays the recording and never touches the phone voice", () => {
    mgr.unlock(PHRASES.hello);
    expect(plays.map((p) => p.text)).toEqual(["Hello Neave!"]);
    expect(mgr.speaking).toBe(true);
    plays[0]!.end();
    expect(mgr.speaking).toBe(false);
    mgr.say(PHRASES.one);
    vi.advanceTimersByTime(REPLACE_GAP_MS);
    mgr.say(PHRASES.two);
    expect(plays[1]!.stopped).toBe(true);
    vi.advanceTimersByTime(REPLACE_GAP_MS);
    plays[1]!.end(); // a late callback from the old line changes nothing
    expect(mgr.speaking).toBe(true);
    expect(mgr.source).toBe("clip");
    expect(spoken).toHaveLength(0);
    expect(cancels).toBe(0);
  });

  it("falls back to the phone voice when a recording fails", () => {
    mgr.unlock(PHRASES.hello);
    plays[0]!.fail();
    expect(spoken.map((u) => u.text)).toEqual(["Hello Neev!"]);
    expect(mgr.source).toBe("system");
    expect(mgr.speaking).toBe(true);
  });

  it("does not fall back once a line has been replaced, and Voice off stops the recording", () => {
    mgr.unlock(PHRASES.hello);
    mgr.setEnabled(false);
    expect(plays[0]!.stopped).toBe(true);
    plays[0]!.fail();
    expect(spoken).toHaveLength(0);
    expect(mgr.speaking).toBe(false);
  });
});
