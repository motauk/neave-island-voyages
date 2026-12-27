/**
 * Tidey: a small round wave curl with dot eyes and a foam fringe, who sits on
 * the surface. A character, never a column of living water.
 */
export function Tidey({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <g className="part-body">
        <path d="M24 200Q10 96 84 62Q150 34 172 86Q184 122 150 126Q164 100 138 92Q104 86 100 130Q98 170 176 200Z" fill="#3FB4B8" />
        <path d="M24 200Q16 130 56 90Q40 150 70 200Z" fill="#1F7F95" opacity=".35" />
      </g>
      <g fill="#F4FBF9">
        <circle cx="96" cy="58" r="15" />
        <circle cx="122" cy="48" r="17" />
        <circle cx="150" cy="54" r="15" />
        <circle cx="170" cy="74" r="13" />
      </g>
      <g className="part-eyes">
        <circle cx="58" cy="140" r="9" fill="#3A2A3D" />
        <circle cx="96" cy="146" r="9" fill="#3A2A3D" />
        <circle cx="61" cy="137" r="3" fill="#fff" />
        <circle cx="99" cy="143" r="3" fill="#fff" />
      </g>
      <path d="M64 162Q76 174 90 164" stroke="#3A2A3D" strokeWidth="5" strokeLinecap="round" fill="none" />
      <ellipse cx="100" cy="194" rx="98" ry="7" fill="#F4FBF9" opacity=".8" />
    </svg>
  );
}
