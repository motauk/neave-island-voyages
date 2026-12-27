/**
 * Hero slot. Shows whichever file scripts/select-hero.mjs picked (webp, then
 * png, then svg), with one fallback to the SVG if it fails to load. The image
 * cannot animate inside, so the wrapper bobs. A still water strip sits in front
 * of the hull at the 78% line, which makes any replacement image look afloat.
 */
import { useState } from "react";
import { HERO_FALLBACK, HERO_SRC } from "../generated/hero";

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
        <defs>
          <linearGradient id="hero-water-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#50BDBD" stopOpacity="0.96" />
            <stop offset="0.45" stopColor="#50BDBD" stopOpacity="0.85" />
            <stop offset="1" stopColor="#50BDBD" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 14Q50 2 100 12T200 12T300 12T400 14Q392 80 200 80Q8 80 0 14Z" fill="url(#hero-water-fade)" />
        <path d="M30 13Q65 4 100 12T170 12M230 12Q265 4 300 12T370 13" stroke="#F4FBF9" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".75" />
      </svg>
    </div>
  );
}
