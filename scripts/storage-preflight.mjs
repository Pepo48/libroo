import { pathToFileURL } from 'node:url'

export async function verifyStorage(env, request = fetch) {
  const account = env.CLOUDFLARE_ACCOUNT_ID
  const token = env.CLOUDFLARE_API_TOKEN
  const target = env.NUXT_HUB_CLOUDFLARE_BUCKET_NAME || 'libroo-production'
  if (!/^[a-f0-9]{32}$/i.test(account || '') || !token || !/^[a-z0-9-]{3,63}$/.test(target)) {
    throw new Error('Invalid storage preflight settings')
  }
  async function get(path) {
    const response = await request(`https://api.cloudflare.com/client/v4/accounts/${account}/${path}`, {
      method: 'GET', redirect: 'error', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${token}` }
    })
    if (!response.ok) throw new Error('Inventory unavailable')
    const body = await response.json()
    if (body.success !== true || body.result_info?.cursor || body.result_info?.total_pages > 1) throw new Error('Incomplete inventory')
    return body.result
  }
  const databases = await get('d1/database?per_page=100')
  if (!Array.isArray(databases) || !databases.length || databases.length > 8
    || databases.some(d => !Number.isSafeInteger(d.file_size) || d.file_size < 0)
    || databases.reduce((sum, d) => sum + d.file_size, 0) >= 3000000000) throw new Error('D1 budget unavailable')
  const { buckets } = await get('r2/buckets')
  if (!Array.isArray(buckets) || buckets.length > 3 || !buckets.some(b => b.name === target)
    || buckets.some(b => !/^[a-z0-9-]{3,63}$/.test(b.name || ''))) throw new Error('R2 budget unavailable')
  for (const bucket of buckets) {
    // The list endpoint can omit storage_class. Verify the individual bucket.
    const detail = bucket.storage_class == null ? await get('r2/buckets/' + bucket.name) : bucket
    if (detail.name !== bucket.name || detail.storage_class !== 'Standard') throw new Error('R2 budget unavailable')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await verifyStorage(process.env)
