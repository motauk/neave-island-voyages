/**
 * Tidey: a small round wave curl with dot eyes and a foam crest, who sits on
 * the surface. A character, never a column of living water.
 */
import { dab } from "./brush";

export function Tidey({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <g className="part-body">
        <path d="M18 186Q8 96 72 58Q138 28 172 72Q194 108 164 122Q148 128 138 114Q150 100 136 92Q122 90 122 116Q126 154 182 178Q190 186 178 190H26Q18 192 18 186Z" fill="#2F9FB0" />
        <path d="M18 186Q8 96 72 58Q104 44 130 48Q82 66 74 112Q70 156 92 190H26Q18 192 18 186Z" fill="#5CC3C6" />
        <path d="M122 116Q126 154 182 178Q190 186 178 190H120Q134 160 122 116Z" fill="#247F95" />
        <path d={dab(40, 112, 54, 5, -1.15, -5)} fill="#A5E0DA" />
      </g>
      <path d="M64 66Q62 48 80 48Q86 30 106 36Q122 22 138 36Q158 32 164 50Q184 56 182 76Q190 94 176 104Q176 84 160 74Q140 56 110 60Q84 60 64 66Z" fill="#F4FBF9" />
      <path d="M176 104Q176 84 160 74Q140 56 110 60Q140 48 166 66Q184 80 176 104Z" fill="#CFEDEA" />
      <g className="part-eyes">
        <circle cx="58" cy="128" r="9.500" fill="#3A2A3D" />
        <circle cx="98" cy="132" r="9.500" fill="#3A2A3D" />
        <circle cx="61.500" cy="124.500" r="3.200" fill="#fff" />
        <circle cx="101.500" cy="128.500" r="3.200" fill="#fff" />
      </g>
      <path d="M66 150Q77 162 90 152" stroke="#3A2A3D" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M4 188Q22 176 44 184T92 182T142 183T196 187Q190 199 100 199T4 188Z" fill="#F4FBF9" />
      <path d="M22 192Q60 188 100 190T180 191Q170 199 100 199T22 192Z" fill="#CFEDEA" />
    </svg>
  );
}
