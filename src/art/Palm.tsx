/** One swaying palm. The wrapper sways by two degrees around its base. */
export function Palm() {
  return (
    <div className="palm idle idle-palm" aria-hidden="true">
      <svg viewBox="0 0 220 320">
        <path d="M60 320Q52 220 92 120" stroke="#8A5A36" strokeWidth="26" strokeLinecap="round" fill="none" />
        <path d="M54 320Q46 220 86 122" stroke="#B07A4A" strokeWidth="14" strokeLinecap="round" fill="none" />
        <g fill="#2C7A57">
          <path d="M92 118Q20 70 0 122Q48 96 92 118Z" />
          <path d="M92 118Q150 40 214 84Q150 76 92 118Z" />
        </g>
        <g fill="#3F9B6B">
          <path d="M92 118Q40 20 4 56Q62 58 92 118Z" />
          <path d="M92 118Q96 10 156 14Q112 50 92 118Z" />
          <path d="M92 118Q170 96 206 150Q146 118 92 118Z" />
          <path d="M92 118Q40 112 22 172Q56 132 92 118Z" />
        </g>
        <circle cx="96" cy="126" r="11" fill="#8A5A36" />
        <circle cx="82" cy="130" r="10" fill="#B07A4A" />
      </svg>
    </div>
  );
}
