import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Destination } from '../../models/destination.model';
import { DESTINATIONS_CATALOG } from '../../shared/data/destinations.catalog';

type DestinationCategoryFilter = 'All' | 'Beaches' | 'Hills & Nature' | 'Spiritual & Heritage' | 'City & Culture';

@Component({
  selector: 'app-destinations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="te-dest-page">
      <!-- Hero Header (provides clear contrast under transparent top header) -->
      <section class="te-dest-hero">
        <div class="te-container">
          <a routerLink="/home" class="te-back-link">
            <i class="fa-solid fa-arrow-left me-2"></i>Back to Home
          </a>

          <div class="te-dest-hero-row">
            <div>
              <div class="te-section-label">EXPLORE INDIA</div>
              <h1 class="te-dest-page-title">Popular Travel Destinations</h1>
              <p class="te-dest-page-sub">
                Discover curated travel guides, top attractions, and seamless bus &amp; hotel connections across India.
              </p>
            </div>

            <div class="te-dest-search-wrap">
              <i class="fa-solid fa-magnifying-glass te-dest-search-icon"></i>
              <input
                type="text"
                class="te-dest-search-input"
                [(ngModel)]="searchQuery"
                placeholder="Search city, beach, hills..."
                aria-label="Search destinations"
              >
              <button
                *ngIf="searchQuery"
                type="button"
                class="te-dest-clear-btn"
                (click)="searchQuery = ''"
                aria-label="Clear destination search"
              >
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>

          <!-- Category Filter Chips -->
          <div class="te-filter-pills" role="tablist" aria-label="Filter destinations by category">
            <button
              *ngFor="let cat of categories"
              type="button"
              class="te-filter-pill"
              [class.te-filter-pill--active]="selectedCategory === cat"
              (click)="selectedCategory = cat"
            >
              {{ cat }}
            </button>
          </div>
        </div>
      </section>

      <!-- Destinations Grid -->
      <section class="te-dest-catalog">
        <div class="te-container">
          <div class="te-catalog-meta" *ngIf="filteredDestinations.length > 0">
            <span>Showing <strong>{{ filteredDestinations.length }}</strong> of {{ allDestinations.length }} destinations</span>
          </div>

          <div class="te-catalog-grid" *ngIf="filteredDestinations.length > 0; else emptyState">
            <div
              class="te-catalog-card"
              *ngFor="let dest of filteredDestinations"
              role="button"
              tabindex="0"
              (click)="openDestination(dest)"
              (keydown.enter)="openDestination(dest)"
              (keydown.space)="$event.preventDefault(); openDestination(dest)"
              [attr.aria-label]="'Explore ' + dest.name + ' travel guide'"
            >
              <div class="te-catalog-img-wrap">
                <img [src]="dest.image" [alt]="dest.name" class="te-catalog-img" (error)="onImageError($event, dest.heroImage)">
                <span class="te-catalog-badge">
                  <i class="fa-regular fa-calendar me-1"></i>{{ dest.bestTime }}
                </span>
              </div>

              <div class="te-catalog-body">
                <div class="te-catalog-top">
                  <h2 class="te-catalog-name">{{ dest.name }}</h2>
                  <span class="te-catalog-tags">{{ dest.tags }}</span>
                </div>
                <p class="te-catalog-desc">{{ dest.description }}</p>

                <div class="te-catalog-footer">
                  <span class="te-catalog-attractions">
                    <i class="fa-solid fa-compass me-1"></i>{{ dest.attractions.length }} Top Attractions
                  </span>
                  <span class="te-catalog-cta">
                    Explore Guide <i class="fa-solid fa-arrow-right ms-1"></i>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <ng-template #emptyState>
            <div class="te-empty-state">
              <div class="te-empty-icon">
                <i class="fa-solid fa-map-location-dot"></i>
              </div>
              <h3>No matching destinations found</h3>
              <p>Try clearing your search or choosing a different travel category.</p>
              <button type="button" class="te-reset-btn" (click)="resetFilters()">
                Show All Destinations
              </button>
            </div>
          </ng-template>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
      color: #1e293b;
    }

    .te-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 32px;
    }

    .te-dest-hero {
      background: linear-gradient(180deg, #dbeafe 0%, #eef5ff 65%, #f8fbff 100%);
      padding: 108px 0 36px;
      border-bottom: 1px solid #e2e8f0;
    }

    .te-back-link {
      display: inline-flex;
      align-items: center;
      font-size: 13.5px;
      font-weight: 600;
      color: #0d5bd9;
      text-decoration: none;
      margin-bottom: 16px;
      transition: color 0.2s;
    }
    .te-back-link:hover {
      color: #0a4bb5;
      text-decoration: underline;
    }

    .te-dest-hero-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
      flex-wrap: wrap;
      margin-bottom: 24px;
    }

    .te-section-label {
      font-size: 12px;
      font-weight: 700;
      color: #0d5bd9;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      margin-bottom: 6px;
    }

    .te-dest-page-title {
      font-size: clamp(28px, 3.6vw, 40px);
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 8px;
      line-height: 1.15;
    }

    .te-dest-page-sub {
      font-size: 15px;
      color: #475569;
      margin: 0;
      max-width: 600px;
    }

    .te-dest-search-wrap {
      position: relative;
      width: 100%;
      max-width: 340px;
    }
    .te-dest-search-icon {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      color: #64748b;
      font-size: 14px;
      pointer-events: none;
    }
    .te-dest-search-input {
      width: 100%;
      padding: 11px 36px 11px 40px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      background: #ffffff;
      font-size: 14px;
      color: #0f172a;
      outline: none;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .te-dest-search-input:focus {
      border-color: #0d5bd9;
      box-shadow: 0 0 0 3px rgba(13, 91, 217, 0.12);
    }
    .te-dest-clear-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      border: none;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      padding: 4px;
    }
    .te-dest-clear-btn:hover {
      color: #0f172a;
    }

    .te-filter-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .te-filter-pill {
      padding: 8px 18px;
      border-radius: 999px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .te-filter-pill:hover {
      border-color: #0d5bd9;
      color: #0d5bd9;
    }
    .te-filter-pill--active {
      background: #0d5bd9;
      border-color: #0d5bd9;
      color: #ffffff;
    }
    .te-filter-pill--active:hover {
      color: #ffffff;
    }

    .te-dest-catalog {
      background: #f8fafc;
      padding: 36px 0 64px;
    }

    .te-catalog-meta {
      font-size: 13.5px;
      color: #64748b;
      margin-bottom: 20px;
    }

    .te-catalog-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
    }

    .te-catalog-card {
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
      display: flex;
      flex-direction: column;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
      outline: none;
    }
    .te-catalog-card:hover,
    .te-catalog-card:focus-visible {
      transform: translateY(-4px);
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.11);
      border-color: #93c5fd;
    }

    .te-catalog-img-wrap {
      position: relative;
      height: 200px;
      overflow: hidden;
      background: #e2e8f0;
    }
    .te-catalog-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.35s ease;
    }
    .te-catalog-card:hover .te-catalog-img {
      transform: scale(1.05);
    }

    .te-catalog-badge {
      position: absolute;
      left: 12px;
      bottom: 12px;
      background: rgba(15, 23, 42, 0.78);
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 999px;
      backdrop-filter: blur(4px);
    }

    .te-catalog-body {
      padding: 18px 20px 20px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .te-catalog-top {
      margin-bottom: 10px;
    }
    .te-catalog-name {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 3px;
    }
    .te-catalog-tags {
      font-size: 12.5px;
      font-weight: 600;
      color: #0d5bd9;
    }

    .te-catalog-desc {
      font-size: 13.5px;
      color: #475569;
      line-height: 1.55;
      margin: 0 0 16px;
      flex: 1;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .te-catalog-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 12px;
      border-top: 1px solid #f1f5f9;
      font-size: 13px;
    }
    .te-catalog-attractions {
      color: #64748b;
      font-weight: 500;
    }
    .te-catalog-cta {
      color: #0d5bd9;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
    }

    .te-empty-state {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 48px 24px;
      text-align: center;
      max-width: 520px;
      margin: 24px auto;
    }
    .te-empty-icon {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #eff6ff;
      color: #0d5bd9;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      margin-bottom: 14px;
    }
    .te-empty-state h3 {
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 6px;
    }
    .te-empty-state p {
      font-size: 14px;
      color: #64748b;
      margin: 0 0 18px;
    }
    .te-reset-btn {
      padding: 10px 22px;
      border-radius: 8px;
      border: none;
      background: #0d5bd9;
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .te-reset-btn:hover {
      background: #0a4bb5;
    }

    @media (max-width: 992px) {
      .te-catalog-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 768px) {
      .te-container {
        padding: 0 16px;
      }
      .te-dest-hero {
        padding: 88px 0 28px;
      }
      .te-dest-search-wrap {
        max-width: 100%;
      }
      .te-catalog-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DestinationsComponent {
  readonly allDestinations: Destination[] = DESTINATIONS_CATALOG;
  readonly categories: DestinationCategoryFilter[] = [
    'All',
    'Beaches',
    'Hills & Nature',
    'Spiritual & Heritage',
    'City & Culture'
  ];

  searchQuery = '';
  selectedCategory: DestinationCategoryFilter = 'All';

  constructor(private router: Router) {}

  get filteredDestinations(): Destination[] {
    const query = this.searchQuery.trim().toLowerCase();
    return this.allDestinations.filter(dest => {
      const matchesCategory = this.matchesCategory(dest, this.selectedCategory);
      if (!matchesCategory) return false;
      if (!query) return true;

      const haystack = `${dest.name} ${dest.tags} ${dest.category} ${dest.description}`.toLowerCase();
      return haystack.includes(query);
    });
  }

  private matchesCategory(dest: Destination, category: DestinationCategoryFilter): boolean {
    if (category === 'All') return true;
    const text = `${dest.tags} ${dest.category}`.toLowerCase();
    switch (category) {
      case 'Beaches':
        return text.includes('beach') || text.includes('coastal') || text.includes('backwater');
      case 'Hills & Nature':
        return text.includes('hill') || text.includes('nature') || text.includes('scenic') || text.includes('relaxation');
      case 'Spiritual & Heritage':
        return text.includes('spiritual') || text.includes('heritage') || text.includes('history');
      case 'City & Culture':
        return text.includes('city') || text.includes('culture') || text.includes('food');
      default:
        return true;
    }
  }

  openDestination(dest: Destination) {
    this.router.navigate(['/customer/destinations', dest.id]);
  }

  resetFilters() {
    this.searchQuery = '';
    this.selectedCategory = 'All';
  }

  onImageError(event: Event, fallbackSrc: string) {
    const img = event.target as HTMLImageElement | null;
    if (img && fallbackSrc && img.src !== fallbackSrc) {
      img.src = fallbackSrc;
    }
  }
}
