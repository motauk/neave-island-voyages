/** Art for Shells & Colours Cove. Flat shapes, no filters, each well under 2 KB. */
import type { Countable, Treasure as TreasureKind } from "../scenes/cove/rounds";

const EDGE = "rgba(58,42,61,.2)";

/** Shell, starfish or flower in any teaching colour. */
export function Treasure({ kind, colour }: { kind: TreasureKind; colour: string }) {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      {kind === "shell" ? (
        <g>
          <path d="M38 78Q50 96 62 78Z" fill={colour} stroke={EDGE} strokeWidth="3" />
          <path d="M50 10Q12 18 10 60Q50 90 90 60Q88 18 50 10Z" fill={colour} stroke={EDGE} strokeWidth="3" />
          <path d="M50 20V74M32 26 39 72M68 26 61 72" stroke="#F4FBF9" strokeWidth="5" strokeLinecap="round" opacity=".75" />
        </g>
      ) : null}
      {kind === "starfish" ? (
        <g>
          <path d="M50 12 60.6 37.4 88 39.6 67.1 57.6 73.5 84.4 50 70 26.5 84.4 32.9 57.6 12 39.6 39.4 37.4Z" fill={colour} stroke={colour} strokeWidth="12" strokeLinejoin="round" />
          <g fill="#F4FBF9" opacity=".8">
            <circle cx="50" cy="32" r="3.5" />
            <circle cx="68" cy="46" r="3.5" />
            <circle cx="61" cy="67" r="3.5" />
            <circle cx="39" cy="67" r="3.5" />
            <circle cx="32" cy="46" r="3.5" />
            <circle cx="50" cy="51" r="5" />
          </g>
        </g>
      ) : null}
      {kind === "flower" ? (
        <g>
          <g fill={colour} stroke={EDGE} strokeWidth="2.5">
            <circle cx="50" cy="24" r="19" />
            <circle cx="74.7" cy="42" r="19" />
            <circle cx="65.3" cy="71" r="19" />
            <circle cx="34.7" cy="71" r="19" />
            <circle cx="25.3" cy="42" r="19" />
          </g>
          <circle cx="50" cy="50" r="15" fill="#FFF6D6" />
          <circle cx="50" cy="50" r="7" fill="#F4FBF9" />
        </g>
      ) : null}
    </svg>
  );
}

/** One of the three sand mounds an object starts under. */
export function SandMound({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 60 44" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 44Q4 12 30 6Q56 12 60 44Z" fill="#E9BE7A" />
      <path d="M4 44Q8 20 30 14Q52 20 56 44Z" fill="#F0CB8C" />
      <path d="M14 30Q20 18 32 17" stroke="#F8E2B4" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Coconut() {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="52" r="40" fill="#8A5A36" />
      <path d="M22 44Q30 20 54 16" stroke="#B07A4A" strokeWidth="7" strokeLinecap="round" fill="none" />
      <g fill="#3A2A3D" opacity=".55">
        <circle cx="42" cy="50" r="5" />
        <circle cx="60" cy="50" r="5" />
        <circle cx="51" cy="65" r="5" />
      </g>
    </svg>
  );
}

export function Pearl() {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="52" r="44" fill="#F4FBF9" opacity=".55" />
      <circle cx="50" cy="52" r="33" fill="#FFF3F5" stroke="#F3B9C8" strokeWidth="4" />
      <path d="M32 44Q36 30 50 27" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle cx="64" cy="66" r="5" fill="#F9D5DE" />
    </svg>
  );
}

export function Countable({ kind }: { kind: Countable }) {
  return kind === "coconut" ? <Coconut /> : <Pearl />;
}

export function Basket({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M22 46Q50 2 78 46" stroke="#8A5A36" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M10 46H90L80 92Q50 100 20 92Z" fill="#B07A4A" />
      <path d="M14 62H86M17 78H83M34 48 37 94M50 48V96M66 48 63 94" stroke="#8A5A36" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      <rect x="6" y="40" width="88" height="12" rx="6" fill="#C9935C" />
    </svg>
  );
}

/** The cove's beach: one curved sweep of sand over the lower half of the screen. Never animates. */
export function Beach({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 390 440" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 52Q80 0 200 30T390 20V440H0Z" fill="#7FD6CC" opacity=".55" />
      <path d="M0 68Q90 18 205 46T390 36V440H0Z" fill="#F6D9A0" />
      <path d="M0 68Q90 18 205 46T390 36" stroke="#F4FBF9" strokeWidth="6" fill="none" opacity=".85" />
      <path d="M0 300Q130 268 250 292T390 280V440H0Z" fill="#E9BE7A" opacity=".5" />
      <g fill="#E9BE7A" opacity=".7">
        <ellipse cx="60" cy="130" rx="16" ry="5" />
        <ellipse cx="318" cy="112" rx="20" ry="5" />
        <ellipse cx="206" cy="370" rx="24" ry="6" />
      </g>
    </svg>
  );
}
