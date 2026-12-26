// What an entry is missing, as amber labels. Renders nothing when there's
// nothing to fix, so it never leaves an empty row.
export function CheckBadges({ checks }: { checks: string[] }) {
  if (checks.length === 0) return null;

  return (
    <ul aria-label="Needs attention" className="flex flex-wrap gap-1.5">
      {checks.map((check) => (
        <li
          key={check}
          className="rounded-md bg-status-progress px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-status-progress-foreground"
        >
          {check}
        </li>
      ))}
    </ul>
  );
}
