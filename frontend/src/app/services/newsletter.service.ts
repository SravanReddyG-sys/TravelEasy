import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { buildApiUrl } from '../shared/utils/api-url.util';

export interface NewsletterResponse {
  status: 'SUCCESS' | 'ALREADY_SUBSCRIBED' | 'INVALID_EMAIL' | 'UNSUBSCRIBED';
  message: string;
  email?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NewsletterService {
  private apiUrl = buildApiUrl('/api/newsletter');

  constructor(private http: HttpClient) {}

  subscribe(email: string): Observable<NewsletterResponse> {
    return this.http.post<NewsletterResponse>(`${this.apiUrl}/subscribe`, { email });
  }

  getStatus(email: string): Observable<{ email: string; status: string }> {
    return this.http.get<{ email: string; status: string }>(`${this.apiUrl}/status`, {
      params: { email }
    });
  }

  updateAuthenticatedPreference(subscribed: boolean): Observable<{ email: string; status: string; subscribed: boolean; message: string }> {
    return this.http.put<{ email: string; status: string; subscribed: boolean; message: string }>(
      `${this.apiUrl}/preference`,
      { subscribed }
    );
  }
}
