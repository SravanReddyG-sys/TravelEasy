import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { CoTraveller, TravellerPreferences, TravellerProfile } from '../models/traveller.model';
import { resolveImageUrl } from '../shared/utils/image-url.util';

@Injectable({
  providedIn: 'root'
})
export class TravellerService {
  private apiUrl = window.location.port === '4200' ? 'http://localhost:8080/api/traveller' : '/api/traveller';

  private profileSubject = new BehaviorSubject<TravellerProfile | null>(null);
  private preferencesSubject = new BehaviorSubject<TravellerPreferences | null>(null);
  private coTravellersSubject = new BehaviorSubject<CoTraveller[]>([]);
  private profileLoadedForUserId: number | null = null;

  public profile$ = this.profileSubject.asObservable();
  public preferences$ = this.preferencesSubject.asObservable();
  public coTravellers$ = this.coTravellersSubject.asObservable();

  constructor(private http: HttpClient) {}

  resolveAvatarUrl(rawUrl?: string | null): string {
    return resolveImageUrl(rawUrl, '');
  }

  getCachedProfile(): TravellerProfile | null {
    return this.profileSubject.value;
  }

  getCachedPreferences(): TravellerPreferences | null {
    return this.preferencesSubject.value;
  }

  getCachedCoTravellers(): CoTraveller[] {
    return this.coTravellersSubject.value;
  }

  clearSessionCache(): void {
    this.profileLoadedForUserId = null;
    this.profileSubject.next(null);
    this.preferencesSubject.next(null);
    this.coTravellersSubject.next([]);
  }

  ensureProfileLoaded(userId?: number | null): void {
    if (!userId) {
      this.clearSessionCache();
      return;
    }
    if (this.profileLoadedForUserId === userId && this.profileSubject.value) {
      return;
    }
    this.profileLoadedForUserId = userId;
    this.getProfile().pipe(catchError(() => of(null))).subscribe();
  }

  getDashboard(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/dashboard`);
  }

  getProfile(): Observable<TravellerProfile> {
    return this.http.get<TravellerProfile>(`${this.apiUrl}/profile`).pipe(
      tap(profile => {
        if (profile?.userId) {
          this.profileLoadedForUserId = profile.userId;
        }
        this.profileSubject.next(profile);
      })
    );
  }

  updateProfile(data: Partial<TravellerProfile>): Observable<TravellerProfile> {
    return this.http.put<TravellerProfile>(`${this.apiUrl}/profile`, data).pipe(
      tap(profile => this.profileSubject.next(profile))
    );
  }

  uploadProfilePicture(file: File): Observable<TravellerProfile> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<TravellerProfile>(`${this.apiUrl}/profile/picture`, formData).pipe(
      tap(profile => this.profileSubject.next(profile))
    );
  }

  deleteProfilePicture(): Observable<TravellerProfile> {
    return this.http.delete<TravellerProfile>(`${this.apiUrl}/profile/picture`).pipe(
      tap(profile => this.profileSubject.next(profile))
    );
  }

  getPreferences(): Observable<TravellerPreferences> {
    return this.http.get<TravellerPreferences>(`${this.apiUrl}/preferences`).pipe(
      tap(prefs => this.preferencesSubject.next(prefs))
    );
  }

  updatePreferences(data: Partial<TravellerPreferences>): Observable<TravellerPreferences> {
    return this.http.put<TravellerPreferences>(`${this.apiUrl}/preferences`, data).pipe(
      tap(prefs => this.preferencesSubject.next(prefs))
    );
  }

  getCoTravellers(): Observable<CoTraveller[]> {
    return this.http.get<CoTraveller[]>(`${this.apiUrl}/co-travellers`).pipe(
      tap(list => this.coTravellersSubject.next(list || []))
    );
  }

  createCoTraveller(data: CoTraveller): Observable<CoTraveller> {
    return this.http.post<CoTraveller>(`${this.apiUrl}/co-travellers`, data).pipe(
      tap(created => {
        const next = [...this.coTravellersSubject.value, created];
        this.coTravellersSubject.next(next);
      })
    );
  }

  updateCoTraveller(id: number, data: CoTraveller): Observable<CoTraveller> {
    return this.http.put<CoTraveller>(`${this.apiUrl}/co-travellers/${id}`, data).pipe(
      tap(updated => {
        const next = this.coTravellersSubject.value.map(item => item.id === id ? updated : item);
        this.coTravellersSubject.next(next);
      })
    );
  }

  deleteCoTraveller(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/co-travellers/${id}`).pipe(
      tap(() => {
        const next = this.coTravellersSubject.value.filter(item => item.id !== id);
        this.coTravellersSubject.next(next);
      })
    );
  }

  getFavourites(type?: string): Observable<any[]> {
    const url = type ? `${this.apiUrl}/favourites?type=${type}` : `${this.apiUrl}/favourites`;
    return this.http.get<any[]>(url);
  }

  addFavourite(data: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/favourites`, data);
  }

  deleteFavourite(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/favourites/${id}`);
  }

  getSupportTickets(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/support/tickets`);
  }

  createSupportTicket(data: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/support/tickets`, data);
  }

  closeSupportTicket(id: number): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/support/tickets/${id}/close`, {});
  }
}
