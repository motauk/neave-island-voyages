/** Static background: sky, far water, lagoon and sand in one flat SVG that never animates. */
export function Background() {
  return (
    <svg className="bg" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="bg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFE9F2" />
          <stop offset="1" stopColor="#FDF3DC" />
        </linearGradient>
        <linearGradient id="bg-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4FA9B8" />
          <stop offset="0.12" stopColor="#3FB4B8" />
          <stop offset="0.8" stopColor="#62C6C2" />
          <stop offset="1" stopColor="#7FD6CC" />
        </linearGradient>
      </defs>
      <rect width="390" height="150" fill="url(#bg-sky)" />
      <path d="M40 116q22-16 44 0q20-12 36 4q16 2 14 14H34q-8-12 6-18Z" fill="#F4FBF9" opacity=".8" />
      <path d="M-10 148Q40 104 96 132Q124 120 160 148Z" fill="#7DB89A" />
      <path d="M250 148Q286 126 330 148Z" fill="#8FC4A6" />
      <rect y="146" width="390" height="600" fill="url(#bg-sea)" />
      <path d="M0 146h390v7H0Z" fill="#F4FBF9" opacity=".35" />
      <path d="M0 728Q70 700 150 716T300 706T390 714V844H0Z" fill="#7FD6CC" opacity=".6" />
      <path d="M0 742Q80 712 160 730T310 720T390 728V844H0Z" fill="#F6D9A0" />
      <path d="M0 742Q80 712 160 730T310 720T390 728" stroke="#F4FBF9" strokeWidth="5" fill="none" opacity=".8" />
      <path d="M0 800Q120 776 230 796T390 786V844H0Z" fill="#E9BE7A" opacity=".55" />
    </svg>
  );
}
