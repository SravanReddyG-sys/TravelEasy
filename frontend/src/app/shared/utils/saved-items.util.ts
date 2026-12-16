import { Destination } from '../../models/destination.model';
import { HotelDetailsResponseDto } from '../../models/hotel.model';
import { DEFAULT_HOTEL_PLACEHOLDER, resolveImageUrl } from './image-url.util';

export const DEFAULT_DESTINATION_PLACEHOLDER = 'assets/images/travel-hero.png';
export const DEFAULT_BUS_PLACEHOLDER = 'assets/images/travel-easy-bus.png';

export type SavedCategoryFilter = '' | 'DESTINATION' | 'BUS' | 'HOTEL';
export type SavedCardCategoryKey = 'DESTINATION' | 'BUS' | 'HOTEL';

export interface SavedCategoryCounts {
  all: number;
  destination: number;
  bus: number;
  hotel: number;
}

export interface SavedCardViewModel {
  id: number;
  rawItemType: string;
  categoryKey: SavedCardCategoryKey;
  categoryLabel: 'Destination' | 'Bus' | 'Hotel';
  imageUrl: string;
  fallbackImageUrl: string;
  title: string;
  subtitleTags: string[];
  description: string;
  routeText: string;
  busType: string;
  location: string;
  actionLabel: 'View Destination' | 'Search Buses' | 'View Hotel';
  raw: any;
}

