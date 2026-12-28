/** Art for Shells & Colours Cove, plus the ground marks every scene shares. Flat paint, no filters. */
import type { Countable, Treasure as TreasureKind } from "../scenes/cove/rounds";
import { dab, leaf, type Pt, scallop, smooth } from "./brush";

const SHADE = "#3A2A3D";
const LIT = "#FFFDF4";

const SHELL = scallop(50, 86, 66, 7, 1.86);

const arm = (i: number, r: number, off = 0): Pt => {
  const a = -Math.PI / 2 + ((i + off) * Math.PI * 2) / 5;
  return [50 + Math.cos(a) * r, 53 + Math.sin(a) * r];
};
const five = [0, 1, 2, 3, 4];
const STARFISH = smooth(five.flatMap((i) => [arm(i, 44, -0.07), arm(i, 44, 0.07), arm(i, 21, 0.5)]), true);
/** The shaded half of each arm, away from the sun. */
const STAR_SHADE = five.map((i) => leaf(...arm(i, 41, 0.01), Math.PI / 2 + (i * Math.PI * 2) / 5, 38, i === 0 || i > 2 ? -9 : 9)).join("");
const PETALS = five
  .map((i) => {
    const p = (off: number, r: number) => arm(i, r, off).map((v) => v.toFixed(1)).join(" ");
    return `M50 53C${p(-0.42, 20)} ${p(-0.44, 44)} ${p(-0.16, 46)}Q${p(0, 40)} ${p(0.16, 46)}C${p(0.44, 44)} ${p(0.42, 20)} 50 53Z`;
  })
  .join("");
const VEINS = five.map((i) => leaf(...arm(i, 12), -Math.PI / 2 + (i * Math.PI * 2) / 5, 22, 2.4)).join("");

/** Shell, starfish or flower in any teaching colour. The colour itself is always painted first. */
export function Treasure({ kind, colour }: { kind: TreasureKind; colour: string }) {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      {kind === "shell" ? (
        <g>
          <path d={SHELL.outline} fill={colour} />
          <path d={SHELL.grooves} fill={SHADE} opacity=".26" />
          <path d={SHELL.ridges} fill={LIT} opacity=".5" />
          <path d="M32 84Q50 76 68 84Q66 94 50 95Q34 94 32 84Z" fill={colour} />
          <path d="M32 84Q50 76 68 84Q66 94 50 95Q34 94 32 84Z" fill={SHADE} opacity=".2" />
        </g>
      ) : null}
      {kind === "starfish" ? (
        <g>
          <path d={STARFISH} fill={colour} />
          <path d={STAR_SHADE} fill={SHADE} opacity=".16" />
          <g fill={LIT} opacity=".72">
            {five.flatMap((i) => [14, 23, 31].map((r, k) => <circle key={`${i}-${r}`} cx={arm(i, r)[0]} cy={arm(i, r)[1]} r={3 - k * 0.5} />))}
          </g>
        </g>
      ) : null}
      {kind === "flower" ? (
        <g>
          <path d={PETALS} fill={colour} />
          <path d={VEINS} fill={SHADE} opacity=".24" />
          <circle cx="50" cy="53" r="10" fill="#FFF3CC" />
          <circle cx="51" cy="54" r="5.5" fill="#E9BE7A" />
        </g>
      ) : null}
    </svg>
  );
}

/** One of the three sand mounds an object starts under. */
export function SandMound({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 60 44" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 38Q5 17 21 10Q33 5 43 14Q55 24 60 38Q46 44 30 43.500Q12 44 0 38Z" fill="#E6C48D" />
      <path d="M0 38Q5 17 21 10Q33 5 41 13Q48 26 50 40Q30 44 0 38Z" fill="#F3D7A2" />
      <path d="M5 33Q9 18 22 12Q32 8 38 13Q26 17 18 26Q12 33 5 33Z" fill="#FBEAC6" />
    </svg>
  );
}

