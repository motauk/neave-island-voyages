/**
 * Neave the Wayfinder as an inline bust, waving. Used where she needs to act
 * (welcome wave, holding a colour sample). The canoe hero is the image slot in
 * components/Hero.tsx. Skin and hair come from --neave-skin and --neave-hair.
 */
export function NeaveWayfinder({ sample, className = "" }: { sample?: string; className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <g fill="var(--neave-hair)">
        <circle cx="62" cy="62" r="24" />
        <circle cx="84" cy="42" r="26" />
        <circle cx="116" cy="42" r="26" />
        <circle cx="138" cy="62" r="24" />
        <circle cx="56" cy="94" r="20" />
        <circle cx="144" cy="94" r="20" />
      </g>
      <g className="part-arm">
        <path d="M130 150Q160 140 168 104" stroke="var(--neave-skin)" strokeWidth="16" strokeLinecap="round" fill="none" />
        <circle cx="169" cy="100" r="11" fill="var(--neave-skin)" />
        {sample ? <circle cx="172" cy="80" r="20" fill={sample} stroke="#F4FBF9" strokeWidth="4" /> : null}
      </g>
      <rect x="90" y="118" width="20" height="20" rx="8" fill="var(--neave-skin)" />
      <g className="part-body">
        <path d="M66 140Q100 124 134 140L146 200H54Z" fill="#F2705F" />
        <path d="M59 172H141L144 188H56Z" fill="#3FB4B8" />
      </g>
      <g className="part-head">
        <circle cx="100" cy="84" r="42" fill="var(--neave-skin)" />
        <g fill="var(--neave-hair)">
          <circle cx="78" cy="52" r="15" />
          <circle cx="100" cy="47" r="16" />
          <circle cx="122" cy="52" r="15" />
        </g>
        <circle cx="76" cy="104" r="7" fill="#F2705F" opacity=".32" />
        <circle cx="124" cy="104" r="7" fill="#F2705F" opacity=".32" />
        <g className="part-eyes">
          <circle cx="85" cy="93" r="5" fill="#3A2A3D" />
          <circle cx="115" cy="93" r="5" fill="#3A2A3D" />
          <circle cx="87" cy="91" r="1.7" fill="#fff" />
          <circle cx="117" cy="91" r="1.7" fill="#fff" />
        </g>
        <path d="M90 107Q100 116 110 107" stroke="#3A2A3D" strokeWidth="3" strokeLinecap="round" fill="none" />
        <g fill="#F2705F">
          <circle cx="136" cy="44" r="7" />
          <circle cx="146" cy="52" r="7" />
          <circle cx="141" cy="63" r="7" />
          <circle cx="130" cy="62" r="7" />
          <circle cx="127" cy="51" r="7" />
        </g>
        <circle cx="136" cy="54" r="5" fill="#FFC94A" />
      </g>
    </svg>
  );
}
