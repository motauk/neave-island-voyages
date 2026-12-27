/** Ocean Shapes art: five plain faceted gems, their cut outs, and the dolphin. No spirals. */
import { SHAPE_COLOUR, type Shape } from "../scenes/shapes/shapesLogic";

export const SHAPE_PATH: Record<Shape, string> = {
  circle: "M100 16A84 84 0 1 1 99.9 16Z",
  star: "M100 14L124 72L186 76L138 116L153 177L100 144L47 177L62 116L14 76L76 72Z",
  triangle: "M100 20L184 168Q190 180 176 180H24Q10 180 16 168Z",
  heart: "M100 180C40 136 14 100 14 66C14 38 36 20 60 20C78 20 92 30 100 46C108 30 122 20 140 20C164 20 186 38 186 66C186 100 160 136 100 180Z",
  square: "M38 22H162Q178 22 178 38V162Q178 178 162 178H38Q22 178 22 162V38Q22 22 38 22Z",
};

/** A gem: the shape in its teaching colour with one plain lighter facet. */
export function Gem({ shape }: { shape: Shape }) {
  const d = SHAPE_PATH[shape];
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d={d} fill={SHAPE_COLOUR[shape]} stroke="#3A2A3D" strokeOpacity=".22" strokeWidth="5" strokeLinejoin="round" />
      <path d={d} fill="#fff" opacity=".3" transform="translate(100 96) scale(.52) translate(-100 -100)" />
    </svg>
  );
}

/** The matching hole in the sail. */
export function Cutout({ shape }: { shape: Shape }) {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d={SHAPE_PATH[shape]} fill="#1F7F95" fillOpacity=".3" stroke="#1F7F95" strokeWidth="6" strokeDasharray="14 10" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Dolphin: soft blue grey arc with a long smile line. Shared with Animal Friends. */
export function Dolphin({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <g className="part-body" fill="#7FA8C9">
        <path d="M44 124Q20 96 8 100Q18 118 12 144Q32 138 48 128Z" />
        <path d="M104 74Q112 40 140 44Q126 58 134 76Z" />
        <path d="M36 120Q60 66 124 70Q168 74 186 102Q200 106 196 114Q150 138 100 136Q60 134 36 120Z" />
      </g>
      <path d="M62 126Q110 142 190 112Q150 137 100 136Q78 135 62 126Z" fill="#DCEAF2" />
      <path d="M114 130Q114 158 92 162Q98 144 98 132Z" fill="#6893B5" />
      <g className="part-eyes">
        <circle cx="158" cy="96" r="6" fill="#3A2A3D" />
        <circle cx="160" cy="94" r="2" fill="#fff" />
      </g>
      <path d="M150 116Q174 120 192 110" stroke="#3A2A3D" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
