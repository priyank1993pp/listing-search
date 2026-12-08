import type { SearchParams, SearchResponse } from './types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '') + '/api';

export async function searchListings(params: SearchParams): Promise<SearchResponse> {
  const q = new URLSearchParams();

  if (params.minPrice)    q.set('minPrice', params.minPrice);
  if (params.maxPrice)    q.set('maxPrice', params.maxPrice);
  if (params.minBedrooms) q.set('minBedrooms', params.minBedrooms);
  if (params.city)        q.set('city', params.city);
  if (params.keyword)     q.set('keyword', params.keyword);
  if (params.targetBudget) q.set('targetBudget', params.targetBudget);
  if (params.sortBy && params.sortBy !== 'relevance') q.set('sortBy', params.sortBy);
  q.set('page', String(params.page));
  q.set('pageSize', String(params.pageSize));

  const res = await fetch(`${BASE_URL}/search?${q.toString()}`);

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Server error ${res.status}`);
  }

  return res.json();
}
