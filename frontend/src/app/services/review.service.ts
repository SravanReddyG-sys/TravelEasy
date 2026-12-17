import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

export type PlatformExperienceCategory =
  | 'OVERALL'
  | 'BOOKING_FLOW'
  | 'PAYMENTS'
  | 'CUSTOMER_SUPPORT'
  | 'UX';

export const PLATFORM_EXPERIENCE_CATEGORIES: ReadonlyArray<{ value: PlatformExperienceCategory; label: string }> = [
  { value: 'OVERALL', label: 'Overall TravelEasy Experience' },
  { value: 'BOOKING_FLOW', label: 'Search & Booking Flow' },
  { value: 'PAYMENTS', label: 'Payments & Checkout' },
  { value: 'CUSTOMER_SUPPORT', label: 'Customer Support' },
  { value: 'UX', label: 'Interface & Ease of Use' }
];

export interface FeaturedReviewItem {
  id?: number;
  customerName: string;
  serviceType?: string;
  serviceTitle?: string;
  experienceCategory?: string;
  verifiedTrip?: boolean;
  rating: number;
  comment: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceRatingSummaryItem {
  averageRating: number;
  reviewCount: number;
}

export interface BusReviewTargetsPayload {
  busId: number;
  scheduleIds: number[];
}

export interface PublicServiceReviewItem {
  id: number;
  customerName: string;
  serviceType: string;
  serviceId: number;
  busId?: number | null;
  serviceTitle?: string | null;
  verifiedTrip?: boolean | null;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string | null;
}

export interface TravellerReviewRecord {
  id: number;
  bookingRef?: string | null;
  customerId: number;
  customerName: string;
  serviceType: string;
  serviceId?: number | null;
  serviceTitle?: string | null;
  experienceCategory?: string | null;
  verifiedTrip?: boolean | null;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  private apiUrl = typeof window !== 'undefined' && window.location.port === '4200'
    ? 'http://localhost:8080/api/reviews'
    : '/api/reviews';

  constructor(private http: HttpClient) {}

  getFeaturedReviews(limit: number = 9): Observable<FeaturedReviewItem[]> {
    return this.http.get<FeaturedReviewItem[]>(`${this.apiUrl}/public/featured?limit=${limit}`).pipe(
      timeout(4000),
      catchError(() => of([]))
    );
  }

  getServiceReviews(serviceType: 'BUS' | 'HOTEL', serviceId: number): Observable<PublicServiceReviewItem[]> {
    return this.http.get<PublicServiceReviewItem[]>(`${this.apiUrl}/service/${serviceType}/${serviceId}`).pipe(
      timeout(4000)
    );
  }

  getHotelBatchSummaries(hotelIds: number[]): Observable<Record<string, ServiceRatingSummaryItem>> {
    const cleanIds = Array.from(new Set((hotelIds || []).map(Number).filter(id => id > 0)));
    if (cleanIds.length === 0) {
      return of({});
    }
    return this.http.post<Record<string, ServiceRatingSummaryItem>>(
      `${this.apiUrl}/service/HOTEL/batch-summary`,
      cleanIds
    ).pipe(
      timeout(4000),
      catchError(() => of({}))
    );
  }

  getHotelReviewsByIds(hotelIds: number[]): Observable<PublicServiceReviewItem[]> {
    const cleanIds = Array.from(new Set((hotelIds || []).map(Number).filter(id => id > 0)));
    if (cleanIds.length === 0) {
      return of([]);
    }
    return this.http.post<PublicServiceReviewItem[]>(
      `${this.apiUrl}/service/HOTEL/by-hotels`,
      cleanIds
    ).pipe(
      timeout(5000)
    );
  }

  getBusBatchSummaries(targets: BusReviewTargetsPayload[]): Observable<Record<string, ServiceRatingSummaryItem>> {
    const cleanTargets = (targets || [])
      .filter(t => t && Number(t.busId) > 0)
      .map(t => ({
        busId: Number(t.busId),
        scheduleIds: Array.from(new Set((t.scheduleIds || []).map(Number).filter(id => id > 0)))
      }));
    if (cleanTargets.length === 0) {
      return of({});
    }
    return this.http.post<Record<string, ServiceRatingSummaryItem>>(
      `${this.apiUrl}/service/BUS/batch-summary`,
      cleanTargets
    ).pipe(
      timeout(4000),
      catchError(() => of({}))
    );
  }

  getBusReviewsByTargetsBatch(targets: BusReviewTargetsPayload[]): Observable<PublicServiceReviewItem[]> {
    const cleanTargets = (targets || [])
      .filter(t => t && Number(t.busId) > 0)
      .map(t => ({
        busId: Number(t.busId),
        scheduleIds: Array.from(new Set((t.scheduleIds || []).map(Number).filter(id => id > 0)))
      }));
    if (cleanTargets.length === 0) {
      return of([]);
    }
    return this.http.post<PublicServiceReviewItem[]>(
      `${this.apiUrl}/service/BUS/by-targets-batch`,
      cleanTargets
    ).pipe(
      timeout(5000)
    );
  }

  getMyReviews(): Observable<TravellerReviewRecord[]> {
    return this.http.get<TravellerReviewRecord[]>(`${this.apiUrl}/my`);
  }

  submitReview(payload: {
    bookingRef?: string | null;
    serviceType: 'BUS' | 'HOTEL' | 'PLATFORM';
    serviceId?: number | null;
    serviceTitle?: string | null;
    experienceCategory?: string | null;
    rating: number;
    comment: string;
  }): Observable<TravellerReviewRecord> {
    return this.http.post<TravellerReviewRecord>(this.apiUrl, payload);
  }

  updateReview(
    reviewId: number,
    payload: {
      rating: number;
      comment: string;
      experienceCategory?: string | null;
    }
  ): Observable<TravellerReviewRecord> {
    return this.http.put<TravellerReviewRecord>(`${this.apiUrl}/${reviewId}`, payload);
  }
}
