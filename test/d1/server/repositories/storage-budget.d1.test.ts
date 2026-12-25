/// <reference types="@cloudflare/vitest-plugin" />

import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import { it, expect } from 'vitest'
import migration from '../../../../server/db/migrations/sqlite/0025_storage_budget.sql?raw'
import { reservation } from '../../../../server/services/storage-budget.service'

it('reserves the last operation once in local D1', async () => {
  for (const statement of migration.split('--> statement-breakpoint')) {
    await env.DB.prepare(statement.trim()).run()
  }
  const db = drizzle(env.DB)
  await env.DB.prepare('UPDATE storage_budget SET day=CAST(unixepoch()/86400 AS INTEGER), class_a=3999').run()
  const results = await Promise.all(Array.from({ length: 12 }, () => db.all(reservation('list'))))
  expect(results.flat()).toEqual([{ id: 1 }])
  expect(await db.all(reservation('get'))).toEqual([{ id: 1 }])
})
