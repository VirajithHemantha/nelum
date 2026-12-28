import "./title.css";

/** "Wedding Invitation" above the opening's hint line, in every design. It sits inside the hint, so both fade together. */
export default function InviteTitle() {
  return (
    <span className="invite-title">
      <span>Wedding Invitation</span>
      <svg viewBox="0 0 300 44" aria-hidden="true">
        <path d="M2 27H108M192 27H298" />
        <path d="M150 5C140 14 138 27 150 38C162 27 160 14 150 5ZM140 13C130 17 131 32 150 38M160 13C170 17 169 32 150 38M130 20C116 22 122 36 150 38M170 20C184 22 178 36 150 38" />
      </svg>
    </span>
  );
}
