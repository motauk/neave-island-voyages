import { beforeEach, describe, expect, it, vi } from "vitest";
import { PHRASES, spokenText } from "../../src/audio/phrases";
import { pickVoice, REPLACE_GAP_MS, SpeechManager, watchdogMs, type SynthLike, type UtteranceLike } from "../../src/audio/speech";

function setup(opts: { fireEnd?: boolean } = {}) {
  const spoken: UtteranceLike[] = [];
  let cancels = 0;
  const synth: SynthLike = {
    speak: (u) => {
      spoken.push(u);
      if (opts.fireEnd) setTimeout(() => u.onend?.({}), 400);
    },
    cancel: () => {
      cancels++;
    },
    getVoices: () => [
      { lang: "en-US", name: "Samantha", localService: true },
      { lang: "en-GB", name: "Network Brit", localService: false },
      { lang: "en_GB", name: "Daniel", localService: true },
      { lang: "fr-FR", name: "Thomas", localService: true },
    ],
  };
  const changes: boolean[] = [];
  const mgr = new SpeechManager({
    synth,
    makeUtterance: (text) => ({ text, lang: "", rate: 1, pitch: 1, volume: 1, voice: null, onend: null, onerror: null }),
    setTimer: (fn, ms) => setTimeout(fn, ms) as unknown as number,
    clearTimer: (id) => clearTimeout(id),
    onSpeakingChange: (s) => changes.push(s),
  });
  return { mgr, spoken, changes, cancels: () => cancels };
}

describe("speech manager", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("prefers a local en-GB voice, then other English", () => {
    const { mgr } = setup();
    mgr.refreshVoices();
    expect(mgr.voiceName).toBe("Daniel");
    expect(pickVoice([{ lang: "en-US", name: "A" }, { lang: "de-DE", name: "B" }])?.name).toBe("A");
    expect(pickVoice([{ lang: "de-DE", name: "B" }])).toBeNull();
  });

  it("speaks the first line at once inside the unlock gesture, at rate 0.9 and pitch 1.1", () => {
    const { mgr, spoken } = setup();
    mgr.unlock(PHRASES.hello);
    expect(spoken).toHaveLength(1);
    expect(spoken[0]?.rate).toBe(0.9);
    expect(spoken[0]?.pitch).toBe(1.1);
    expect(spoken[0]?.lang).toBe("en_GB");
    expect(mgr.lastSpoken).toBe("Hello Neave!");
  });

  it("replace mode keeps only the latest line", () => {
    const { mgr, spoken } = setup();
    mgr.unlock();
    mgr.say(PHRASES.one);
    mgr.say(PHRASES.two);
    mgr.say(PHRASES.three);
    expect(spoken).toHaveLength(0); // waiting out the gap after cancel
    vi.advanceTimersByTime(REPLACE_GAP_MS);
    expect(spoken.map((u) => u.text)).toEqual(["Three"]);
    expect(mgr.lastSpoken).toBe("Three");
    // A new line during speech cancels the old one and replaces it.
    mgr.say(PHRASES.four);
    vi.advanceTimersByTime(REPLACE_GAP_MS);
    expect(spoken.map((u) => u.text)).toEqual(["Three", "Four"]);
    expect(spoken[0]?.onend).toBeNull();
  });

  it("the watchdog clears a stuck speaking state", () => {
    const { mgr, spoken, changes } = setup({ fireEnd: false });
    mgr.unlock(PHRASES.wellDone);
    expect(mgr.speaking).toBe(true);
    vi.advanceTimersByTime(watchdogMs(spoken[0]!.text) - 1);
    expect(mgr.speaking).toBe(true);
    vi.advanceTimersByTime(2);
    expect(mgr.speaking).toBe(false);
    expect(changes).toEqual([true, false]);
    // And the next line still works.
    mgr.say(PHRASES.one);
    vi.advanceTimersByTime(REPLACE_GAP_MS);
    expect(spoken.at(-1)?.text).toBe("One");
  });

  it("a normal end clears speaking without the watchdog", () => {
    const { mgr, changes } = setup({ fireEnd: true });
    mgr.unlock(PHRASES.wellDone);
    vi.advanceTimersByTime(401);
    expect(mgr.speaking).toBe(false);
    expect(changes).toEqual([true, false]);
  });

  it("cancel drops a pending line, and voice off records but does not speak", () => {
    const { mgr, spoken } = setup();
    mgr.unlock();
    mgr.say(PHRASES.one);
    mgr.cancel();
    vi.advanceTimersByTime(500);
    expect(spoken).toHaveLength(0);
    mgr.setEnabled(false);
    mgr.say(PHRASES.two);
    vi.advanceTimersByTime(500);
    expect(spoken).toHaveLength(0);
    expect(mgr.lastSpoken).toBe("Two");
  });

  it("uses the phonetic override for Neave and Tidey", () => {
    expect(spokenText(PHRASES.hello)).toBe("Hello Neev!");
    expect(spokenText(PHRASES.tideyHello)).toBe("Tie dee says hello!");
    expect(spokenText({ text: "Hello Neave!", say: "Hello Neeeve" })).toBe("Hello Neeeve");
  });

  it("keeps every prompt to five words or fewer", () => {
    for (const p of Object.values(PHRASES)) expect(p.text.split(/\s+/).length).toBeLessThanOrEqual(5);
  });
});
