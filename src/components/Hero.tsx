/**
 * Hero slot. Shows whichever file scripts/select-hero.mjs picked (webp, then
 * png, then svg), with one fallback to the SVG if it fails to load. The image
 * cannot animate inside, so the wrapper bobs. A still painted water strip sits in front
 * of the hull at the 78% line, which makes any replacement image look afloat.
 */
import { useState } from "react";
import { dab } from "../art/brush";
import { HERO_FALLBACK, HERO_SRC } from "../generated/hero";

/** The canoe's own shadow on the water, and the foam along the hull. */
const SHADOW = dab(200, 26, 250, 5) + dab(170, 38, 190, 3.5) + dab(240, 47, 130, 2.5);
const FOAM = dab(66, 11, 112, 3, 0, -4) + dab(166, 10, 90, 2.4, 0, -3) + dab(262, 10, 104, 3, 0, -4) + dab(350, 12, 84, 2.6, 0, -3) + dab(100, 32, 60, 1.8, 0, -2) + dab(310, 36, 70, 1.8, 0, -2);

export function Hero({ className = "" }: { className?: string }) {
  const [src, setSrc] = useState(HERO_SRC);
  return (
    <div className={`hero ${className}`} data-hero-src={src}>
      <div className="hero-bob idle idle-canoe">
        <img
          className="hero-img"
          src={src}
          alt=""
          draggable={false}
          decoding="async"
          onError={() => {
            if (src !== HERO_FALLBACK) setSrc(HERO_FALLBACK);
          }}
        />
      </div>
      <svg className="hero-water" viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M14 12Q60 4 110 10T210 9T310 10T386 12Q380 46 300 56Q200 66 96 56Q18 44 14 12Z" fill="var(--wash)" />
        <path d={SHADOW} fill="var(--wash-deep)" />
        <path d={FOAM} fill="#F4FBF9" />
      </svg>
    </div>
  );
}
