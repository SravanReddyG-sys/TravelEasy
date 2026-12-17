import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';
import { buildApiUrl } from '../shared/utils/api-url.util';

export interface PublicContactRequest {
  name: string;
  email: string;
  phone?: string;
  category: string;
  subject: string;
  message: string;
}

export interface PublicContactResponse {
  status: string;
  referenceCode: string;
  category?: string;
  message: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContactInquiryService {
  private readonly apiUrl = buildApiUrl('/api/notifications/public/contact');

  constructor(private http: HttpClient) {}

  submitInquiry(payload: PublicContactRequest): Observable<PublicContactResponse> {
    return this.http.post<PublicContactResponse>(this.apiUrl, payload).pipe(
      timeout(8000)
    );
  }
}
