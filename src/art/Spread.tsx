/**
 * The painted pages. Every scene has its own spread, composed twice: upright
 * (390 x 844) and sideways (844 x 390), so nothing is ever squashed to fit and
 * the canoe is on the water both ways up.
 *
 * Two still layers per page: <Sea> (sky, hills, water) and <Shore> (shallows,
 * foam, sand and what lies on it). The moving glints sit between them, so they
 * can never drift over the beach. Neither layer ever animates.
 */
import { memo, type ReactNode } from "react";
import type { SceneId } from "../scenes/sceneIds";
import { below, beside, dab, leaf, line, type Pt, rng, smooth, speckle, trace } from "./brush";
import { useSideways } from "./orientation";

interface Page {
  w: number;
  h: number;
  horizon: number;
  sun: Pt;
  sunR: number;
  sky: readonly [string, string, string, string];
  sea: readonly string[];
  /** Where the water ends, left to right. The last sea band runs down past it. */
  shore: readonly Pt[];
  seaTo: number;
}

const DAY = ["#B4E2EE", "#CDEBEE", "#E3F1E6", "#FBF0D6"] as const;
const NOON = ["#A6DCEC", "#C2E8EF", "#DBF0EC", "#F6F2DC"] as const;
const GOLD = ["#F6CFA8", "#F9DCB4", "#FBE6C2", "#FDF0D2"] as const;
const LAGOON = ["#3F9FB0", "#47ABB7", "#52B7BE", "#62C3C3", "#76CFC9", "#8CDACF"] as const;
const COVE = ["#2F9BB2", "#3AAABB", "#4AB9C2", "#5EC7C8", "#78D3CD", "#93DED2"] as const;
const LATE = ["#4E9DA8", "#55A9AF", "#62B5B5", "#76C1BA", "#8FCDBF", "#A8D8C4"] as const;

const PAGES: Record<SceneId, { up: Page; side: Page }> = {
  map: {
    up: { w: 390, h: 844, horizon: 146, sun: [80, 74], sunR: 27, sky: DAY, sea: LAGOON, seaTo: 740, shore: [[-10, 748], [60, 730], [150, 742], [240, 732], [320, 706], [400, 714]] },
    side: { w: 844, h: 390, horizon: 70, sun: [150, 38], sunR: 22, sky: DAY, sea: LAGOON, seaTo: 350, shore: [[-10, 356], [120, 342], [300, 352], [480, 344], [660, 326], [854, 334]] },
  },
  cove: {
    up: { w: 390, h: 844, horizon: 146, sun: [80, 74], sunR: 27, sky: NOON, sea: COVE, seaTo: 460, shore: [[-10, 482], [60, 458], [150, 442], [240, 448], [320, 440], [400, 416]] },
    side: { w: 844, h: 390, horizon: 70, sun: [110, 36], sunR: 22, sky: NOON, sea: COVE, seaTo: 370, shore: [[-10, 384], [90, 362], [205, 334], [290, 282], [346, 200], [410, 122], [530, 92], [690, 86], [854, 92]] },
  },
  shapes: {
    up: { w: 390, h: 844, horizon: 146, sun: [82, 112], sunR: 32, sky: GOLD, sea: LATE, seaTo: 560, shore: [[-10, 568], [70, 560], [160, 550], [250, 558], [330, 552], [400, 534]] },
    side: { w: 844, h: 390, horizon: 70, sun: [140, 50], sunR: 25, sky: GOLD, sea: LATE, seaTo: 370, shore: [[-10, 388], [110, 366], [196, 326], [238, 250], [286, 180], [410, 152], [560, 156], [650, 186], [706, 254], [770, 318], [854, 342]] },
  },
  animals: {
    up: { w: 390, h: 844, horizon: 146, sun: [80, 66], sunR: 26, sky: DAY, sea: LAGOON, seaTo: 480, shore: [[-10, 490], [70, 474], [160, 464], [250, 470], [330, 476], [400, 460]] },
    side: { w: 844, h: 390, horizon: 70, sun: [120, 30], sunR: 20, sky: DAY, sea: LAGOON, seaTo: 370, shore: [[-10, 388], [130, 370], [262, 340], [350, 290], [386, 214], [440, 172], [560, 160], [700, 164], [854, 150]] },
  },
  reef: {
    up: { w: 390, h: 844, horizon: 146, sun: [80, 74], sunR: 27, sky: DAY, sea: LAGOON, seaTo: 300, shore: [[-10, 742], [70, 722], [170, 736], [270, 724], [400, 738]] },
    side: { w: 844, h: 390, horizon: 70, sun: [110, 34], sunR: 21, sky: DAY, sea: LAGOON, seaTo: 170, shore: [[-10, 352], [140, 340], [330, 352], [560, 342], [854, 350]] },
  },
};

