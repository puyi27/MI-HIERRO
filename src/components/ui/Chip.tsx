interface ChipProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
}

export function Chip({ label, selected, onSelect }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`inline-flex min-h-10 items-center justify-center border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition sm:px-4 sm:py-2.5 sm:tracking-[0.1em] ${
        selected
          ? "border-forge-leather bg-forge-leather/8 text-forge-ink"
          : "border-forge-border bg-transparent text-forge-graphite hover:border-forge-leather hover:text-forge-ink"
      }`}
    >
      {label}
    </button>
  );
}
