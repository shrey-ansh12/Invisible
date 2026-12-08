interface InvisibleBrandMarkProps {
  className?: string;
}

export function InvisibleBrandMark({
  className = "h-5 w-5",
}: InvisibleBrandMarkProps) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M388 188C360 127 298 92 230 100C152 109 96 177 98 256C100 338 166 406 248 412C318 417 380 374 402 310"
        stroke="#14B8A6"
        strokeWidth="32"
        strokeLinecap="round"
      />
      <path
        d="M152 178C196 144 268 140 318 176C364 209 376 274 344 322"
        stroke="#6366F1"
        strokeWidth="22"
        strokeLinecap="round"
      />
      <path
        d="M162 292C206 226 300 218 358 264"
        stroke="#22C55E"
        strokeWidth="24"
        strokeLinecap="round"
      />
      <circle
        cx="256"
        cy="256"
        r="38"
        fill="#000000"
        stroke="#14B8A6"
        strokeWidth="16"
      />
      <circle cx="256" cy="256" r="14" fill="#FFFFFF" />
      <circle cx="162" cy="292" r="22" fill="#14B8A6" />
      <circle cx="358" cy="264" r="24" fill="#22C55E" />
      <circle cx="318" cy="176" r="18" fill="#6366F1" />
    </svg>
  );
}
