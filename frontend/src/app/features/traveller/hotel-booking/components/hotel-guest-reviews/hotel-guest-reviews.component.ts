import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PublicServiceReviewItem } from '../../../../../services/review.service';
import { buildHotelReviewSummary } from '../../../bookings/utils/hotel-booking-presenter.util';
import { HotelBookingReviewSummary } from '../../../bookings/models/hotel-booking-view.model';

export type HotelReviewStarFilter = 'ALL' | '5' | '4' | '3_OR_BELOW';
export type HotelReviewSortOption = 'newest' | 'highest' | 'lowest';

interface RatingBarRow {
  star: number;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-hotel-guest-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section id="hotel-guest-reviews" class="guest-reviews-section bg-white rounded-4 border shadow-sm p-3 p-md-4 mt-4" aria-labelledby="guest-reviews-heading">
      <!-- Header -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
        <div>
          <div class="d-flex align-items-center gap-2">
            <h4 id="guest-reviews-heading" class="fw-bold text-navy mb-0">Guest Reviews &amp; Ratings</h4>
            <span *ngIf="summary" class="badge rounded-pill bg-light text-navy border small fw-semibold">
              {{ summary.reviewCount }}
            </span>
          </div>
          <div class="text-muted smaller mt-1">
            Verified feedback from travellers who completed stays{{ hotelName ? ' at ' + hotelName : '' }}
          </div>
        </div>
        <span class="verified-source-pill">
          <i class="fa-solid fa-shield-check me-1" aria-hidden="true"></i>Verified Guest Stays
        </span>
      </div>

      <!-- Loading State -->
      <div *ngIf="isLoading" class="py-4 text-center text-muted small">
        <span class="spinner-border spinner-border-sm me-2 text-teal" role="status" aria-hidden="true"></span>
        Loading guest reviews...
      </div>

      <!-- Error State (Non-blocking with Retry) -->
      <div *ngIf="!isLoading && errorMessage" class="alert alert-light border rounded-4 p-4 text-center mb-0" role="alert">
        <i class="fa-solid fa-circle-exclamation text-warning fs-4 mb-2 d-block" aria-hidden="true"></i>
        <div class="fw-semibold text-navy small mb-1">{{ errorMessage }}</div>
        <div class="text-muted smaller mb-3">You can continue selecting rooms and booking while we retry loading reviews.</div>
        <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-4 fw-semibold" (click)="retryLoad.emit()">
          <i class="fa-solid fa-rotate-right me-1" aria-hidden="true"></i>Retry Loading Reviews
        </button>
      </div>

      <!-- Empty State -->
      <div *ngIf="!isLoading && !errorMessage && reviews.length === 0" class="py-4 text-center">
        <div class="empty-reviews-icon mx-auto mb-2">
          <i class="fa-regular fa-star" aria-hidden="true"></i>
        </div>
        <h6 class="fw-bold text-navy mb-1">No guest reviews yet</h6>
        <p class="text-secondary small mb-0">
          Travellers can rate and review their stay from <strong>My Bookings</strong> once check-out is completed.
        </p>
      </div>

      <!-- Loaded Reviews Summary + List -->
      <ng-container *ngIf="!isLoading && !errorMessage && reviews.length > 0 && summary">
        <div class="row g-4 align-items-center mb-4">
          <!-- Overall Score Box -->
          <div class="col-md-4">
            <div class="score-summary-card p-3 rounded-4 border text-center">
              <div class="score-number fw-bold text-navy">{{ summary.formattedRating }}<span class="fs-6 text-muted fw-normal"> / 5</span></div>
              <div class="text-warning my-1 fs-6" [attr.aria-label]="summary.formattedRating + ' out of 5 stars'">
                <i
                  *ngFor="let star of summary.stars"
                  class="fa-star me-1"
                  [class.fa-solid]="star === 'full' || star === 'half'"
                  [class.fa-star-half-stroke]="star === 'half'"
                  [class.fa-regular]="star === 'empty'"
                ></i>
              </div>
              <div class="text-secondary small fw-semibold">
                Based on {{ summary.formattedReviewCount }} {{ summary.reviewCount === 1 ? 'review' : 'reviews' }}
              </div>
            </div>
          </div>

