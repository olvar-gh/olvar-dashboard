export const PAGE_SIZE = 1000;

export type PageResult<T> = { data: T[] | null; error: { message: string; code?: string } | null };

export type PageFetcher<T> = (from: number, to: number) => PromiseLike<PageResult<T>>;

export class FetchAllError extends Error {
  constructor(
    message: string,
    readonly rowsSoFar: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'FetchAllError';
  }
}

export async function fetchAll<T extends { id: number }>(
  fetchPage: PageFetcher<T>,
  pageSize = PAGE_SIZE,
): Promise<T[]> {
  const seen = new Set<number>();
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) throw new FetchAllError(error.message, rows.length, error.code);
    const page = data ?? [];
    for (const row of page) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      rows.push(row);
    }
    if (page.length < pageSize) return rows;
  }
}
