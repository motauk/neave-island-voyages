/**
 * Rhythm of the Reef art: a fan shell that is played like a drum, and the
 * coral step it sits on. Plain fans and bumps, no spirals.
 */
import { dab, scallop } from "./brush";

const FAN = scallop(50, 84, 74, 7, 2.02);

/** One reef shell. The colour is the teaching colour for its note. */
export function ReefShell({ colour, shade }: { colour: string; shade: string }) {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <path d={FAN.outline} fill={shade} transform="translate(2 5)" />
      <path d={FAN.outline} fill={colour} />
      <path d={FAN.grooves} fill={shade} />
      <path d={FAN.ridges} fill="#FFFDF4" opacity=".55" />
      <path d="M28 82Q50 72 72 82Q70 95 50 96Q30 95 28 82Z" fill={shade} />
      <path d={dab(46, 83, 26, 2.4, -0.05, -2)} fill="#FFFDF4" opacity=".5" />
    </svg>
  );
}

/** The step under one shell: a stack of reef rock, quieter than anything you can play. */
export function Perch({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
      <g transform={flip ? "translate(100 0) scale(-1 1)" : undefined}>
        <path d="M6 16Q8 2 30 3Q50-3 72 3Q94 3 95 18Q99 30 90 38Q96 70 94 110Q104 150 100 200H0Q-4 150 7 108Q4 70 11 38Q2 28 6 16Z" fill="#5E93A3" />
        <path d="M6 16Q8 2 30 3Q50-3 60 2Q48 12 52 34Q40 70 46 110Q34 150 38 200H0Q-4 150 7 108Q4 70 11 38Q2 28 6 16Z" fill="#76A9B4" />
        <path d="M6 16Q8 2 30 3Q50-3 72 3Q94 3 95 18Q70 26 50 22T6 16Z" fill="#A6CBCB" />
        <path d={dab(28, 70, 26, 4, 0.2) + dab(24, 132, 30, 4, -0.1)} fill="#A6CBCB" />
        <path d={dab(74, 92, 24, 4, 0.1) + dab(70, 156, 34, 4, 0)} fill="#4D8193" />
      </g>
    </svg>
  );
}