export function parseFavouriteMetadataObject(fav: any): Record<string, any> {
  if (!fav?.metadataJson) {
    return {};
  }
  if (typeof fav.metadataJson === 'object') {
    return fav.metadataJson;
  }
  try {
    const parsed = JSON.parse(fav.metadataJson);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function sortFavouritesMostRecentFirst(items: any[]): any[] {
  if (!Array.isArray(items) || items.length <= 1) {
    return Array.isArray(items) ? [...items] : [];
  }
  return [...items].sort((a, b) => {
    const timeA = a?.createdAt ? Date.parse(a.createdAt) : NaN;
    const timeB = b?.createdAt ? Date.parse(b.createdAt) : NaN;
    const hasTimeA = Number.isFinite(timeA);
    const hasTimeB = Number.isFinite(timeB);

    if (hasTimeA && hasTimeB && timeB !== timeA) {
      return timeB - timeA;
    }
    if (hasTimeA !== hasTimeB) {
      return hasTimeB ? 1 : -1;
    }

    const idA = Number(a?.id ?? 0);
    const idB = Number(b?.id ?? 0);
    if (Number.isFinite(idA) && Number.isFinite(idB) && idB !== idA) {
      return idB - idA;
    }
    return 0;
  });
}

export function normalizeSavedCategoryKey(itemType?: string | null): SavedCardCategoryKey {
  const upper = (itemType || '').trim().toUpperCase();
  if (upper === 'DESTINATION') {
    return 'DESTINATION';
  }
  if (upper === 'BUS' || upper === 'ROUTE') {
    return 'BUS';
  }
  return 'HOTEL';
}

export function computeSavedCategoryCounts(items: any[]): SavedCategoryCounts {
  const counts: SavedCategoryCounts = {
    all: 0,
    destination: 0,
    bus: 0,
    hotel: 0
  };
  for (const item of items || []) {
    const upper = (item?.itemType || '').trim().toUpperCase();
    counts.all += 1;
    if (upper === 'DESTINATION') {
      counts.destination += 1;
    } else if (upper === 'BUS' || upper === 'ROUTE') {
      counts.bus += 1;
    } else if (upper === 'HOTEL') {
      counts.hotel += 1;
    }
  }
  return counts;
}

export function filterFavouritesByCategory(items: any[], filter: string): any[] {
  if (!Array.isArray(items)) {
    return [];
  }
  if (!filter) {
    return items;
  }
  if (filter === 'BUS') {
    return items.filter((item: any) => {
      const upper = (item?.itemType || '').trim().toUpperCase();
      return upper === 'BUS' || upper === 'ROUTE';
    });
  }
  return items.filter((item: any) => (item?.itemType || '').trim().toUpperCase() === filter);
}

function splitTagString(rawTags: string): string[] {
  if (!rawTags || typeof rawTags !== 'string') {
    return [];
  }
  return rawTags
    .split(/[·•,|]/g)
    .map(tag => tag.trim())
    .filter(Boolean);
}

function extractBusDetails(fav: any, meta: Record<string, any>): {
  operatorName: string;
  routeText: string;
  busType: string;
} {
  const metaOperator = typeof meta['operatorName'] === 'string' ? meta['operatorName'].trim() : '';
  const operatorName = metaOperator || (fav?.title || '').trim() || 'Bus Route';

  const metaOrigin = typeof meta['origin'] === 'string' ? meta['origin'].trim() : '';
  const metaDest = typeof meta['destination'] === 'string' ? meta['destination'].trim() : '';

  let origin = metaOrigin;
  let destination = metaDest;

  const subtitle = (fav?.subtitle || '').trim();
  const title = (fav?.title || '').trim();

  if (!origin || !destination) {
    const combinedText = `${subtitle} ${title}`.trim();
    const match = combinedText.match(/([A-Za-z0-9\s.-]+?)\s+(?:to|->|→)\s+([A-Za-z0-9\s.-]+?)(?:\s*\(|$)/i);
    if (match) {
      origin = origin || match[1].trim();
      destination = destination || match[2].trim();
    }
  }

  let busType = typeof meta['busType'] === 'string' ? meta['busType'].trim() : '';
  if (!busType && subtitle) {
    const parenMatch = subtitle.match(/\(([^)]+)\)\s*$/);
    if (parenMatch) {
      busType = parenMatch[1].trim();
    }
  }

  const routeText = origin && destination
    ? `${origin} \u2192 ${destination}`
    : subtitle.replace(/\s*\([^)]+\)\s*$/, '').trim();

  return { operatorName, routeText, busType };
}

function extractHotelLocation(fav: any, meta: Record<string, any>): string {
  const address = typeof meta['address'] === 'string' ? meta['address'].trim() : '';
  const city = typeof meta['city'] === 'string' ? meta['city'].trim() : '';
  if (address && city) {
    return address.toLowerCase().includes(city.toLowerCase()) ? address : `${address}, ${city}`;
  }
  if (city || address) {
    return city || address;
  }
  return (fav?.subtitle || '').trim();
}

export interface SavedCardMediaContext {
  busFleetMap?: Map<number, any>;
  busImagesByScheduleId?: Record<number, string>;
  hotelDetailsCache?: Record<number, HotelDetailsResponseDto>;
}

export function extractPrimaryHotelHeroImageUrl(hotelDetails?: HotelDetailsResponseDto | null): string {
  if (!hotelDetails) {
    return '';
  }
  const images = Array.isArray(hotelDetails.images) ? [...hotelDetails.images] : [];
  if (images.length > 0) {
    images.sort((a, b) => {
      const aCover = Boolean(a?.isCover || a?.cover);
      const bCover = Boolean(b?.isCover || b?.cover);
      if (aCover !== bCover) {
        return aCover ? -1 : 1;
      }
      return (a?.displayOrder ?? 0) - (b?.displayOrder ?? 0);
    });
    const bestImage = images.find(img => typeof img?.imageUrl === 'string' && img.imageUrl.trim().length > 0);
    if (bestImage?.imageUrl) {
      return bestImage.imageUrl.trim();
    }
  }
  const dtoImage = hotelDetails.hotel?.imageUrl;
  return typeof dtoImage === 'string' && dtoImage.trim().length > 0 ? dtoImage.trim() : '';
}

export function buildSavedCardViewModel(
  fav: any,
  destinationsCatalog: Destination[],
  mediaContext?: SavedCardMediaContext
): SavedCardViewModel {
  const rawItemType = (fav?.itemType || '').trim().toUpperCase();
  const meta = parseFavouriteMetadataObject(fav);
  const id = Number(fav?.id ?? 0);

  if (rawItemType === 'DESTINATION') {
    const slug = typeof meta['slug'] === 'string' ? meta['slug'].trim().toLowerCase() : '';
    const titleLower = (fav?.title || '').trim().toLowerCase();
    const matchedDest = (destinationsCatalog || []).find(
      d => (slug && d.id.toLowerCase() === slug) || d.name.toLowerCase() === titleLower
    );

    const rawImage = matchedDest?.image || (typeof meta['image'] === 'string' ? meta['image'] : '');
    const tagsSource = matchedDest?.tags || (typeof meta['tags'] === 'string' ? meta['tags'] : '') || fav?.subtitle || '';
    const description = (matchedDest?.description || (typeof meta['description'] === 'string' ? meta['description'] : '') || '').trim();

    return {
      id,
      rawItemType,
      categoryKey: 'DESTINATION',
      categoryLabel: 'Destination',
      imageUrl: resolveImageUrl(rawImage, DEFAULT_DESTINATION_PLACEHOLDER),
      fallbackImageUrl: DEFAULT_DESTINATION_PLACEHOLDER,
      title: matchedDest?.name || (fav?.title || '').trim() || 'Saved Destination',
      subtitleTags: splitTagString(tagsSource),
      description,
      routeText: '',
      busType: '',
      location: '',
      actionLabel: 'View Destination',
      raw: fav
    };
  }

  if (rawItemType === 'BUS' || rawItemType === 'ROUTE') {
    const { operatorName, routeText, busType } = extractBusDetails(fav, meta);
    const scheduleId = Number(meta['scheduleId'] ?? fav?.itemId ?? 0);
    const busId = Number(meta['busId'] ?? 0);
    const scheduleImg = Number.isFinite(scheduleId) && scheduleId > 0
      ? mediaContext?.busImagesByScheduleId?.[scheduleId]
      : '';
    const fleetBus = Number.isFinite(busId) && busId > 0
      ? mediaContext?.busFleetMap?.get(busId)
      : null;
    const fleetImg = fleetBus?.exteriorImageUrl || fleetBus?.imageUrl || '';
    const metaImg = typeof meta['imageUrl'] === 'string' && meta['imageUrl'].trim()
      ? meta['imageUrl']
      : (typeof meta['exteriorImageUrl'] === 'string' ? meta['exteriorImageUrl'] : '');
    const rawImage = (typeof scheduleImg === 'string' && scheduleImg.trim())
      || (typeof fleetImg === 'string' && fleetImg.trim())
      || metaImg
      || '';

    return {
      id,
      rawItemType,
      categoryKey: 'BUS',
      categoryLabel: 'Bus',
      imageUrl: resolveImageUrl(rawImage, DEFAULT_BUS_PLACEHOLDER),
      fallbackImageUrl: DEFAULT_BUS_PLACEHOLDER,
      title: operatorName,
      subtitleTags: [],
      description: '',
      routeText,
      busType,
      location: '',
      actionLabel: 'Search Buses',
      raw: fav
    };
  }

  const hotelId = Number(meta['hotelId'] ?? fav?.itemId ?? 0);
  const cachedHotelDetails = Number.isFinite(hotelId) && hotelId > 0
    ? mediaContext?.hotelDetailsCache?.[hotelId]
    : undefined;
  const authoritativeHeroImg = extractPrimaryHotelHeroImageUrl(cachedHotelDetails);
  const rawHotelImage = authoritativeHeroImg
    || (typeof meta['imageUrl'] === 'string' && meta['imageUrl'].trim() ? meta['imageUrl'] : '')
    || (typeof meta['coverImageUrl'] === 'string' && meta['coverImageUrl'].trim() ? meta['coverImageUrl'] : '');

  return {
    id,
    rawItemType: rawItemType || 'HOTEL',
    categoryKey: 'HOTEL',
    categoryLabel: 'Hotel',
    imageUrl: resolveImageUrl(rawHotelImage, DEFAULT_HOTEL_PLACEHOLDER),
    fallbackImageUrl: DEFAULT_HOTEL_PLACEHOLDER,
    title: (fav?.title || '').trim() || 'Saved Hotel',
    subtitleTags: [],
    description: '',
    routeText: '',
    busType: '',
    location: extractHotelLocation(fav, meta),
    actionLabel: 'View Hotel',
    raw: fav
  };
}
