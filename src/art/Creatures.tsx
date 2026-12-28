/** The island friends. Each on a 200 square, simple enough to read as a silhouette at 80 px. */
import type { CreatureId } from "../audio/creatures";
import { dab, leaf } from "./brush";
import { Pebble } from "./Pebble";
import { Dolphin } from "./ShapeArt";

const INK = "#3A2A3D";

/** Coral teardrop body, turquoise wing, sun yellow beak. */
function Parrot() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d={leaf(84, 142, 2.05, 62, 13) + leaf(94, 146, 1.8, 56, 12)} fill="#247F95" />
      <path d={leaf(76, 136, 2.3, 58, 12)} fill="#F2B63C" />
      <path d="M96 168v22M96 190l-10 4M96 190l9 5M118 168v22M118 190l-9 4M118 190l10 5" stroke="#B9772B" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d={leaf(92, 36, -2.1, 30, 8, -4) + leaf(98, 32, -1.65, 32, 8, -3) + leaf(106, 32, -1.2, 26, 7, 3)} fill="#D9574B" />
      <g className="part-body">
        <path d="M104 24Q156 30 156 88Q158 164 106 178Q58 172 56 106Q56 34 104 24Z" fill="#F2705F" />
        <path d="M156 88Q158 164 106 178Q88 176 76 164Q136 158 140 44Q156 60 156 88Z" fill="#D9574B" />
        <path d="M112 102Q144 100 146 128Q138 160 108 168Q94 136 112 102Z" fill="#FBD9A8" />
        <path d="M108 54Q124 44 142 54Q152 70 142 88Q124 96 108 86Q100 68 108 54Z" fill="#FFF1DC" />
      </g>
      <g className="part-wing">
        <path d="M60 84Q36 134 70 170Q104 148 98 102Q86 76 60 84Z" fill="#2F9FB0" />
        <path d="M60 84Q48 110 52 138Q74 130 82 84Q72 80 60 84Z" fill="#66C6C8" />
        <path d={dab(72, 142, 30, 3, 1.2) + dab(84, 130, 28, 3, 1.25)} fill="#247F95" />
      </g>
      <path d="M144 60Q178 62 176 94Q172 104 164 100Q160 88 142 86Z" fill="#FFC94A" />
      <path d="M142 80Q156 82 164 92Q160 100 150 98Q142 92 142 80Z" fill="#DE9B2C" />
      <g className="part-eyes">
        <circle cx="124" cy="68" r="8.500" fill={INK} />
        <circle cx="127" cy="65" r="3" fill="#fff" />
      </g>
    </svg>
  );
}

/** Big rounded loaf in deep lagoon blue, pale grooved belly, three spout drops. */
function Whale() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <g className="part-spout" fill="#F4FBF9">
        <path d={leaf(118, 52, -2.3, 32, 9, -8) + leaf(120, 52, -0.85, 32, 9, 8) + leaf(119, 48, -1.57, 38, 8)} />
      </g>
      <g className="part-body">
        <path d="M34 124Q2 104 4 74Q8 66 16 70Q32 78 36 92Q40 72 56 64Q64 64 64 72Q62 102 50 124Z" fill="#17647A" />
        <path d="M18 128Q20 58 112 56Q194 60 196 122Q192 170 116 172Q34 170 18 128Z" fill="#2A89A0" />
        <path d="M36 150Q104 168 160 146Q182 138 196 122Q192 170 116 172Q62 170 36 150Z" fill="#CFEBE8" />
        <path d={dab(84, 164, 50, 1.8, 0.02) + dab(136, 160, 60, 1.8, -0.16) + dab(150, 152, 50, 1.6, -0.24)} fill="#9CCBCD" />
        <path d={dab(88, 74, 76, 7, -0.2, -6)} fill="#5DB3C0" />
      </g>
      <path d="M92 142Q96 172 76 184Q68 182 70 172Q74 154 70 142Z" fill="#17647A" />
      <g className="part-eyes">
        <circle cx="154" cy="112" r="7.500" fill={INK} />
        <circle cx="156.500" cy="109" r="2.700" fill="#fff" />
      </g>
      <path d="M150 132Q168 138 186 126" stroke={INK} strokeWidth="4.500" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Coral half round, two eye stalks, two claws. */