const SAND = "#F4D8A4";
const SAND_LIT = "#FAE7C0";
const SAND_SHADE = "#E7C288";
const SAND_WET = "#DDB67D";
const FOAM = "#F4FBF9";

/** A gently uneven line right across the page. */
function across(w: number, y: number, amp: number, seed: number): Pt[] {
  const r = rng(seed);
  const count = Math.round(w / 48);
  return Array.from({ length: count + 3 }, (_, i) => [((i - 1) * w) / count, y + (r() - 0.5) * 2 * amp] as Pt);
}
const sheet = (pts: readonly Pt[], h: number) => `${smooth(pts)}V${h + 10}H-60Z`;

/** Tree tops: a hill line edged with round clumps. */
function canopy(pts: readonly Pt[], clump: number, floor: number): string {
  const p = trace(pts, clump);
  const first = p[0] as Pt;
  let d = `M${first[0].toFixed(1)} ${floor}V${first[1].toFixed(1)}`;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1] as Pt;
    const b = p[i] as Pt;
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * (i % 3 === 1 ? 0.62 : 0.54);
    d += `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  }
  return `${d}V${floor}Z`;
}

function Cloud({ x, y, k = 1, warm = false }: { x: number; y: number; k?: number; warm?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-52 10Q-60-4-42-8Q-38-24-20-20Q-8-36 10-26Q24-34 32-18Q50-20 50-4Q62 2 52 10Q0 15-52 10Z" fill={warm ? "#FFF3DC" : "#FBFDF8"} />
      <path d="M-52 10Q-40 3-24 6Q-10-2 6 4Q24-4 34 3Q46 0 54 3Q58 8 52 10Q0 15-52 10Z" fill={warm ? "#F6D3B2" : "#D3E9EA"} />
    </g>
  );
}

function hills(scene: SceneId, side: boolean, y: number): ReactNode {
  const k = side ? 0.62 : 1;
  const x = (v: number) => (side ? v * 2.16 : v);
  const at = (pts: readonly (readonly [number, number])[]): Pt[] => pts.map(([px, up]) => [x(px), y - up * k]);
  const far = (pts: readonly (readonly [number, number])[], fill: string) => <path d={`${smooth(at(pts))}V${y}Z`} fill={fill} />;
  const trees = (pts: readonly (readonly [number, number])[], fill: string, clump = 9) => <path d={canopy(at(pts), clump, y)} fill={fill} />;
  switch (scene) {
    case "map":
      return (
        <g>
          {far([[-20, 4], [20, 24], [62, 52], [76, 54], [104, 28], [168, 2]], "#A9CFC6")}
          {far([[62, 52], [76, 54], [104, 28], [168, 2], [96, 6], [84, 30]], "#94BFB8")}
          {trees([[-20, 20], [30, 24], [70, 12], [116, 2]], "#7DB594")}
          {trees([[262, 2], [296, 14], [330, 16], [372, 2]], "#93C3A8")}
        </g>
      );
    case "cove":
      return (
        <g>
          {far([[-20, 12], [40, 20], [96, 8], [130, 1]], "#A9CFC6")}
          {side ? null : (
            <>
              <path d="M226 150Q246 128 262 104Q300 70 410 62V172Q330 172 290 164Q250 160 226 150Z" fill="#D9B48A" />
              <path d="M262 104Q300 70 410 62V130Q360 122 338 134Q316 112 300 128Q282 108 262 104Z" fill="#6FAE86" />
              <path d={canopy([[258, 108], [290, 84], [334, 68], [400, 60]], 12, 114)} fill="#6FAE86" />
              <path d={dab(300, 92, 44, 5, -0.5) + dab(352, 76, 54, 5, -0.25)} fill="#93C79C" />
              <path d={dab(262, 138, 26, 3, -1.1) + dab(292, 148, 30, 3, -1.3) + dab(330, 152, 26, 3, -1.2) + dab(366, 150, 30, 3, -1.4)} fill="#BD9169" />
              <path d={dab(300, 170, 150, 4)} fill={FOAM} />
            </>
          )}
        </g>
      );
    case "shapes":
      return (
        <g>
          {far([[150, 1], [206, 22], [250, 18], [300, 42], [326, 44], [370, 20], [410, 14]], "#D9BC9E")}
          {trees([[250, 2], [310, 14], [360, 22], [410, 20]], "#A3AE8A")}
          {trees([[-20, 12], [20, 10], [46, 2]], "#A3AE8A")}
        </g>
      );
    case "animals":
      return (
        <g>
          {far([[-20, 30], [40, 56], [96, 40], [170, 62], [236, 38], [320, 58], [410, 40]], "#A7D0BC")}
          {trees([[-20, 34], [40, 38], [100, 22], [176, 36], [250, 20], [320, 34], [410, 28]], "#83BC98", 13)}
          {trees([[-20, 18], [60, 14], [130, 20], [210, 8], [290, 16], [410, 12]], "#66A884", 10)}
          <path d={dab(x(195), y - 1, x(420), 5)} fill={SAND_LIT} />
        </g>
      );
    case "reef":
      return (
        <g>
          {trees([[250, 2], [290, 16], [330, 22], [400, 12]], "#93C3A8")}
          {far([[-20, 10], [30, 18], [80, 10], [120, 1]], "#A9CFC6")}
        </g>
      );
  }
}

/** Painted water: bands that pale towards the shore, with dry dabs that grow as they come closer. */
function water(p: Page, seed: number): ReactNode[] {
  const span = p.seaTo - p.horizon;
  const steps = [0, 0.07, 0.19, 0.36, 0.58, 0.82];
  const r = rng(seed);
  const out: ReactNode[] = [];
  steps.forEach((s, i) => {
    const y = p.horizon + span * s;
    const next = p.horizon + span * (steps[i + 1] ?? 1.02);
    out.push(<path key={`b${i}`} d={i ? sheet(across(p.w, y, 1 + s * 9, seed + i), p.h) : `M0 ${y}H${p.w}V${p.h}H0Z`} fill={p.sea[i]} />);
    let lit = "";
    let deep = "";
    const each = Math.round((p.w / 390) * (5 - i * 0.4) + 2);
    for (let k = 0; k < each; k++) {
      const len = (16 + s * 46) * (0.6 + r() * 0.9);
      const one = dab(r() * p.w, y + 3 + (0.12 + r() * 0.76) * (next - y), len, 1 + s * 3, 0, -s * 3);
      if (k % 2) lit += one;
      else deep += one;
    }
    out.push(<path key={`l${i}`} d={lit} fill={p.sea[Math.min(5, i + 1)]} opacity=".85" />);
    out.push(<path key={`d${i}`} d={deep} fill={p.sea[Math.max(0, i - 1)]} opacity=".55" />);
  });
  // The sun's path on the water, right under the sun.
  let glint = "";
  for (let k = 0; k < 9; k++) {
    const t = k / 9;
    glint += dab(p.sun[0] + (r() - 0.5) * (14 + t * 22), p.horizon + 4 + t * Math.min(74, span * 0.4), 44 - t * 22 + r() * 8, 1.6);
  }
  out.push(<path key="glint" d={glint} fill="#FFF0C2" opacity=".8" />);
  return out;
}

/** Below the waterline on the reef page: a cutaway, like looking into a rock pool. */
function underwater(p: Page, side: boolean): ReactNode {
  const top = side ? 158 : 290;
  const edge = across(p.w, top, 3, 31);
  const deep = p.h - top;
  return (
    <g>
      <path d={sheet(edge, p.h)} fill="#63C4C6" />
      <path d={sheet(across(p.w, top + deep * 0.18, 8, 41), p.h)} fill="#56B9C0" />
      <path d={sheet(across(p.w, top + deep * 0.42, 10, 43), p.h)} fill="#4AADB8" />
      {/* Sunbeams, leaning away from the sun. */}
      <g fill="#A9E4DC" opacity=".28">
        <path d={side ? "M300 162L356 162L470 390H372Z" : "M96 296L142 296L246 700H150Z"} />
        <path d={side ? "M430 162L456 162L590 390H544Z" : "M196 296L216 296L330 660H290Z"} />
      </g>
      <path d={`${smooth(edge)}${line(edge.map(([x, y], i) => [x, y + 5 + (i % 2) * 3] as Pt).reverse()).replace("M", "L")}Z`} fill={FOAM} />
      {/* Far coral, two tones quieter than the shells. */}
      <g fill="#3F9FAE">
        {side ? (
          <path d="M20 390Q22 330 46 326Q50 296 74 304Q92 280 108 312Q132 310 130 344Q150 350 150 390ZM690 390Q700 320 730 326Q742 290 768 306Q800 300 800 340Q830 350 844 390Z" />
        ) : (
          <path d="M-10 700V560Q14 548 22 572Q44 566 44 596Q66 604 60 636Q80 660 76 720ZM400 700V520Q376 516 372 544Q350 540 352 570Q328 580 338 616Q318 640 326 720Z" />
        )}
      </g>
      {(side ? [[150, 246, 1], [206, 272, 0.8], [96, 284, 0.7], [790, 232, 0.8]] : [[300, 376, 1], [342, 402, 0.75], [62, 410, 0.85]]).map(([fx, fy, fk], i) => (
        <g key={i} transform={`translate(${fx} ${fy}) scale(${i % 2 ? -(fk as number) : fk} ${fk})`}>
          <path d="M-12 0L-25-9Q-21 0-25 9Z" fill="#E9C08F" />
          <path d="M-15 0Q-2-13 16 0Q-2 13-15 0Z" fill="#F7DDB0" />
          <path d="M-15 0Q0 6 16 0Q-2 13-15 0Z" fill="#E9C08F" />
          <circle cx="8" cy="-2" r="1.7" fill="#3A2A3D" />
        </g>
      ))}
    </g>
  );
}

function SeaArt({ scene, side }: { scene: SceneId; side: boolean }) {
  const p = PAGES[scene][side ? "side" : "up"];
  const seed = 11 + scene.length * 17 + (side ? 5 : 0);
  const y = p.horizon;
  const warm = scene === "shapes";
  // The page stretches a little to fill other phones. The sun is always round.
  const round = Math.min(1.5, Math.max(0.7, (window.innerWidth / p.w) * (p.h / window.innerHeight)));
  return (
    <svg className="bg" viewBox={`0 0 ${p.w} ${p.h}`} preserveAspectRatio="none" aria-hidden="true">
      <rect width={p.w} height={y + 2} fill={p.sky[0]} />
      {[0.34, 0.6, 0.82].map((s, i) => (
        <path key={s} d={sheet(across(p.w, y * s, 4, seed + 60 + i), y - 8)} fill={p.sky[i + 1]} />
      ))}
      <g transform={`translate(${p.sun[0]} ${p.sun[1]}) scale(1 ${round.toFixed(3)})`}>
        <circle r={p.sunR} fill="#FFC94A" />
        <path d={dab(p.sunR * -0.3, p.sunR * -0.42, p.sunR * 0.95, p.sunR * 0.22, -0.62, -4)} fill="#FFE39A" />
      </g>
      <Cloud x={side ? 330 : 208} y={side ? 34 : 60} k={side ? 0.8 : 0.72} warm={warm} />
      {scene === "cove" || scene === "animals" ? null : <Cloud x={side ? 640 : 322} y={side ? 46 : 112} k={side ? 0.62 : 0.5} warm={warm} />}
      {hills(scene, side, y + 1)}
      {water(p, seed)}
      {scene === "cove" && !side ? hills("cove", side, y + 1) : null}
      {scene === "reef" ? underwater(p, side) : null}
    </svg>
  );
}

/** A tuft of beach grass. */
function Tuft({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={dab(6, 1, 46, 5)} fill={SAND_WET} />
      <path d={leaf(0, 0, -2.3, 30, 4, -5) + leaf(4, 0, -1.2, 34, 4, 5) + leaf(8, 0, -0.65, 26, 4, 6)} fill="#5E9E72" />
      <path d={leaf(2, 0, -1.75, 38, 4, -3) + leaf(6, 0, -0.95, 30, 3.5, 6)} fill="#83BB82" />
    </g>
  );
}

function Pebbles({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={dab(6, 8, 52, 5)} fill={SAND_WET} />
      <path d="M-14 6Q-14-6 0-6Q14-5 13 6Q0 10-14 6Z" fill="#C9B8A8" />
      <path d="M-12 1Q-9-6 0-6Q9-5 11 0Q0-4-12 1Z" fill="#E6DACB" />
      <path d="M14 8Q14 0 23 0Q32 1 31 8Q22 11 14 8Z" fill="#B7A698" />
      <path d="M15 4Q18 0 23 0Q28 1 30 4Q22 2 15 4Z" fill="#DACBBB" />
    </g>
  );
}

/** Neave's footprints, coming up from the canoe. */
function Footprints({ from, to, count }: { from: Pt; to: Pt; count: number }) {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  return (
    <g fill={SAND_WET} opacity=".75">
      {Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const off = i % 2 ? 6 : -6;
        const x = from[0] + (to[0] - from[0]) * t - Math.sin(a) * off;
        const y = from[1] + (to[1] - from[1]) * t + Math.cos(a) * off;
        return <path key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(0)}) scale(${(0.75 + t * 0.35).toFixed(2)})`} d="M-7 0Q-7-4-2-3.4Q3-4.6 6-3Q8 0 6 3Q2 4-2 2.8Q-7 4-7 0ZM8.6-3a1.5 1.5 0 1 0 .1 0ZM9.6 0a1.3 1.3 0 1 0 .1 0ZM8.8 2.8a1.1 1.1 0 1 0 .1 0Z" />;
      })}
    </g>
  );
}

