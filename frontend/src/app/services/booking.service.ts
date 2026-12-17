import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AdminBookingStats, AdminBookingTrend, AdminRecentBooking } from '../models/admin-dashboard.model';
import { buildApiUrl } from '../shared/utils/api-url.util';

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = buildApiUrl('/api');

  constructor(private http: HttpClient) {}

  createBooking(bookingData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/bookings`, bookingData);
  }

  getCustomerBookings(customerId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/bookings/customer/${customerId}`);
  }

  getBookingById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/bookings/${id}`);
  }

  getBookingByRef(bookingRef: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/bookings/ref/${bookingRef}`);
  }

  getProviderBookings(providerId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/bookings/provider/${providerId}`);
  }

  getHotelBookings(hotelId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/bookings/hotel/${hotelId}`);
  }

  getAllBookings(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/bookings/admin/all`);
  }

  confirmBooking(bookingId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/bookings/${bookingId}/confirm`, {});
  }

  cancelBooking(bookingId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/bookings/${bookingId}/cancel`, {});
  }

  getCancellationQuote(bookingRefOrId: string | number): Observable<any> {
    const endpoint = typeof bookingRefOrId === 'number'
      ? `${this.apiUrl}/bookings/${bookingRefOrId}/cancellation-quote`
      : `${this.apiUrl}/bookings/ref/${bookingRefOrId}/cancellation-quote`;
    return this.http.get<any>(endpoint);
  }

  checkInGuest(bookingRef: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/bookings/ref/${bookingRef}/check-in`, {});
  }

  checkOutGuest(bookingRef: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/bookings/ref/${bookingRef}/check-out`, {});
  }

  markNoShow(bookingRef: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/bookings/ref/${bookingRef}/no-show`, {});
  }

  getPaymentConfig(): Observable<{ keyId: string; currency: string }> {
    return this.http.get<{ keyId: string; currency: string }>(`${this.apiUrl}/payments/config`);
  }

  getPaymentByBookingRef(bookingRef: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/payments/booking/${bookingRef}`);
  }

  createPaymentOrder(orderData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/payments/create-order`, orderData);
  }

  verifyPaymentSignature(verificationData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/payments/verify`, verificationData);
  }

  processPayment(paymentData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/payments/process`, paymentData);
  }

  submitReview(reviewData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/reviews`, reviewData);
  }

  updateReview(reviewId: number, reviewData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/reviews/${reviewId}`, reviewData);
  }

  getMyReviews(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reviews/my`);
  }

  getReviews(serviceType: string, serviceId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reviews/service/${serviceType}/${serviceId}`);
  }

  getCustomerReviews(customerId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reviews/customer/${customerId}`);
  }

  getAllReviews(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/reviews/admin/all`);
  }

  deleteReview(reviewId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/reviews/${reviewId}`);
  }

  cancelOperatorSchedule(scheduleId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/bookings/operator/schedules/${scheduleId}/cancel`, {});
  }

  getOperatorScheduleCancellationStatus(scheduleId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/bookings/operator/schedules/${scheduleId}/cancellation-status`);
  }

  getAdminBookingStats(): Observable<AdminBookingStats> {
    return this.http.get<AdminBookingStats>(this.apiUrl + '/bookings/admin/stats');
  }

  getAdminBookingTrends(days = 7): Observable<AdminBookingTrend[]> {
    return this.http.get<AdminBookingTrend[]>(this.apiUrl + '/bookings/admin/trends?days=' + days);
  }

  getAdminRecentBookings(limit = 5): Observable<AdminRecentBooking[]> {
    return this.http.get<AdminRecentBooking[]>(this.apiUrl + '/bookings/admin/recent?limit=' + limit);
  }

  getAdminPaymentStats(): Observable<AdminPaymentStats> {
    return this.http.get<AdminPaymentStats>(this.apiUrl + '/payments/admin/stats');
  }

  getAdminRevenueTrends(days = 7): Observable<AdminDailyRevenueTrend[]> {
    return this.http.get<AdminDailyRevenueTrend[]>(this.apiUrl + '/payments/admin/revenue-trends?days=' + days);
  }

  getAdminReviewStats(): Observable<AdminReviewStats> {
    return this.http.get<AdminReviewStats>(this.apiUrl + '/reviews/admin/stats');
  }

  getAdminPendingReviews(page = 0, size = 10): Observable<AdminPendingReviewsPage> {
    return this.http.get<AdminPendingReviewsPage>(this.apiUrl + '/reviews/admin/pending?page=' + page + '&size=' + size);
  }

  getHotelRevenueSummary(request: { hotelId?: number; bookingRefs?: string[]; startDate: string; endDate: string }): Observable<HotelRevenueReportResponse> {
    return this.http.post<HotelRevenueReportResponse>(`${this.apiUrl}/payments/hotel/revenue-summary`, request);
  }

  /** Initiates an idempotent hotel reservation with inventory hold and guest allocations (WP-HB-06 / WP-HB-UI-05). */
  initiateHotelReservation(
    request: import('../models/hotel.model').HotelReservationInitiationRequest
  ): Observable<import('../models/hotel.model').HotelReservationInitiationResponse> {
    return this.http.post<import('../models/hotel.model').HotelReservationInitiationResponse>(
      `${this.apiUrl}/bookings/hotel-reservations`,
      request
    );
  }

  /** Fetches authoritative hotel reservation details, pricing snapshot, and lifecycle status by bookingRef. */
  getHotelReservationDetails(
    bookingRef: string
  ): Observable<import('../models/hotel.model').HotelReservationDetailResponse> {
    return this.http.get<import('../models/hotel.model').HotelReservationDetailResponse>(
      `${this.apiUrl}/bookings/ref/${encodeURIComponent(bookingRef)}/hotel-reservation-details`
    );
  }

  /** Fetches an authoritative HOTEL-only cancellation quote by booking ID. */
  getHotelCancellationQuoteById(
    bookingId: number
  ): Observable<
    import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationQuoteResponse
  > {
    return this.http.get<
      import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationQuoteResponse
    >(`${this.apiUrl}/bookings/hotel/${bookingId}/cancellation-quote`);
  }

  /** Fetches an authoritative HOTEL-only cancellation quote by booking reference. */
  getHotelCancellationQuoteByRef(
    bookingRef: string
  ): Observable<
    import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationQuoteResponse
  > {
    return this.http.get<
      import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationQuoteResponse
    >(`${this.apiUrl}/bookings/hotel/ref/${encodeURIComponent(bookingRef)}/cancellation-quote`);
  }

  /** Cancels a HOTEL booking via the isolated backend endpoint using booking ID. */
  cancelHotelBookingById(
    bookingId: number,
    request?: import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationRequest
  ): Observable<
    import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationResponse
  > {
    return this.http.put<
      import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationResponse
    >(`${this.apiUrl}/bookings/hotel/${bookingId}/cancel`, request ?? {});
  }

  /** Cancels a HOTEL booking via the isolated backend endpoint using booking reference. */
  cancelHotelBookingByRef(
    bookingRef: string,
    request?: import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationRequest
  ): Observable<
    import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationResponse
  > {
    return this.http.put<
      import('../features/traveller/bookings/models/hotel-cancellation.model').HotelCancellationResponse
    >(
      `${this.apiUrl}/bookings/hotel/ref/${encodeURIComponent(bookingRef)}/cancel`,
      request ?? {}
    );
  }
}


export interface AdminPaymentStats {
  currency: string;
  successfulCapturedCollections: number;
  processedRefunds: number;
  netCollections: number;
}

export interface AdminDailyRevenueTrend {
  date: string;
  capturedCollections: number;
  processedRefunds: number;
  netCollections: number;
  currency: string;
}


export interface AdminReviewStats {
  totalReviews: number;
  pendingReviews: number;
  approvedReviews: number;
  rejectedReviews: number;
}

export interface AdminPendingReview {
  id: number;
  customerName: string;
  customerId: number;
  serviceType: string;
  serviceId: number;
  bookingRef: string;
  rating: number;
  title: string | null;
  comment: string;
  createdAt: string;
  status: string | null;
}

export interface AdminPendingReviewsPage {
  content: AdminPendingReview[];
  pageable?: any;
  totalPages: number;
  totalElements: number;
  last: boolean;
  size: number;
  number: number;
  sort?: any;
  numberOfElements: number;
  first: boolean;
  empty: boolean;
}


export interface HotelRevenueDailyBreakdown {
  date: string;
  paymentAmount: number;
  refundAmount: number;
  netRevenue: number;
}

export interface HotelRevenueReportResponse {
  hotelId?: number;
  startDate: string;
  endDate: string;
  successfulPaymentsAmount: number;
  successfulPaymentsCount: number;
  processedRefundsAmount: number;
  processedRefundsCount: number;
  netRevenue: number;
  dailyBreakdown: HotelRevenueDailyBreakdown[];
}
