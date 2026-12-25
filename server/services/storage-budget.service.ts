import { claimStorage } from '../repositories/storage-budget.repository'

// Production plus at most two previews. Reserve before I/O, never refund
// ambiguous failures, retries, overwrites or deletes.
const limits = { a: 4000, b: 12000, bytes: 2_000_000_000 }

export function reservation(operation: 'put' | 'get' | 'list', data?: Buffer | Blob | ArrayBuffer) {
  if (operation === 'get') return claimStorage(0, 1, 0, limits)
  if (operation === 'list') return claimStorage(1, 0, 0, limits)
  const bytes = data instanceof Blob ? data.size : data?.byteLength
  if (operation !== 'put' || !bytes || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > 2 * 1024 * 1024) {
    throw new Error('Unsupported or oversized storage request')
  }
  return claimStorage(1, 0, bytes, limits)
}
