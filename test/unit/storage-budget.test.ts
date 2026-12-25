import { readFileSync } from 'node:fs'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { expect, it } from 'vitest'
import { reservation } from '../../server/services/storage-budget.service'

it('reserves the final write once, preserves bytes across midnight and rejects missing state', async () => {
  const client = createClient({ url: ':memory:' })
  const db = drizzle(client)
  try {
    await client.executeMultiple(readFileSync('server/db/migrations/sqlite/0025_storage_budget.sql', 'utf8'))
    const put = () => db.all(reservation('put', Buffer.alloc(1)))
    await client.execute('UPDATE storage_budget SET uploaded=1999999999')
    const results = await Promise.all(Array.from({ length: 12 }, put))
    expect(results.flat()).toEqual([{ id: 1 }])
    await client.execute('UPDATE storage_budget SET day=0, class_a=4000, class_b=12000')
    expect(await put()).toEqual([])
    expect(await db.all(reservation('get'))).toHaveLength(1)
    await client.execute('UPDATE storage_budget SET class_a=4000, class_b=12000')
    expect(await db.all(reservation('list'))).toEqual([])
    expect(await db.all(reservation('get'))).toEqual([])
    expect(() => reservation('put', Buffer.alloc(2097153))).toThrow()
    await client.execute('DELETE FROM storage_budget')
    expect(await db.all(reservation('list'))).toEqual([])
  } finally {
    client.close()
  }
})