function props(scene: SceneId, side: boolean): ReactNode {
  if (side) {
    switch (scene) {
      case "map":
        return <Tuft x={600} y={362} k={0.8} />;
      case "cove":
        return (
          <g>
            <Footprints from={[372, 218]} to={[520, 330]} count={8} />
            <Tuft x={790} y={250} />
            <Pebbles x={640} y={348} />
          </g>
        );
      case "shapes":
        return (
          <g>
            <Footprints from={[262, 292]} to={[430, 330]} count={7} />
            <Tuft x={610} y={262} k={0.9} />
            <Pebbles x={560} y={346} />
          </g>
        );
      case "animals":
        return (
          <g>
            <Footprints from={[400, 292]} to={[560, 334]} count={7} />
            <Tuft x={774} y={262} />
            <Pebbles x={690} y={344} />
          </g>
        );
      case "reef":
        return null;
    }
  }
  switch (scene) {
    case "map":
      return <Pebbles x={196} y={800} k={0.9} />;
    case "cove":
      return (
        <g>
          <Footprints from={[206, 716]} to={[330, 800]} count={7} />
          <Tuft x={344} y={734} />
        </g>
      );
    case "shapes":
      return (
        <g>
          <Footprints from={[150, 724]} to={[290, 806]} count={8} />
          <Tuft x={340} y={742} />
        </g>
      );
    case "animals":
      return (
        <g>
          <Footprints from={[150, 672]} to={[262, 790]} count={8} />
          <Tuft x={338} y={698} />
          <Pebbles x={318} y={798} />
        </g>
      );
    case "reef":
      return null;
  }
}