          <!-- Star Distribution Bars -->
          <div class="col-md-8">
            <div class="d-flex flex-column gap-2">
              <div *ngFor="let bar of ratingBars" class="d-flex align-items-center gap-2 smaller">
                <span class="star-bar-label fw-semibold text-navy">{{ bar.star }} <i class="fa-solid fa-star text-warning" aria-hidden="true"></i></span>
                <div class="progress flex-grow-1 rating-progress" role="progressbar" [attr.aria-valuenow]="bar.percent" aria-valuemin="0" aria-valuemax="100">
                  <div class="progress-bar bg-warning" [style.width.%]="bar.percent"></div>
                </div>
                <span class="star-bar-count text-muted text-end">{{ bar.count }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Filters & Sort Strip -->
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
          <div class="d-flex flex-wrap align-items-center gap-2" role="group" aria-label="Filter reviews by star rating">
            <button
              type="button"
              class="btn btn-xs rounded-pill px-3 py-1 fw-semibold"
              [class.btn-teal]="starFilter === 'ALL'"
              [class.btn-outline-secondary]="starFilter !== 'ALL'"
              (click)="setStarFilter('ALL')"
            >
              All ({{ reviews.length }})
            </button>
            <button
              type="button"
              class="btn btn-xs rounded-pill px-3 py-1 fw-semibold"
              [class.btn-teal]="starFilter === '5'"
              [class.btn-outline-secondary]="starFilter !== '5'"
              (click)="setStarFilter('5')"
            >
              5 <i class="fa-solid fa-star text-warning" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              class="btn btn-xs rounded-pill px-3 py-1 fw-semibold"
              [class.btn-teal]="starFilter === '4'"
              [class.btn-outline-secondary]="starFilter !== '4'"
              (click)="setStarFilter('4')"
            >
              4 <i class="fa-solid fa-star text-warning" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              class="btn btn-xs rounded-pill px-3 py-1 fw-semibold"
              [class.btn-teal]="starFilter === '3_OR_BELOW'"
              [class.btn-outline-secondary]="starFilter !== '3_OR_BELOW'"
              (click)="setStarFilter('3_OR_BELOW')"
            >
              3 <i class="fa-solid fa-star text-warning" aria-hidden="true"></i> &amp; Below
            </button>
          </div>

          <div class="d-flex align-items-center gap-2">
            <label for="hotelReviewSort" class="smaller text-muted fw-semibold mb-0">Sort:</label>
            <select
              id="hotelReviewSort"
              class="form-select form-select-sm rounded-pill px-3 review-sort-select"
              [(ngModel)]="sortBy"
              (ngModelChange)="rebuildVisibleReviews()"
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </div>
        </div>

        <!-- Empty Filter State -->
        <div *ngIf="filteredReviews.length === 0" class="py-4 text-center">
          <div class="fw-semibold text-navy small mb-1">No reviews match this rating filter</div>
          <p class="text-muted smaller mb-3">Try viewing all ratings to read other verified guest experiences.</p>
          <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 fw-semibold" (click)="setStarFilter('ALL')">
            Show All Reviews
          </button>
        </div>

        <!-- Review Cards -->
        <div *ngIf="filteredReviews.length > 0" class="d-flex flex-column gap-3">
          <article *ngFor="let rev of visibleReviews" class="review-item-card p-3 rounded-4 border bg-light bg-opacity-50">
            <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-2">
              <div class="d-flex align-items-center gap-2">
                <div class="reviewer-avatar">{{ getInitials(rev.customerName) }}</div>
                <div>
                  <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="fw-bold text-navy small">{{ rev.customerName || 'TravelEasy Traveller' }}</span>
                    <span *ngIf="rev.verifiedTrip !== false" class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 smaller fw-semibold">
                      <i class="fa-solid fa-circle-check me-1" aria-hidden="true"></i>Verified Stay
                    </span>
                  </div>
                  <div class="smaller text-muted">
                    {{ rev.createdAt | date:'mediumDate' }}
                    <span *ngIf="rev.updatedAt"> • Edited {{ rev.updatedAt | date:'mediumDate' }}</span>
                  </div>
                </div>
              </div>

              <div class="review-stars-pill" [attr.aria-label]="rev.rating + ' out of 5 stars'">
                <i
                  *ngFor="let s of [1, 2, 3, 4, 5]"
                  [class]="s <= rev.rating ? 'fa-solid fa-star text-warning' : 'fa-regular fa-star text-muted'"
                ></i>
                <span class="fw-bold text-navy ms-1 smaller">{{ rev.rating }}.0</span>
              </div>
            </div>

            <p class="small text-dark mb-0 review-comment-text">{{ rev.comment }}</p>
          </article>
        </div>

        <!-- Show All / Show Fewer Toggle -->
        <div *ngIf="filteredReviews.length > initialLimit" class="text-center mt-3 pt-2">
          <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-4 fw-semibold" (click)="toggleShowAll()">
            {{ showAll ? 'Show Fewer Reviews' : 'Show All ' + filteredReviews.length + ' Reviews' }}
          </button>
        </div>
      </ng-container>
    </section>
  `,
  styles: [`
    .text-navy { color: #0F172A; }
    .text-teal { color: #0891B2; }
    .smaller { font-size: 0.78rem; }

    .btn-teal {
      background-color: #0891B2;
      border-color: #0891B2;
      color: #FFFFFF;
    }

    .btn-outline-teal {
      color: #0891B2;
      border-color: #0891B2;
      background-color: transparent;
    }

    .btn-outline-teal:hover {
      background-color: #0891B2;
      color: #FFFFFF;
    }

    .verified-source-pill {
      display: inline-flex;
      align-items: center;
      font-size: 0.75rem;
      font-weight: 700;
      color: #0E7490;
      background: #ECFEFF;
      border: 1px solid #A5F3FC;
      border-radius: 999px;
      padding: 5px 12px;
    }

    .empty-reviews-icon {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #F1F5F9;
      color: #64748B;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
    }

    .score-summary-card {
      background: linear-gradient(135deg, #F8FAFC 0%, #ECFEFF 100%);
      border-color: #E2E8F0 !important;
    }

    .score-number {
      font-size: 2rem;
      line-height: 1.1;
    }

    .star-bar-label {
      width: 34px;
      flex-shrink: 0;
    }

    .rating-progress {
      height: 8px;
      border-radius: 999px;
      background-color: #E2E8F0;
    }

    .star-bar-count {
      width: 28px;
      flex-shrink: 0;
    }

    .review-sort-select {
      width: auto;
      min-width: 145px;
      font-size: 0.8rem;
    }

    .reviewer-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #E0F2FE;
      color: #0369A1;
      font-weight: 700;
      font-size: 0.82rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .review-stars-pill {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 0.78rem;
    }

    .review-comment-text {
      line-height: 1.55;
      white-space: pre-line;
    }
  `]
})
export class HotelGuestReviewsComponent implements OnChanges {
  @Input() reviews: PublicServiceReviewItem[] = [];
  @Input() isLoading = false;
  @Input() errorMessage: string | null = null;
  @Input() hotelName = '';

  @Output() retryLoad = new EventEmitter<void>();

  readonly initialLimit = 4;
  starFilter: HotelReviewStarFilter = 'ALL';
  sortBy: HotelReviewSortOption = 'newest';
  showAll = false;

  summary: HotelBookingReviewSummary | null = null;
  ratingBars: RatingBarRow[] = [];
  filteredReviews: PublicServiceReviewItem[] = [];
  visibleReviews: PublicServiceReviewItem[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['reviews']) {
      this.starFilter = 'ALL';
      this.showAll = false;
      this.recomputeMetrics();
      this.rebuildVisibleReviews();
    }
  }

  setStarFilter(filter: HotelReviewStarFilter): void {
    this.starFilter = filter;
    this.showAll = false;
    this.rebuildVisibleReviews();
  }

  toggleShowAll(): void {
    this.showAll = !this.showAll;
    this.updateVisibleSlice();
  }

  rebuildVisibleReviews(): void {
    const list = Array.isArray(this.reviews) ? [...this.reviews] : [];

    const filtered = list.filter(r => {
      const rating = Number(r?.rating || 0);
      if (this.starFilter === '5') return rating === 5;
      if (this.starFilter === '4') return rating === 4;
      if (this.starFilter === '3_OR_BELOW') return rating > 0 && rating <= 3;
      return true;
    });

    filtered.sort((a, b) => {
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

    this.filteredReviews = filtered;
    this.updateVisibleSlice();
  }

  private updateVisibleSlice(): void {
    this.visibleReviews = this.showAll
      ? this.filteredReviews
      : this.filteredReviews.slice(0, this.initialLimit);
  }

  private recomputeMetrics(): void {
    const list = Array.isArray(this.reviews) ? this.reviews : [];
    this.summary = buildHotelReviewSummary(list);

    const total = list.length;
    const counts = new Map<number, number>([
      [5, 0],
      [4, 0],
      [3, 0],
      [2, 0],
      [1, 0]
    ]);

    for (const item of list) {
      const rating = Math.round(Number(item?.rating || 0));
      if (counts.has(rating)) {
        counts.set(rating, (counts.get(rating) || 0) + 1);
      }
    }

    this.ratingBars = [5, 4, 3, 2, 1].map(star => {
      const count = counts.get(star) || 0;
      const percent = total > 0 ? Math.round((count / total) * 100) : 0;
      return { star, count, percent };
    });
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
