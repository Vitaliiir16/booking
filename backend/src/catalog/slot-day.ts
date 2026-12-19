const KYIV = 'Europe/Kyiv';

/**
 * Restricts a query to one calendar day in Europe/Kyiv. The bounds are computed by
 * PostgreSQL so daylight saving changes are handled by its time zone database.
 */
export function kyivDayClause(column: string, parameter: string): string {
  const day = `CAST(:${parameter} AS date)`;
  return `${column} >= ${day}::timestamp AT TIME ZONE '${KYIV}'
    AND ${column} < (${day} + 1)::timestamp AT TIME ZONE '${KYIV}'`;
}
