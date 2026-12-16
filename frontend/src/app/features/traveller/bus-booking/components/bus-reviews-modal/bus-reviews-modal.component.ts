import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PublicServiceReviewItem } from '../../../../../services/review.service';
import { HotelBookingReviewSummary } from '../../../bookings/models/hotel-booking-view.model';
import { buildHotelReviewSummary } from '../../../bookings/utils/hotel-booking-presenter.util';

@Component({
  selector: 'app-bus-reviews-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div *ngIf="showModal" class="modal fade show d-block bg-dark bg-opacity-50" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="busReviewsModalTitle">
      <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
        <div class="modal-content rounded-4 border-0 shadow-lg">
          <div class="modal-header bg-white border-bottom px-4 py-3">
            <div>
              <h5 id="busReviewsModalTitle" class="modal-title fw-bold text-navy mb-0">
                <i class="fa-solid fa-star text-warning me-2"></i>Passenger Reviews
              </h5>
              <div class="text-muted smaller">{{ busTitle }}</div>
            </div>
            <button type="button" class="btn-close shadow-none" aria-label="Close passenger reviews" (click)="closeModal.emit()"></button>
          </div>

          <div class="modal-body p-4">
            <div *ngIf="isLoading" class="py-5 text-center text-muted small">
              <span class="spinner-border spinner-border-sm me-2 text-primary" role="status"></span>
              Loading passenger reviews...
            </div>

            <div *ngIf="!isLoading && errorMessage" class="alert alert-light border rounded-4 p-4 text-center mb-0">
              <i class="fa-solid fa-circle-exclamation text-warning fs-4 mb-2 d-block"></i>
              <div class="fw-semibold text-navy small mb-1">{{ errorMessage }}</div>
              <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-4 mt-2 fw-semibold" (click)="retryLoad.emit()">
                <i class="fa-solid fa-rotate-right me-1"></i>Retry
              </button>
            </div>

            <div *ngIf="!isLoading && !errorMessage && reviews.length === 0" class="py-5 text-center">
              <div class="fw-bold text-navy mb-1">No passenger reviews yet</div>
              <p class="text-secondary small mb-0">Reviews appear here once verified travellers complete journeys on this bus.</p>
            </div>

            <ng-container *ngIf="!isLoading && !errorMessage && reviews.length > 0 && summary">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 rounded-4 bg-light border mb-3">
                <div class="d-flex align-items-center gap-3">
                  <div class="fs-2 fw-bold text-navy">{{ summary.formattedRating }}<span class="fs-6 text-muted fw-normal">/5</span></div>
                  <div>
                    <div class="text-warning small">
                      <i
                        *ngFor="let star of summary.stars"
                        class="fa-star me-1"
                        [class.fa-solid]="star === 'full' || star === 'half'"
                        [class.fa-star-half-stroke]="star === 'half'"
                        [class.fa-regular]="star === 'empty'"
                      ></i>
                    </div>
                    <div class="smaller text-secondary fw-semibold">
                      {{ summary.formattedReviewCount }} verified {{ summary.reviewCount === 1 ? 'review' : 'reviews' }}
                    </div>
                  </div>
                </div>

                <div class="d-flex align-items-center gap-2">
                  <label for="busReviewSort" class="smaller text-muted fw-semibold mb-0">Sort:</label>
                  <select id="busReviewSort" class="form-select form-select-sm rounded-pill px-3" [(ngModel)]="sortBy" (ngModelChange)="rebuildSortedReviews()">
                    <option value="newest">Newest First</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                  </select>
                </div>
              </div>

              <div class="d-flex flex-column gap-3">
                <article *ngFor="let rev of sortedReviews" class="p-3 rounded-4 border bg-white">
                  <div class="d-flex justify-content-between align-items-start gap-2 flex-wrap mb-2">
                    <div class="d-flex align-items-center gap-2">
                      <div class="bus-reviewer-avatar">{{ getInitials(rev.customerName) }}</div>
                      <div>
                        <div class="d-flex align-items-center gap-2 flex-wrap">
                          <span class="fw-bold text-navy small">{{ rev.customerName || 'TravelEasy Traveller' }}</span>
                          <span *ngIf="rev.verifiedTrip !== false" class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 smaller fw-semibold">
                            <i class="fa-solid fa-circle-check me-1"></i>Verified Trip
                          </span>
                        </div>
                        <div class="smaller text-muted">
                          {{ rev.createdAt | date:'mediumDate' }}
                          <span *ngIf="rev.serviceTitle"> • {{ rev.serviceTitle }}</span>
                        </div>
                      </div>
                    </div>

                    <span class="badge bg-warning bg-opacity-25 text-dark fw-bold smaller py-1 px-2 rounded-2">
                      ★ {{ rev.rating }}.0
                    </span>
                  </div>
                  <p class="small text-dark mb-0" style="white-space: pre-line;">{{ rev.comment }}</p>
                </article>
              </div>
            </ng-container>
          </div>

          <div class="modal-footer bg-light border-top px-4 py-2">
            <button type="button" class="btn btn-secondary btn-sm rounded-pill px-4 fw-semibold" (click)="closeModal.emit()">Close</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .text-navy { color: #0F172A; }
    .smaller { font-size: 0.78rem; }
    .bus-reviewer-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #E0F2FE;
      color: #0369A1;
      font-weight: 700;
      font-size: 0.8rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
  `]
})
export class BusReviewsModalComponent implements OnChanges {
  @Input() showModal = false;
  @Input() busTitle = '';
  @Input() reviews: PublicServiceReviewItem[] = [];
  @Input() isLoading = false;
  @Input() errorMessage: string | null = null;

  @Output() closeModal = new EventEmitter<void>();
  @Output() retryLoad = new EventEmitter<void>();

  sortBy: 'newest' | 'highest' | 'lowest' = 'newest';
  summary: HotelBookingReviewSummary | null = null;
  sortedReviews: PublicServiceReviewItem[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['reviews']) {
      this.summary = buildHotelReviewSummary(this.reviews);
      this.rebuildSortedReviews();
    }
  }

  rebuildSortedReviews(): void {
    const copy = Array.isArray(this.reviews) ? [...this.reviews] : [];
    copy.sort((a, b) => {
      if (this.sortBy === 'highest') {
        const diff = Number(b.rating || 0) - Number(a.rating || 0);
        if (diff !== 0) return diff;
      } else if (this.sortBy === 'lowest') {
        const diff = Number(a.rating || 0) - Number(b.rating || 0);
        if (diff !== 0) return diff;
      }
      const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
      return timeB - timeA;
    });
    this.sortedReviews = copy;
  }

  getInitials(name?: string | null): string {
    const clean = (name || 'Traveller').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.substring(0, 2).toUpperCase() || 'TR';
  }
}