function Crab() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M52 150Q30 152 20 178M64 160Q46 168 42 190M148 150Q170 152 180 178M136 160Q154 168 158 190" stroke="#C94F44" strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M50 128Q30 122 30 98M150 128Q170 122 170 98M82 98V66M118 98V66" stroke="#D9574B" strokeWidth="11" strokeLinecap="round" fill="none" />
      <g className="part-claws">
        <path d="M34 108Q2 102 6 68Q12 46 32 42Q38 44 34 54L28 72L46 54Q56 52 58 62Q62 98 34 108Z" fill="#F2705F" />
        <path d="M166 108Q198 102 194 68Q188 46 168 42Q162 44 166 54L172 72L154 54Q144 52 142 62Q138 98 166 108Z" fill="#D9574B" />
      </g>
      <g className="part-body">
        <path d="M24 146Q26 86 100 84Q174 86 176 146Q168 172 100 174T24 146Z" fill="#F2705F" />
        <path d="M176 146Q168 172 100 174Q50 172 32 160Q140 164 146 94Q174 110 176 146Z" fill="#D9574B" />
        <path d={dab(68, 104, 50, 6, -0.42, -5)} fill="#FBAA97" />
      </g>
      <g className="part-eyes">
        <circle cx="82" cy="58" r="14" fill="#FFF8F1" />
        <circle cx="118" cy="58" r="14" fill="#FFF8F1" />
        <circle cx="85" cy="59" r="7.500" fill={INK} />
        <circle cx="121" cy="59" r="7.500" fill={INK} />
        <circle cx="87.500" cy="56" r="2.600" fill="#fff" />
        <circle cx="123.500" cy="56" r="2.600" fill="#fff" />
      </g>
      <path d="M84 132Q100 146 116 132" stroke={INK} strokeWidth="4.500" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Warm peach pink bean, soft ears, curly tail, a small leaf behind one ear. No spots. */
function Piglet() {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path className="part-tail" d="M34 126Q10 126 14 106Q22 92 34 102Q38 112 28 114" stroke="#E99A83" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M50 156h24v34q-12 8-24 0ZM86 162h20v28q-10 7-20 0ZM124 160h22v30q-11 7-22 0Z" fill="#E99A83" />
      <g className="part-body">
        <path d="M24 126Q28 78 92 76Q160 76 168 124Q166 174 96 176Q28 174 24 126Z" fill="#FBC4AE" />
        <path d="M168 124Q166 174 96 176Q52 174 34 154Q120 168 140 96Q164 106 168 124Z" fill="#F2AE96" />
        <path d={dab(62, 94, 48, 6, -0.38, -4)} fill="#FFE1D3" />
      </g>
      <path d={leaf(104, 56, -2.5, 42, 14, -4)} fill="#5E9E72" />
      <path d="M104 66Q88 34 118 36Q132 46 134 60ZM158 60Q160 34 184 42Q190 58 176 72Z" fill="#E99A83" />
      <path d="M100 96Q102 52 144 50Q188 54 190 96Q188 136 146 138Q104 136 100 96Z" fill="#FBC4AE" />
      <path d="M190 96Q188 136 146 138Q124 137 112 126Q168 128 174 66Q190 78 190 96Z" fill="#F2AE96" />
      <path d="M126 106Q128 92 148 92T172 106Q170 122 148 122T126 106Z" fill="#E99A83" />
      <path d="M141 102a4 5 0 1 0 .1 0ZM156 102a4 5 0 1 0 .1 0Z" fill="#A9584A" />
      <g className="part-eyes" fill={INK}>
        <circle cx="124" cy="84" r="7" />
        <circle cx="168" cy="84" r="7" />
        <circle cx="126.500" cy="81.500" r="2.500" fill="#fff" />
        <circle cx="170.500" cy="81.500" r="2.500" fill="#fff" />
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
