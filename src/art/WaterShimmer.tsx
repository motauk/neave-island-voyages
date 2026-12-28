/** The near water: a few foam dabs. Only the wrapper moves, and the shore is painted over it. */
import { dab } from "./brush";
import { useSideways } from "./orientation";

const UP = [[52, 54, 46], [318, 92, 40], [36, 196, 52], [352, 218, 44], [66, 344, 56], [330, 372, 50], [206, 470, 60]] as const;
const SIDE = [[70, 40, 60], [420, 26, 48], [700, 60, 56], [40, 130, 70], [330, 210, 60], [560, 236, 74], [800, 190, 60]] as const;
const paint = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, l]) => dab(x, y, l, 3, 0, -5) + dab(x + l * 0.42, y + 8, l * 0.5, 2.2, 0, -3)).join("");
const D_UP = paint(UP);
const D_SIDE = paint(SIDE);

export function WaterShimmer() {
  const side = useSideways();
  return (
    <div className="shimmer idle idle-water" aria-hidden="true">
      <svg viewBox={side ? "0 0 844 270" : "0 0 390 540"} preserveAspectRatio="none">
        <path d={side ? D_SIDE : D_UP} fill="#F4FBF9" opacity=".6" />
      </svg>
    </div>
  );
}
