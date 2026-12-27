/** Pebble the Turtle: green dome shell with five rounded patches, oversized head, four paddle flippers. */
export function Pebble({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <g fill="#7CCB8E">
        <ellipse className="part-flipper-l" cx="40" cy="176" rx="28" ry="14" />
        <ellipse cx="86" cy="186" rx="22" ry="12" />
        <ellipse cx="124" cy="186" rx="22" ry="12" />
      </g>
      <g className="part-head">
        <circle cx="158" cy="124" r="38" fill="#8FD6A0" />
        <circle cx="150" cy="124" r="7" fill="#3A2A3D" />
        <circle cx="176" cy="124" r="7" fill="#3A2A3D" />
        <circle cx="152" cy="121" r="2.5" fill="#fff" />
        <circle cx="178" cy="121" r="2.5" fill="#fff" />
        <path d="M154 140Q164 150 174 140" stroke="#3A2A3D" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
      <g className="part-body">
        <path d="M12 172Q14 78 84 76Q150 78 152 172Q82 190 12 172Z" fill="#3F9B6B" />
        <g fill="#2C7A57">
          <ellipse cx="82" cy="108" rx="20" ry="15" />
          <ellipse cx="46" cy="134" rx="16" ry="14" />
          <ellipse cx="118" cy="134" rx="16" ry="14" />
          <ellipse cx="64" cy="160" rx="15" ry="10" />
          <ellipse cx="102" cy="160" rx="15" ry="10" />
        </g>
        <path d="M30 120Q44 88 80 84" stroke="#F4FBF9" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".4" />
      </g>
    </svg>
  );
}
