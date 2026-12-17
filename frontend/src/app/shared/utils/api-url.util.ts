import { environment } from '../../../environments/environment';

/**
 * Returns the configured API gateway base URL without any trailing slash.
 * Returns '' for same-origin proxy deployments (e.g., Docker Nginx).
 */
export function getApiBaseUrl(): string {
  return (environment.apiGatewayUrl || '').replace(/\/+$/, '');
}

/**
 * Resolves an API path (e.g. '/api/hotels') against the active environment gateway URL.
 */
export function buildApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}
