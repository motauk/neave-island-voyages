/**
 * Rhythm of the Reef art: a round fan shell that is played like a drum, and
 * the quiet reef bed behind the shells. Plain fans and bumps, no spirals.
 */

/** One reef shell. The colour is the teaching colour for its note. */
export function ReefShell({ colour, shade }: { colour: string; shade: string }) {
  return (
    <svg className="art" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill={shade} />
      <circle cx="50" cy="48" r="44" fill={colour} />
      <g stroke="#F4FBF9" strokeWidth="5" strokeLinecap="round" opacity=".62">
        <path d="M50 78 21 37M50 78 34 21M50 78V15M50 78 66 21M50 78 79 37" />
      </g>
      <circle cx="50" cy="79" r="9" fill="#F4FBF9" opacity=".92" />
      <path d="M22 30Q34 12 54 10" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".45" />
    </svg>
  );
}

/** Sand, soft coral and a few pebbles. Scenery only, so the colours stay muted. */
export function ReefBed({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 96Q60 62 130 84T270 78T400 92V300H0Z" fill="#7FD6CC" opacity=".5" />
      <path d="M0 150Q70 118 150 138T300 130T400 146V300H0Z" fill="#F6D9A0" />
      <path d="M0 214Q100 190 200 206T400 200V300H0Z" fill="#E9BE7A" opacity=".55" />
      <g opacity=".7">
        <path d="M112 146V108M112 128 96 112M112 122 128 104" stroke="#F2A79C" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M352 148V104M352 128 334 110M352 120 370 104" stroke="#C9B4E8" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M196 140Q178 108 198 96Q220 108 204 140Z" fill="#F9C98A" />
      </g>
      <g fill="#F4FBF9" opacity=".7">
        <ellipse cx="150" cy="236" rx="13" ry="7" />
        <ellipse cx="300" cy="246" rx="16" ry="8" />
        <ellipse cx="222" cy="268" rx="10" ry="6" />
      </g>
    </svg>
  );
}
