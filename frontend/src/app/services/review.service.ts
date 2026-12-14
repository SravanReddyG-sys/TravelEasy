import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';

export interface FeaturedReviewItem {
  id?: number;
  customerName: string;
  serviceType?: string;
  rating: number;
  comment: string;
  createdAt?: string;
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
}
