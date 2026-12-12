/**
 * Caches a promise by key. A rejected promise is dropped, so the next call
 * makes a new request. Shared requests take no AbortSignal: one caller must
 * not cancel a request another caller is waiting for.
 */
export function cached<T>(
  cache: Map<string, Promise<T>>,
  key: string,
  load: () => Promise<T>,
): Promise<T> {
  let promise = cache.get(key)
  if (!promise) {
    promise = load()
    cache.set(key, promise)
    promise.catch(() => cache.delete(key))
  }
  return promise
}
