/** Island picture for the map. Each island shows its game through its emblem, never through text. */
import type { GameId } from "../scenes/sceneIds";

function Emblem({ kind }: { kind: GameId }) {
  switch (kind) {
    case "cove":
      return (
        <g>
          <path d="M120 44Q78 52 78 96Q120 116 162 96Q162 52 120 44Z" fill="#F2705F" />
          <path d="M120 50V104M100 56 106 104M140 56 134 104" stroke="#F4FBF9" strokeWidth="5" strokeLinecap="round" opacity=".8" />
        </g>
      );
    case "shapes":
      return (
        <g>
          <path d="M118 22V112" stroke="#8A5A36" strokeWidth="7" strokeLinecap="round" />
          <path d="M124 26Q176 60 170 108H124Z" fill="#F4FBF9" />
          <circle cx="142" cy="66" r="9" fill="#3E7BFA" />
          <path d="M150 84 158 100H142Z" fill="#FFC53D" />
        </g>
      );
    case "animals":
      // A peach pink piglet face: no spots, a small leaf behind one ear.
      return (
        <g>
          <path d="M150 50Q172 40 170 66Q158 62 150 50Z" fill="#3F9B6B" />
          <path d="M88 62Q84 36 108 46ZM152 62Q156 36 132 46Z" fill="#F29A8A" />
          <circle cx="120" cy="78" r="36" fill="#F9BFAE" />
          <ellipse cx="120" cy="88" rx="16" ry="11" fill="#F29A8A" />
          <circle cx="114" cy="88" r="3" fill="#3A2A3D" opacity=".6" />
          <circle cx="126" cy="88" r="3" fill="#3A2A3D" opacity=".6" />
          <circle cx="104" cy="70" r="4.5" fill="#3A2A3D" />
          <circle cx="136" cy="70" r="4.5" fill="#3A2A3D" />
        </g>
      );
    case "reef":
      return (
        <g>
          <circle cx="90" cy="90" r="20" fill="#E5484D" />
          <circle cx="122" cy="62" r="20" fill="#FFC53D" />
          <circle cx="154" cy="90" r="20" fill="#3E7BFA" />
          <g fill="#F4FBF9" opacity=".7">
            <circle cx="90" cy="90" r="7" />
            <circle cx="122" cy="62" r="7" />
            <circle cx="154" cy="90" r="7" />
          </g>
        </g>
      );
  }
}

export function Island({ kind }: { kind: GameId }) {
  return (
    <svg className="art" viewBox="0 0 240 200" aria-hidden="true">
      <ellipse cx="120" cy="178" rx="112" ry="20" fill="#F4FBF9" opacity=".55" />
      <path d="M14 176Q24 122 120 118Q216 122 226 176Q120 196 14 176Z" fill="#F6D9A0" />
      <path d="M40 150Q60 96 120 92Q180 96 200 150Q120 166 40 150Z" fill="#3F9B6B" opacity=".9" />
      <path d="M22 176Q120 200 218 176Q120 190 22 176Z" fill="#E9BE7A" />
      <Emblem kind={kind} />
    </svg>
  );
}
