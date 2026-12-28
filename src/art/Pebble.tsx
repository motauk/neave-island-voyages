/** Pebble the Turtle: green dome shell with rounded patches, oversized head, paddle flippers. */
import { dab } from "./brush";

export function Pebble({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <path d="M14 158Q-4 160 4 170Q14 178 30 168Z" fill="#6DBB80" />
      <path className="part-flipper-l" d="M34 162Q14 184 26 192Q50 196 68 172Z" fill="#6DBB80" />
      <path d="M104 166Q112 194 130 194Q146 190 134 164Z" fill="#6DBB80" />
      <g className="part-head">
        <path d="M126 146Q118 96 156 88Q194 88 194 126Q192 162 158 164Q136 164 126 146Z" fill="#94D8A2" />
        <path d="M194 126Q192 162 158 164Q144 164 134 156Q176 156 180 98Q194 106 194 126Z" fill="#6DBB80" />
        <circle cx="152" cy="122" r="7.500" fill="#3A2A3D" />
        <circle cx="178" cy="122" r="7.500" fill="#3A2A3D" />
        <circle cx="154.500" cy="119" r="2.600" fill="#fff" />
        <circle cx="180.500" cy="119" r="2.600" fill="#fff" />
        <path d="M156 138Q166 148 176 138" stroke="#3A2A3D" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
      <g className="part-body">
        <path d="M10 164Q8 74 80 70Q148 74 150 164Q82 186 10 164Z" fill="#3F9B6B" />
        <path d="M150 164Q82 186 10 164L11 150Q82 170 149 150Z" fill="#E3C98C" />
        <path d="M104 74Q148 88 149 150Q132 156 112 158Q128 110 104 74Z" fill="#2F7D5B" />
        <path d="M62 90Q80 78 98 90Q104 104 96 114Q80 120 64 114Q56 104 62 90ZM28 122Q40 108 54 118Q60 132 52 146Q36 148 24 142Q22 132 28 122ZM68 126Q80 122 94 126Q100 140 92 154Q80 156 68 154Q60 140 68 126ZM106 118Q120 110 130 122Q136 134 134 142Q122 148 108 146Q100 132 106 118Z" fill="#7DC68B" />
        <path d={dab(44, 96, 40, 4, -0.85, -4)} fill="#B7E3B0" />
      </g>
    </svg>
  );
}
