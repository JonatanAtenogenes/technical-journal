type PartChipProps = {
  series: { title: string } | null;
  partNumber: number | null;
};

// Where an entry belongs: "P6 Financial Help", or "Standalone".
export function PartChip({ series, partNumber }: PartChipProps) {
  if (!series) {
    return <span className="text-muted-foreground">Standalone</span>;
  }

  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {/* A part can exist without a number: the chip is just left out */}
      {partNumber !== null && (
        <span className="shrink-0 rounded-md bg-status-completed px-1.5 py-0.5 text-xs font-semibold text-status-completed-foreground">
          P{partNumber}
        </span>
      )}
      <span className="truncate">{series.title}</span>
    </span>
  );
}
