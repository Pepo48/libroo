import { expect, it } from 'vitest'
import { verifyStorage } from '../../scripts/storage-preflight.mjs'

const env = { CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_API_TOKEN: 'test' }
const bucket = { name: 'libroo-production', storage_class: 'Standard' }
const db = { file_size: 100 }
function check(databases: unknown[], buckets: unknown[], cursor = '') {
  return verifyStorage(env, async (url: string, init: RequestInit) => {
    expect(init.method).toBe('GET')
    if (url.endsWith('/r2/buckets/libroo-production')) return Response.json({ success: true, result: bucket })
    return Response.json({ success: true, result: url.includes('/d1/') ? databases : { buckets }, result_info: { cursor } })
  })
}

it('blocks incomplete, over-budget and non-standard inventories', async () => {
  await check([db], [bucket])
  await check([db], [{ name: bucket.name }])
  await expect(check([db], [bucket], 'next')).rejects.toThrow('Incomplete')
  await expect(check([{}], [bucket])).rejects.toThrow('D1')
  await expect(check([{ file_size: 3000000000 }], [bucket])).rejects.toThrow('D1')
  await expect(check(Array(9).fill(db), [bucket])).rejects.toThrow('D1')
  await expect(check([db], Array(4).fill(bucket))).rejects.toThrow('R2')
  await expect(check([db], [{ ...bucket, storage_class: 'InfrequentAccess' }])).rejects.toThrow('R2')
})
