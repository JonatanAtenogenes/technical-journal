// Fixed on purpose: the admin renders on the server, and without a time
// zone the date would follow the server's clock instead of the author's.
const TIME_ZONE = 'America/Mexico_City';

const dayMonth = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
});

const yearOnly = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
});

// The current year for the author, also on the evening of December 31,
// when it's already next year for a server in UTC.
export function getCurrentYear(): number {
  return Number(yearOnly.format(new Date()));
}

// "23 Dec", or "23 Dec 2025" when it isn't from the current year.
export function formatAdminDate(iso: string): string {
  const date = new Date(iso);
  const year = yearOnly.format(date);

  return year === yearOnly.format(new Date())
    ? dayMonth.format(date)
    : `${dayMonth.format(date)} ${year}`;
}
