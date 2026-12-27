/** Near water shimmer: a few soft foam strokes. Only the wrapper moves. */
export function WaterShimmer() {
  return (
    <div className="shimmer idle idle-water" aria-hidden="true">
      <svg viewBox="0 0 390 500" preserveAspectRatio="none">
        <g stroke="#F4FBF9" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".45">
          <path d="M30 40q14-8 28 0t28 0" />
          <path d="M250 90q14-8 28 0t28 0" />
          <path d="M120 190q14-8 28 0t28 0" />
          <path d="M290 270q12-7 24 0t24 0" />
          <path d="M40 330q14-8 28 0t28 0" />
          <path d="M180 420q14-8 28 0t28 0" />
        </g>
      </svg>
    </div>
  );
}