/** The sea floor: rock the shells sit on, sand, and coral at the edges. */
function ReefFloor({ p, side }: { p: Page; side: boolean }) {
  const s = trace(p.shore);
  const coral = (x: number, y: number, k: number, fill: string, lit: string) => (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-8 4Q-6-26-26-38Q-34-52-24-54Q-14-50-8-36Q-10-62-2-74Q8-78 8-64Q4-48 8-34Q14-54 28-56Q38-54 32-44Q12-30 10 4Z" fill={fill} />
      <path d="M-7 0Q-5-26-24-42Q-28-52-24-54Q-12-44-4-28Q-6-60-2-74Q2-50 2-26Q0-10-1 2Z" fill={lit} />
    </g>
  );
  return (
    <g>
      <path d={below(s, p.w, p.h)} fill={SAND} />
      <path d={below(beside(s, 34, 8, 5), p.w, p.h)} fill={SAND_SHADE} />
      <path d={speckle(17, side ? 60 : 44, (r) => [r() * p.w, p.h - r() * (side ? 26 : 84)])} fill={SAND_WET} />
      {side ? (
        <g>
          {coral(58, 366, 0.9, "#D98F84", "#EDB0A2")}
          {coral(250, 372, 0.72, "#C7A86F", "#E2C88F")}
          {coral(794, 368, 1, "#D98F84", "#EDB0A2")}
          <Pebbles x={150} y={370} k={0.8} />
        </g>
      ) : (
        <g>
          {coral(348, 762, 1.15, "#D98F84", "#EDB0A2")}
          {coral(296, 782, 0.72, "#C7A86F", "#E2C88F")}
          <Pebbles x={196} y={800} />
        </g>
      )}
    </g>
  );
}

