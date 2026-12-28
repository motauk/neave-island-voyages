/** Ocean Shapes art: five cut gems, their places in the sail, the sail, and the dolphin. No spirals. */
import { SHAPE_COLOUR, type Shape } from "../scenes/shapes/shapesLogic";
import { dab, type Pt, rounded } from "./brush";

const ring = (r: number, n: number, turn = 0): Pt[] => Array.from({ length: n }, (_, i) => [100 + Math.cos(turn + (i * Math.PI * 2) / n) * r, 100 + Math.sin(turn + (i * Math.PI * 2) / n) * r]);
const star = (r: number): Pt[] => Array.from({ length: 10 }, (_, i) => [100 + Math.cos(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r * 0.52 : r), 106 + Math.sin(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r * 0.52 : r)]);

export const SHAPE_PATH: Record<Shape, string> = {
  circle: "M100 14A86 86 0 1 1 99.9 14Z",
  star: rounded(star(94), 13),
  triangle: rounded([[100, 6], [194, 180], [6, 180]], 22),
  heart: "M100 182C40 138 12 102 12 66C12 37 35 18 60 18C78 18 92 29 100 45C108 29 122 18 140 18C165 18 188 37 188 66C188 102 160 138 100 182Z",
  square: rounded([[20, 20], [180, 20], [180, 180], [20, 180]], 22),
};

/** Corners of each gem, and of its flat top. The facets run between the two. */
const HEART: Pt[] = [[100, 48], [128, 20], [168, 26], [186, 66], [162, 118], [100, 180], [38, 118], [14, 66], [32, 26], [72, 20]];
const EDGE: Record<Shape, Pt[]> = {
  circle: ring(85, 10, 0.31),
  star: star(88),
  triangle: [[100, 14], [186, 176], [14, 176]],
  heart: HEART,
  square: [[24, 24], [176, 24], [176, 176], [24, 176]],
};
const CENTRE: Record<Shape, Pt> = { circle: [100, 100], star: [100, 106], triangle: [100, 124], heart: [100, 88], square: [100, 100] };

/** Facets, split by which way they face: towards the sun (top left) or away from it. */
function facets(shape: Shape): { lit: string; dark: string; top: string } {
  const edge = EDGE[shape];
  const [cx, cy] = CENTRE[shape];
  const k = shape === "star" ? 0.5 : 0.58;
  const inner = edge.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k] as Pt);
  let lit = "";
  let dark = "";
  edge.forEach((a, i) => {
    const j = (i + 1) % edge.length;
    const b = edge[j] as Pt;
    const quad = `M${a}L${b}L${inner[j]}L${inner[i]}Z`;
    const face = -((a[0] + b[0]) / 2 - cx) - ((a[1] + b[1]) / 2 - cy);
    if (face > 24) lit += quad;
    else if (face < -24) dark += quad;
  });
  return { lit, dark, top: rounded(inner, 8) };
}
const FACETS = Object.fromEntries((Object.keys(EDGE) as Shape[]).map((s) => [s, facets(s)])) as Record<Shape, ReturnType<typeof facets>>;

/** A cut gem in its teaching colour, lit from the top left. */
export function Gem({ shape }: { shape: Shape }) {
  const f = FACETS[shape];
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d={SHAPE_PATH[shape]} fill={SHAPE_COLOUR[shape]} />
      <path d={f.dark} fill="#3A2A3D" opacity=".2" />
      <path d={f.lit} fill="#fff" opacity=".32" />
      <path d={f.top} fill="#fff" opacity=".14" />
      <path d={dab(CENTRE[shape][0] - 16, CENTRE[shape][1] - 14, 34, 5, -0.75, -3)} fill="#fff" opacity=".85" />
    </svg>
  );
}

/** Its place in the sail: a hole in the cloth with the evening behind it, hemmed in thread. */
export function Cutout({ shape }: { shape: Shape }) {
  return (
    <svg className="art" viewBox="0 0 200 200" aria-hidden="true">
      <path d={SHAPE_PATH[shape]} fill="#D9B27C" stroke="#D9B27C" strokeWidth="14" strokeLinejoin="round" />
      <path d={SHAPE_PATH[shape]} fill="#3F8593" />
      <path d={SHAPE_PATH[shape]} fill="#62A9AF" transform="translate(9 11) translate(100 100) scale(.9) translate(-100 -100)" />
    </svg>
  );
}

/** The sail: woven cloth laced to a yard, full of wind. Stretches to its box. */
export function Sail() {
  return (
    <svg className="sail-cloth" viewBox="0 0 332 160" preserveAspectRatio="none" aria-hidden="true">
      <path d="M14 10H318Q306 74 326 142Q166 172 6 142Q26 74 14 10Z" fill="#FBEBCB" />
      <path d="M318 10Q306 74 326 142Q290 150 250 153Q282 84 262 10Z" fill="#F1D9AC" />
      <path d="M9 127Q166 156 323 127L326 142Q166 172 6 142Z" fill="#F2705F" />
      <path d="M264 135Q296 132 323 127L326 142Q290 150 250 153Q258 144 264 135Z" fill="#D9574B" />
      <path d={dab(90, 22, 120, 1.6, 0.02) + dab(200, 118, 150, 1.6, 0) + dab(60, 112, 70, 1.4, 0.05)} fill="#E8CB97" />
      <path d="M2 5Q166-1 330 5Q334 10 330 15Q166 9 2 15Q-2 10 2 5Z" fill="#8A5A36" />
      <path d="M2 5Q166-1 330 5Q332 7 332 9Q166 3 0 9Q0 7 2 5Z" fill="#B98455" />
      <path d="M40 2h6l2 13h-6ZM102 1h6l2 13h-6ZM164 0h6l2 13h-6ZM226 1h6l2 13h-6ZM288 2h6l2 13h-6Z" fill="#F7E6C4" />
    </svg>
  );
}

/** Dolphin: soft blue grey arc with a long smile line. Shared with Animal Friends. */
export function Dolphin({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <path d="M46 132Q30 104 8 102Q2 108 8 116Q18 126 18 136Q10 148 10 160Q14 166 22 162Q42 154 54 140Z" fill="#5C8BB0" />
      <g className="part-body">
        <path d="M96 76Q100 40 132 34Q140 36 138 44Q130 58 138 80Z" fill="#5C8BB0" />
        <path d="M34 136Q56 70 124 66Q164 68 178 98Q198 102 198 112Q196 120 180 120Q150 146 100 146Q58 146 34 136Z" fill="#86B1D1" />
        <path d="M62 142Q110 142 146 122Q166 118 196 116Q190 121 180 120Q150 146 100 146Q80 146 62 142Z" fill="#E4F0F3" />
        <path d={dab(96, 80, 60, 6, -0.32, -6)} fill="#B4D2E6" />
      </g>
      <path d="M108 128Q118 156 96 174Q88 176 88 168Q92 148 88 132Z" fill="#5C8BB0" />
      <g className="part-eyes">
        <circle cx="156" cy="98" r="6.5" fill="#3A2A3D" />
        <circle cx="158.500" cy="95.500" r="2.300" fill="#fff" />
      </g>
      <path d="M148 114Q168 122 190 112" stroke="#3A2A3D" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}
