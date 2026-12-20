/** Logo: an N whose last stroke is a person, with the gold dot for whoever is next. */
export function BrandMark({ inverted = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <img src="/logo.svg" alt="" width="30" height="30" className="h-[30px] w-[30px] shrink-0" />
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