function ShoreArt({ scene, side }: { scene: SceneId; side: boolean }) {
  const p = PAGES[scene][side ? "side" : "up"];
  const { w, h } = p;
  const frame = { className: "shore", viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "none", "aria-hidden": true } as const;
  const s = trace(p.shore);
  const seed = scene.length * 7;
  const grain = (from: number, to: number) => (r: () => number) => {
    const at = s[Math.floor(r() * (s.length - 1))] as Pt;
    const deep = from + r() * (to - from);
    return [at[0] + (side ? deep * 0.5 : 0), Math.min(h - 4, at[1] + deep)] as Pt;
  };
  return (
    <svg {...frame}>
      <path d={below(beside(s, -30, 5, seed), w, h)} fill={p.sea[5]} opacity=".7" />
      <path d={below(beside(s, -15, 4, seed + 3), w, h)} fill="#B5E8DA" />
      <path d={below(beside(s, -5, 3.4, seed + 9), w, h)} fill={FOAM} />
      <path d={below(beside(s, 1, 1.6, seed + 9), w, h)} fill={SAND_WET} />
      <g className={`${scene}-beach`}>
        <path d={below(beside(s, 8, 2, seed + 1), w, h)} fill={SAND} />
        <path d={line(beside(s, 22, 5, seed + 2)) + line(beside(s, 50, 9, seed + 4).reverse()).replace("M", "L") + "Z"} fill={SAND_LIT} />
        <path d={side ? `M-10 ${h - 22}Q${w * 0.22} ${h - 42} ${w * 0.46} ${h - 30}T${w + 10} ${h - 52}V${h + 10}H-10Z` : `M-10 ${h - 92}Q110 ${h - 128} 226 ${h - 104}T400 ${h - 116}V${h + 10}H-10Z`} fill={SAND_SHADE} />
        <path d={side ? dab(w * 0.7, h - 44, 230, 5, -0.04) : dab(92, h - 108, 150, 6, -0.05) + dab(300, h - 60, 120, 5, 0.05)} fill={SAND} />
        <path d={speckle(seed + 23, side ? 90 : 80, grain(26, side ? 150 : 330))} fill={SAND_WET} opacity=".7" />
      </g>
      {props(scene, side)}
    </svg>
  );
}

export const Sea = memo(function Sea({ scene }: { scene: SceneId }) {
  return <SeaArt scene={scene} side={useSideways()} />;
});

export const Shore = memo(function Shore({ scene }: { scene: SceneId }) {
  const side = useSideways();
  // The reef's floor is drawn by its own scene, in front of the rock the shells sit on.
  return scene === "reef" ? null : <ShoreArt scene={scene} side={side} />;
});

export const SeaFloor = memo(function SeaFloor() {
  const side = useSideways();
  const p = PAGES.reef[side ? "side" : "up"];
  return (
    <svg className="reef-floor" viewBox={`0 0 ${p.w} ${p.h}`} preserveAspectRatio="none" aria-hidden="true">
      <ReefFloor p={p} side={side} />
    </svg>
  );
});
