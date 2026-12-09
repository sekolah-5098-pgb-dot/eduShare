import type { Resource, Subject } from '../types';
import {
  fetchFirestoreFileBlob,
  isFirestoreFileUrl,
} from './resourceService';

const CATALOG_CACHE_KEY = 'emmi_catalog_cache_v1';
const OFFLINE_FILES_CACHE = 'emmi-offline-files-v1';
const VIRTUAL_CACHE_PREFIX = 'https://emmi-offline.local/file/';

function toCacheKey(fileUrl: string): string {
  if (isFirestoreFileUrl(fileUrl)) {
    return `${VIRTUAL_CACHE_PREFIX}${encodeURIComponent(fileUrl)}`;
  }
  return fileUrl;
}

function fromCacheKey(cacheUrl: string): string {
  if (cacheUrl.startsWith(VIRTUAL_CACHE_PREFIX)) {
    return decodeURIComponent(cacheUrl.slice(VIRTUAL_CACHE_PREFIX.length));
  }
  return cacheUrl;
}

export interface CatalogCachePayload {
  savedAt: string;
  resources: Resource[];
  subjects: Subject[];
}

export function saveCatalogCache(resources: Resource[], subjects: Subject[]): void {
  try {
    const payload: CatalogCachePayload = {
      savedAt: new Date().toISOString(),
      resources,
      subjects,
    };
    localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika kuota storan pelayar penuh
  }
}

export function getCatalogCache(): CatalogCachePayload | null {
  try {
    const raw = localStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogCachePayload;
    return {
      savedAt: parsed.savedAt,
      subjects: parsed.subjects || [],
      resources: (parsed.resources || []).map((r) => ({
        ...r,
        createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
        updatedAt: r.updatedAt ? new Date(r.updatedAt) : new Date(),
      })),
    };
  } catch {
    return null;
  }
}

export async function getOfflineCachedUrls(): Promise<string[]> {
  if (typeof window === 'undefined' || !('caches' in window)) return [];
  try {
    const cache = await caches.open(OFFLINE_FILES_CACHE);
    const requests = await cache.keys();
    return requests.map((req) => fromCacheKey(req.url));
  } catch {
    return [];
  }
}

export async function saveFileOffline(fileUrl: string): Promise<boolean> {
  if (!fileUrl) {
    throw new Error(
      'Hanya bahan berbentuk fail muat naik terus boleh disimpan untuk akses offline.'
    );
  }
  if (!('caches' in window)) {
    throw new Error('Pelayar anda tidak menyokong Cache Storage API.');
  }

  const cache = await caches.open(OFFLINE_FILES_CACHE);
  const cacheKey = toCacheKey(fileUrl);

  if (isFirestoreFileUrl(fileUrl)) {
    const { blob, mimeType } = await fetchFirestoreFileBlob(fileUrl);
    await cache.put(
      cacheKey,
      new Response(blob, {
        status: 200,
        headers: { 'Content-Type': mimeType || 'application/octet-stream' },
      })
    );
    return true;
  }

  try {
    const response = await fetch(fileUrl, { mode: 'cors' });
    if (!response.ok) {
      throw new Error(`Gagal memuat turun fail ke cache (HTTP ${response.status}).`);
    }
    await cache.put(cacheKey, response);
    return true;
  } catch {
    throw new Error(
      'Gagal menyimpan fail offline. Pastikan sambungan internet aktif dan CORS Firebase Storage telah dikonfigurasi.'
    );
  }
}

export async function removeFileOffline(fileUrl: string): Promise<void> {
  if (!('caches' in window) || !fileUrl) return;
  const cache = await caches.open(OFFLINE_FILES_CACHE);
  await cache.delete(toCacheKey(fileUrl));
}

export async function openOfflineFile(fileUrl: string, fileName?: string): Promise<void> {
  if (!('caches' in window)) {
    throw new Error('Cache pelayar tidak disokong.');
  }
  const cache = await caches.open(OFFLINE_FILES_CACHE);
  const cachedResponse = await cache.match(toCacheKey(fileUrl));
  if (!cachedResponse) {
    throw new Error(
      'Fail ini belum dicache. Sila sambungkan ke internet untuk melihat atau memuat turunnya.'
    );
  }
  const blob = await cachedResponse.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName || 'bahan-mmi';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
}
