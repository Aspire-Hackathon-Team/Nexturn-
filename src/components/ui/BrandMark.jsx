export function BrandMark({ inverted = false }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="24"
          height="24"
          rx="6"
          fill={inverted ? '#FFFFFF' : '#0F172A'}
        />
        <path
          d="M7 16V8L13.5 14.5V8"
          stroke={inverted ? '#0F172A' : '#FFFFFF'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 8V16M14.5 10L16.5 8L18.5 10"
          stroke={inverted ? '#3730A3' : '#93C5FD'}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-[var(--font-display)] text-lg font-bold tracking-tight ${
          inverted ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        NexTurn
      </span>
    </span>
  );
}
