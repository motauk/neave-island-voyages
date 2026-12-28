/** One swaying palm, rooted in a sand bank below the page. The wrapper sways by two degrees around its base. */
import { dab, frond, leaf } from "./brush";

const BACK = frond(96, 104, -2.75, 92, 40, 0) + frond(96, 104, -0.3, 100, 34, 0) + frond(96, 104, -1.25, 82, 6, 0);
const FRONT = frond(96, 104, -2.25, 96, 20, 0) + frond(96, 104, -0.75, 104, 26, 0) + frond(96, 104, 0.28, 88, 40, 0) + frond(96, 104, 2.95, 84, 62, 0);
const LIT = frond(96, 104, -2.25, 96, 20, -1) + frond(96, 104, -0.75, 104, 26, -1);
const RINGS = [128, 150, 173, 197, 222, 248, 275, 303].map((y, i) => dab(86 - (y - 120) * 0.17 - i * 0.2, y, 17 + i * 1.1, 2.4, 0.12, 2)).join("");

export function Palm() {
  return (
    <div className="palm idle idle-palm" aria-hidden="true">
      <svg viewBox="0 0 220 340">
        <path d={BACK} fill="#2F7D5B" />
        <path d="M86 108Q84 150 66 220Q48 290 38 346H78Q80 280 90 220Q102 150 102 108Z" fill="#8A5A36" />
        <path d="M86 108Q84 150 66 220Q48 290 38 346H58Q64 280 76 220Q92 150 95 108Z" fill="#B98455" />
        <path d={RINGS} fill="#74492B" opacity=".7" />
        <path d={FRONT} fill="#429C6C" />
        <path d={LIT} fill="#74BD83" />
        <circle cx="84" cy="116" r="12" fill="#74492B" />
        <circle cx="105" cy="118" r="12" fill="#8A5A36" />
        <path d={dab(80, 111, 10, 2.4, -0.7) + dab(101, 113, 10, 2.4, -0.7)} fill="#C9935C" />
      </svg>
    </div>
  );
}

const WEED = leaf(60, 346, -1.75, 210, 15, -34) + leaf(96, 346, -1.35, 170, 14, 30) + leaf(34, 346, -1.95, 130, 13, 22);
const WEED_LIT = leaf(78, 346, -1.5, 240, 13, 36) + leaf(48, 346, -1.6, 150, 11, -22);

/** Under the water the palm's place, and its slow sway, goes to a clump of weed. */
export function Seaweed() {
  return (
    <div className="palm idle idle-palm" aria-hidden="true">
      <svg viewBox="0 0 220 340">
        <path d={WEED} fill="#2F7F6E" />
        <path d={WEED_LIT} fill="#4FA585" />
      </svg>
    </div>
  );
}
