/** Island pictures for the map. Four different islands: each is a small view of its own game, never text. */
import type { ReactNode } from "react";
import type { GameId } from "../scenes/sceneIds";
import { dab, frond, leaf, scallop } from "./brush";

const SHELL = scallop(112, 142, 74, 7, 1.9);
const minis = ([[52, 116, 0], [82, 88, 1], [118, 76, 2], [154, 88, 3], [184, 116, 4]] as const).map(([x, y, i]) => ({ ...scallop(x, y + 16, 34, 5, 1.9), i }));
const NOTE = ["#E5484D", "#FF8A3D", "#FFC53D", "#3DBE6C", "#3E7BFA"];

/** The sand each island stands on, with the lagoon washing round it. */
function Sand({ children }: { children: ReactNode }) {
  return (
    <svg className="art" viewBox="0 0 240 200" aria-hidden="true">
      <path d="M4 164Q20 142 60 140H186Q228 144 237 166Q226 194 120 196T4 164Z" fill="#8FDCD0" />
      <path d="M12 162Q28 142 62 140H184Q222 144 229 164Q216 186 120 188T12 162Z" fill="#F4FBF9" />
      <path d="M20 158Q34 128 120 126T221 159Q208 178 120 181T20 158Z" fill="#E2BB7F" />
      <path d="M20 158Q34 128 120 126T221 159Q200 166 120 170T20 158Z" fill="#F8DFAE" />
      {children}
    </svg>
  );
}

function Tree({ x, y, k, flip = false }: { x: number; y: number; k: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}>
      <path d="M-5 0Q-2-44 14-76L22-73Q8-42 7 0Z" fill="#8A5A36" />
      <path d="M-5 0Q-2-44 14-76L18-75Q4-42 1 0Z" fill="#B98455" />
      <path d={frond(18, -76, -2.8, 40, 18, 0, 6) + frond(18, -76, -0.2, 42, 16, 0, 6)} fill="#2F7D5B" />
      <path d={frond(18, -76, -2.2, 42, 10, 0, 6) + frond(18, -76, -0.9, 44, 12, 0, 6)} fill="#5FB07A" />
    </g>
  );
}

export function Island({ kind }: { kind: GameId }) {
  switch (kind) {
    case "cove":
      return (
        <Sand>
          <Tree x={172} y={150} k={1.06} />
          <path d={dab(116, 150, 108, 7)} fill="#CDA264" />
          <path d={SHELL.outline} fill="#F2705F" />
          <path d={SHELL.grooves} fill="#C94F44" />
          <path d={SHELL.ridges} fill="#FFE1D3" opacity=".8" />
          <path d="M82 144Q112 130 142 144Q150 156 112 158T82 144Z" fill="#F8DFAE" />
          <path d="M44 146Q46 136 56 138Q64 132 68 142Q74 152 58 154Q46 154 44 146Z" fill="#FFC94A" />
        </Sand>
      );
    case "shapes":
      return (
        <Sand>
          <path d="M34 150Q46 104 92 100Q150 84 200 148Q120 162 34 150Z" fill="#4C9F70" />
          <path d="M150 104Q182 116 200 148Q160 155 118 155Q160 138 150 104Z" fill="#2F7D5B" />
          <path d={dab(74, 118, 44, 6, -0.45, -4)} fill="#86C78C" />
          <path d="M108 14Q114 10 118 14L122 134H110Z" fill="#8A5A36" />
          <path d="M122 20Q186 48 190 110Q156 122 122 114Z" fill="#FBEBCB" />
          <path d="M106 24Q66 60 60 108Q86 116 108 112Z" fill="#F1D9AC" />
          <path d="M122 104Q160 112 190 98L190 110Q156 122 122 114ZM108 101Q84 104 62 97L60 108Q86 116 108 112Z" fill="#F2705F" />
          <circle cx="142" cy="66" r="11" fill="#3E7BFA" />
          <path d="M162 98Q170 78 174 78T186 98Z" fill="#3DBE6C" transform="translate(-10 -2)" />
          <path d="M88 60l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1Z" fill="#FFC53D" />
        </Sand>
      );
    case "animals":
      return (
        <Sand>
          <Tree x={70} y={142} k={1.06} flip />
          <path d="M30 150Q30 116 58 112Q66 84 98 92Q124 68 152 90Q186 84 190 114Q214 122 210 150Q120 164 30 150Z" fill="#2F7D5B" />
          <path d="M30 150Q30 116 58 112Q66 84 98 92Q118 76 136 84Q92 110 96 156Q60 156 30 150Z" fill="#4C9F70" />
          <path d={leaf(150, 72, -0.7, 30, 10, -3)} fill="#86C78C" />
          <path d="M96 84Q82 56 110 58Q122 66 122 78ZM148 78Q150 56 172 64Q176 80 162 90Z" fill="#E99A83" />
          <path d="M88 116Q88 72 132 70Q176 74 176 116Q172 152 132 154Q92 152 88 116Z" fill="#FBC4AE" />
          <path d="M176 116Q172 152 132 154Q112 153 100 144Q154 144 160 84Q176 96 176 116Z" fill="#F2AE96" />
          <path d="M110 124Q112 110 132 110T154 124Q152 140 132 140T110 124Z" fill="#E99A83" />
          <path d="M125 120a3.500 4.500 0 1 0 .1 0ZM140 120a3.500 4.500 0 1 0 .1 0Z" fill="#A9584A" />
          <circle cx="110" cy="102" r="6.500" fill="#3A2A3D" />
          <circle cx="152" cy="102" r="6.500" fill="#3A2A3D" />
          <circle cx="112.500" cy="99.500" r="2.300" fill="#fff" />
          <circle cx="154.500" cy="99.500" r="2.300" fill="#fff" />
          <path d={leaf(70, 162, -1.2, 40, 13, 6) + leaf(92, 164, -1.75, 32, 11, -4) + leaf(178, 162, -1.9, 42, 13, -6) + leaf(166, 164, -1.3, 30, 11, 4)} fill="#86C78C" />
        </Sand>
      );
    case "reef":
      return (
        <Sand>
          <path d="M28 154Q24 128 48 124Q56 100 80 98Q96 82 120 84Q146 82 160 98Q184 102 190 124Q216 130 212 154Q120 168 28 154Z" fill="#8E8FA0" />
          <path d="M28 154Q24 128 48 124Q56 100 80 98Q96 82 120 84Q132 84 140 88Q92 104 92 160Q56 159 28 154Z" fill="#B3B1BB" />
          <path d="M100 158Q96 132 84 126Q84 116 94 120Q102 124 106 134Q104 112 114 106Q122 108 118 122Q118 130 120 136Q128 122 138 122Q144 128 134 134Q124 142 122 158Z" fill="#E59A8C" />
          {minis.map((m) => (
            <g key={m.i}>
              <path d={m.outline} fill={NOTE[m.i]} />
              <path d={m.grooves} fill="#3A2A3D" opacity=".26" />
              <path d={m.ridges} fill="#fff" opacity=".5" />
            </g>
          ))}
        </Sand>
      );
  }
}