/** Half a coconut, open side up: the white inside is what makes it a coconut. */
function Coconut() {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M6 42Q50 28 94 42Q96 92 50 95Q4 92 6 42Z" fill="#8A5A36" />
      <path d="M94 42Q96 92 50 95Q34 94 23 87Q70 88 78 42Z" fill="#6B4228" />
      <path d={dab(20, 66, 26, 2.6, 1.25) + dab(34, 76, 26, 2.6, 1.05) + dab(52, 78, 22, 2.4, 1.5)} fill="#B98455" />
      <path d="M6 42Q8 18 50 17T94 42Q92 66 50 67T6 42Z" fill="#B98455" />
      <path d="M12 42Q14 23 50 22T88 42Q86 61 50 62T12 42Z" fill="#FFFBF0" />
      <path d="M25 43Q27 31 50 30T75 43Q73 54 50 55T25 43Z" fill="#DCE9DF" />
      <path d="M29 47Q33 39 52 39T73 47Q68 54 50 55T29 47Z" fill="#F4FBF4" />
    </svg>
  );
}

/** A pearl in its open oyster, so it reads as a thing on the beach and not a bubble. */
function Pearl() {
  const s = scallop(50, 66, 54, 6, 2.1);
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <path d={s.outline} fill="#C9A9B4" />
      <path d={s.grooves} fill="#A98594" />
      <path d="M6 62Q50 44 94 62Q92 92 50 95Q8 92 6 62Z" fill="#A98594" />
      <path d="M12 63Q50 50 88 63Q82 80 50 82Q18 80 12 63Z" fill="#F6DCE0" />
      <circle cx="50" cy="54" r="23" fill="#FFF8F1" />
      <path d="M73 54A23 23 0 0 1 32 68Q58 72 66 38Q73 44 73 54Z" fill="#EFD3D9" />
      <path d={dab(40, 45, 16, 3.4, -0.8, -2)} fill="#fff" />
    </svg>
  );
}

export function Countable({ kind }: { kind: Countable }) {
  return kind === "coconut" ? <Coconut /> : <Pearl />;
}

const WEAVE = [58, 70, 82].map((y, row) => [0, 1, 2, 3, 4, 5].map((i) => dab(18 + i * 13 + (row % 2) * 6 - (i - 2.5) * row * 0.9, y, 11, 3.4, 0, 1)).join("")).join("");

export function Basket({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M20 48Q24 6 50 6T80 48L73 48Q70 15 50 15T27 48Z" fill="#8A5A36" />
      <path d="M8 46Q50 36 92 46Q88 58 50 58T8 46Z" fill="#5F3A24" />
      <path d="M8 46Q50 60 92 46Q92 78 80 91Q50 100 20 91Q8 78 8 46Z" fill="#C08A55" />
      <path d="M92 46Q92 78 80 91Q66 96 52 96Q74 84 74 52Q86 50 92 46Z" fill="#9A6840" />
      <path d={WEAVE} fill="#E3B681" />
      <path d="M6 43Q50 60 94 43Q97 50 92 54Q50 68 8 54Q3 50 6 43Z" fill="#DDAE78" />
      <path d={dab(30, 54, 30, 2, 0.12)} fill="#F2D3A4" />
    </svg>
  );
}

/** What a thing rests on: its shadow in the sand, or the water closing round it. */
export function Ground({ on }: { on: "sand" | "water" }) {
  return (
    <svg className={`ground ground-${on}`} viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
      {on === "sand" ? (
        <path d="M4 12Q14 3 48 3T98 13Q86 22 50 22T4 12Z" fill="#B98A50" opacity=".42" />
      ) : (
        <g>
          <path d="M0 11Q14 4 28 9T56 8T84 9T100 11Q96 24 50 24T0 11Z" fill="var(--wash)" />
          <path d={dab(22, 9, 38, 2.2, 0, -3) + dab(70, 9, 44, 2.2, 0, -3) + dab(48, 17, 30, 1.4)} fill="#F4FBF9" />
        </g>
      )}
    </svg>
  );
}
