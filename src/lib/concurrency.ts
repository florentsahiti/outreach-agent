// Runs `worker` over `items` with at most `limit` running at the same time, and returns
// the results in the same order as the items. A tiny worker pool: no library needed.
// Used so we don't fire 60 AI requests at once (rate limits) or run them one by one (slow).
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;

  async function runner() {
    while (next < items.length) {
      const index = next++; // safe: JavaScript runs this line without interruption
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runner));
  return results;
}
