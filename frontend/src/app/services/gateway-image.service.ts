import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DEFAULT_HOTEL_PLACEHOLDER, resolveImageUrl } from '../shared/utils/image-url.util';

interface CachedGatewayImage {
  objectUrl: string | null;
  failed: boolean;
  loading: boolean;
  listeners: Set<() => void>;
}

// Valid 1x1 transparent GIF keeps <img (error)> from firing while ngrok blob fetches complete.
export const TRANSPARENT_IMAGE_PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Resolves gateway image URLs and fetches ngrok-tunneled images via HttpClient so the
 * `ngrok-skip-browser-warning` header is sent (native `<img src>` tags cannot set headers
 * and would otherwise receive ngrok's ERR_NGROK_6024 HTML interstitial).
 */
@Injectable({
  providedIn: 'root'
})
export class GatewayImageService implements OnDestroy {
  private readonly cache = new Map<string, CachedGatewayImage>();

  constructor(private readonly http: HttpClient) {}

  getDisplayUrl(
    rawUrl?: string | null,
    fallback: string = DEFAULT_HOTEL_PLACEHOLDER,
    onUpdate?: () => void
  ): string {
    const resolved = resolveImageUrl(rawUrl, fallback);
    if (!resolved) {
      return fallback;
    }

    if (!this.requiresHeaderFetch(resolved)) {
      return resolved;
    }

    const existing = this.cache.get(resolved);
    if (existing) {
      if (existing.loading) {
        if (onUpdate) {
          existing.listeners.add(onUpdate);
        }
        return TRANSPARENT_IMAGE_PLACEHOLDER;
      }
      return existing.failed ? fallback : (existing.objectUrl || fallback);
    }

    const entry: CachedGatewayImage = {
      objectUrl: null,
      failed: false,
      loading: true,
      listeners: new Set<() => void>()
    };
    if (onUpdate) {
      entry.listeners.add(onUpdate);
    }
    this.cache.set(resolved, entry);

    this.http.get(resolved, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        if (blob && blob.size > 0 && blob.type.startsWith('image/')) {
          entry.objectUrl = URL.createObjectURL(blob);
          entry.failed = false;
        } else {
          entry.failed = true;
        }
        this.finishEntry(entry);
      },
      error: () => {
        entry.failed = true;
        this.finishEntry(entry);
      }
    });

    return TRANSPARENT_IMAGE_PLACEHOLDER;
  }

  removeListener(rawUrl?: string | null, listener?: () => void): void {
    if (!rawUrl || !listener) {
      return;
    }
    const resolved = resolveImageUrl(rawUrl, '');
    const entry = resolved ? this.cache.get(resolved) : undefined;
    entry?.listeners.delete(listener);
  }

  ngOnDestroy(): void {
    for (const entry of this.cache.values()) {
      if (entry.objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(entry.objectUrl);
      }
      entry.listeners.clear();
    }
    this.cache.clear();
  }

  private requiresHeaderFetch(resolvedUrl: string): boolean {
    const lower = resolvedUrl.toLowerCase();
    return lower.startsWith('http') && lower.includes('.ngrok') && lower.includes('/api/');
  }

  private finishEntry(entry: CachedGatewayImage): void {
    entry.loading = false;
    const listeners = Array.from(entry.listeners);
    entry.listeners.clear();
    for (const notify of listeners) {
      notify();
    }
  }
}
