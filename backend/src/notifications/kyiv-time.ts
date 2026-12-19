const format = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Kyiv',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Message text shows Europe/Kyiv time, like the rest of the application. */
export const kyivDateTime = (date: Date): string => format.format(date);
