/** The island friends. Each on a 200 square, simple enough to read as a silhouette at 80 px. */
import type { CreatureId } from "../audio/creatures";
import { Pebble } from "./Pebble";
import { Dolphin } from "./ShapeArt";

const INK = "#3A2A3D";

/** Coral teardrop body, turquoise wing, sun yellow beak. */
export function Parrot() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M82 150L66 198L96 190L106 150Z" fill="#3FB4B8" />
      <path d="M90 174V194M114 174V194" stroke="#FFC94A" strokeWidth="7" strokeLinecap="round" />
      <path className="part-body" d="M100 30Q152 36 152 104Q152 172 100 178Q50 172 50 104Q50 36 100 30Z" fill="#F2705F" />
      <path className="part-wing" d="M56 92Q46 150 96 166Q106 120 82 84Z" fill="#3FB4B8" />
      <path d="M142 74Q176 78 170 104Q150 110 140 96Z" fill="#FFC94A" />
      <g className="part-eyes">
        <circle cx="122" cy="74" r="13" fill="#fff" />
        <circle cx="126" cy="75" r="6.5" fill={INK} />
      </g>
    </svg>
  );
}

/** Big rounded loaf in deep lagoon blue, small eye, three spout droplets. */
export function Whale() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <g className="part-spout" fill="#F4FBF9">
        <circle cx="92" cy="44" r="8" />
        <circle cx="110" cy="26" r="8" />
        <circle cx="128" cy="44" r="8" />
      </g>
      <g className="part-body" fill="#1F7F95">
        <path d="M26 122Q6 96 2 70Q22 74 32 96Q36 72 52 66Q54 98 42 126Z" />
        <path d="M22 124Q22 62 104 62Q190 62 190 126Q190 166 120 168Q50 170 22 124Z" />
      </g>
      <path d="M62 154Q124 176 186 138Q182 166 120 168Q86 169 62 154Z" fill="#BFE9F2" />
      <g className="part-eyes">
        <circle cx="154" cy="112" r="7" fill={INK} />
        <circle cx="156" cy="110" r="2.5" fill="#fff" />
      </g>
      <path d="M150 136Q166 142 180 132" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Coral half circle, two eye stalks, two claws. */
export function Crab() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <g stroke="#D95A4B" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M48 154L24 180M66 164L50 192M152 154L176 180M134 164L150 192" />
        <path d="M54 130L34 104M146 130L166 104M80 96V62M120 96V62" />
      </g>
      <g className="part-claws" fill="#F2705F">
        <path d="M30 116A26 26 0 1 1 52 78L30 92Z" />
        <path d="M170 116A26 26 0 1 0 148 78L170 92Z" />
      </g>
      <path className="part-body" d="M28 152Q28 86 100 86Q172 86 172 152Q100 176 28 152Z" fill="#F2705F" />
      <g className="part-eyes">
        <circle cx="80" cy="54" r="13" fill="#fff" />
        <circle cx="120" cy="54" r="13" fill="#fff" />
        <circle cx="82" cy="55" r="6.5" fill={INK} />
        <circle cx="122" cy="55" r="6.5" fill={INK} />
      </g>
      <path d="M84 134Q100 148 116 134" stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Warm peach pink bean, big ears, curly tail, a small leaf behind one ear. No spots. */
export function Piglet() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path className="part-tail" d="M36 132Q10 130 16 108Q24 94 36 106" stroke="#F2A68C" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M58 70Q34 38 66 30Q82 50 58 70Z" fill="#3F9B6B" />
      <g fill="#F2A68C">
        <rect x="58" y="160" width="22" height="34" rx="10" />
        <rect x="120" y="160" width="22" height="34" rx="10" />
        <path d="M54 100Q40 50 90 76Z" />
        <path d="M146 100Q160 50 110 76Z" />
      </g>
      <ellipse className="part-body" cx="100" cy="126" rx="72" ry="54" fill="#FBC4AE" />
      <ellipse cx="100" cy="136" rx="28" ry="19" fill="#F2A68C" />
      <circle cx="90" cy="136" r="4.5" fill="#C9705A" />
      <circle cx="110" cy="136" r="4.5" fill="#C9705A" />
      <g className="part-eyes" fill={INK}>
        <circle cx="72" cy="108" r="7" />
        <circle cx="128" cy="108" r="7" />
      </g>
    </svg>
  );
}

export function Creature({ id }: { id: CreatureId }) {
  switch (id) {
    case "turtle":
      return <Pebble />;
    case "dolphin":
      return <Dolphin />;
    case "parrot":
      return <Parrot />;
    case "whale":
      return <Whale />;
    case "crab":
      return <Crab />;
    case "piglet":
      return <Piglet />;
  }
}
