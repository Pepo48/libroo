import { sql } from 'drizzle-orm'

// SQLite serializes the predicate and update across all Worker isolates.
export function claimStorage(a: number, b: number, bytes: number, limits: { a: number, b: number, bytes: number }) {
  const today = sql`CAST(unixepoch() / 86400 AS INTEGER)`
  const nextA = sql`(CASE WHEN day = ${today} THEN class_a ELSE 0 END + ${a})`
  const nextB = sql`(CASE WHEN day = ${today} THEN class_b ELSE 0 END + ${b})`
  return sql`UPDATE storage_budget
    SET day = ${today}, class_a = ${nextA}, class_b = ${nextB}, uploaded = uploaded + ${bytes}
    WHERE id = 1 AND day BETWEEN 0 AND ${today}
      AND class_a >= 0 AND class_b >= 0 AND uploaded >= 250000000
      AND ${nextA} <= ${limits.a} AND ${nextB} <= ${limits.b}
      AND uploaded <= ${limits.bytes - bytes}
    RETURNING id`
}
