import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/user.model';
import { Destination } from '../../models/destination.model';
import { getHomeFeaturedDestinations } from '../../shared/data/destinations.catalog';
import {
  FeaturedReviewItem,
  PLATFORM_EXPERIENCE_CATEGORIES,
  PlatformExperienceCategory,
  ReviewService,
  TravellerReviewRecord
} from '../../services/review.service';
import { BusService, PopularBusRouteItem } from '../../services/bus.service';
import { HotelService } from '../../services/hotel.service';
import { HotelPublicDto } from '../../models/hotel.model';
import { DEFAULT_HOTEL_PLACEHOLDER, resolveImageUrl } from '../../shared/utils/image-url.util';
import { GatewayImagePipe } from '../../shared/pipes/gateway-image.pipe';

interface TestimonialCard {
  name: string;
  review: string;
  rating: number;
  role: string;
  contextLabel?: string;
  verified?: boolean;
}

interface FeaturedHotelCard {
  id: number;
  name: string;
  city: string;
  propertyType: string;
  starRating: number;
  minPrice?: number | null;
  imageUrl: string;
  subtitle: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, GatewayImagePipe],
  template: `
    <!-- ===================== HERO ===================== -->
    <section class="te-hero">
      <div class="te-hero-overlay"></div>

      <div class="te-hero-content">
        <!-- Left content -->
        <div class="te-hero-left">
          <h1 class="te-hero-title">
            Explore<br>
            <span class="te-hero-title-blue">Travel Easy</span>
          </h1>
          <p class="te-hero-subtitle">Book buses and hotels across amazing destinations</p>

          <div class="te-hero-badges">
            <div class="te-badge">
              <span class="te-badge-icon-wrap">
                <i class="fa-solid fa-map-location-dot te-badge-icon"></i>
              </span>
              <div>
                <div class="te-badge-title">Wide Network</div>
                <div class="te-badge-sub">Across India</div>
              </div>
            </div>
            <div class="te-badge">
              <span class="te-badge-icon-wrap">
                <i class="fa-solid fa-shield-halved te-badge-icon"></i>
              </span>
              <div>
                <div class="te-badge-title">Trusted Operators</div>
                <div class="te-badge-sub">Safe &amp; Reliable</div>
              </div>
            </div>
            <div class="te-badge">
              <span class="te-badge-icon-wrap">
                <i class="fa-solid fa-hotel te-badge-icon"></i>
              </span>
              <div>
                <div class="te-badge-title">Great Stays</div>
                <div class="te-badge-sub">Verified Hotels</div>
              </div>
            </div>
            <div class="te-badge">
              <span class="te-badge-icon-wrap">
                <i class="fa-solid fa-bolt te-badge-icon"></i>
              </span>
              <div>
                <div class="te-badge-title">Easy Booking</div>
                <div class="te-badge-sub">Fast &amp; Secure</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right tagline -->
        <div class="te-hero-right">
          <div class="te-hero-tagline">
            <em>New journeys<br>brighter stories</em>
          </div>
        </div>
      </div>

      <!-- ===================== SEARCH PANEL (OVERLAPPING HERO BOTTOM) ===================== -->
      <div class="te-search-wrapper">
        <div class="te-search-panel">
          <!-- Tabs -->
          <div class="te-search-tabs" role="tablist" aria-label="Search travel mode">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="searchTab === 'bus'"
              class="te-tab"
              [class.te-tab--active]="searchTab === 'bus'"
              (click)="setTab('bus')"
            >
              <i class="fa-solid fa-bus me-2"></i>Buses
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="searchTab === 'hotel'"
              class="te-tab"
              [class.te-tab--active]="searchTab === 'hotel'"
              (click)="setTab('hotel')"
            >
              <i class="fa-solid fa-bed me-2"></i>Hotels
            </button>
          </div>

          <!-- Bus Search -->
          <div class="te-search-form" *ngIf="searchTab === 'bus'">
            <div *ngIf="busErrorMessage" class="te-search-error" role="alert">
              <i class="fa-solid fa-circle-exclamation me-2"></i>{{ busErrorMessage }}
            </div>

            <div class="te-search-fields">
              <div class="te-field">
                <label class="te-field-label" for="homeBusFrom">From</label>
                <div class="te-input-wrap">
                  <i class="fa-solid fa-location-dot te-input-icon"></i>
                  <input id="homeBusFrom" type="text" class="te-input" [class.te-input--error]="busErrors.from" [(ngModel)]="busFrom" (input)="clearBusError('from')" placeholder="Enter source city" list="tePopularCities">
                </div>
              </div>

              <button type="button" class="te-swap-btn" (click)="swapCities()" title="Swap source and destination" aria-label="Swap source and destination cities">
                <i class="fa-solid fa-arrow-right-arrow-left"></i>
              </button>

              <div class="te-field">
                <label class="te-field-label" for="homeBusTo">To</label>
                <div class="te-input-wrap">
                  <i class="fa-solid fa-location-dot te-input-icon"></i>
                  <input id="homeBusTo" type="text" class="te-input" [class.te-input--error]="busErrors.to" [(ngModel)]="busTo" (input)="clearBusError('to')" placeholder="Enter destination city" list="tePopularCities">
                </div>
              </div>

              <div class="te-field">
                <label class="te-field-label" for="homeBusDate">Travel Date</label>
                <div class="te-input-wrap">
                  <i class="fa-regular fa-calendar te-input-icon"></i>
                  <input id="homeBusDate" type="date" class="te-input" [class.te-input--error]="busErrors.date" [(ngModel)]="busDate" (input)="clearBusError('date')" [min]="minDate">
                </div>
              </div>

              <button type="button" class="te-search-btn" [disabled]="isSearchingBus" (click)="searchBuses()">
                <i class="fa-solid fa-magnifying-glass me-2"></i>
                <span>{{ isSearchingBus ? 'Searching...' : 'Search Buses' }}</span>
              </button>
            </div>
          </div>

          <!-- Hotel Search -->
          <div class="te-search-form" *ngIf="searchTab === 'hotel'">
            <div *ngIf="hotelErrorMessage" class="te-search-error">
              <i class="fa-solid fa-circle-exclamation me-2"></i>{{ hotelErrorMessage }}
            </div>

            <div class="te-search-fields te-search-fields--hotel">
              <div class="te-field te-field--hotel-city">
                <label class="te-field-label" for="homeHotelCity">City / Destination</label>
                <div class="te-input-wrap">
                  <i class="fa-solid fa-location-dot te-input-icon"></i>
                  <input id="homeHotelCity" type="text" class="te-input" [class.te-input--error]="hotelErrors.city" [(ngModel)]="hotelCity" (input)="clearHotelError('city')" placeholder="Enter city or destination" list="tePopularCities">
                </div>
              </div>

              <div class="te-field te-field--hotel-date">
                <label class="te-field-label" for="homeHotelCheckIn">Check-in Date</label>
                <div class="te-input-wrap">
                  <i class="fa-regular fa-calendar te-input-icon"></i>
                  <input id="homeHotelCheckIn" type="date" class="te-input" [class.te-input--error]="hotelErrors.checkIn" [(ngModel)]="hotelCheckIn" (input)="onCheckInChange()" [min]="minDate">
                </div>
              </div>

              <div class="te-field te-field--hotel-date">
                <label class="te-field-label" for="homeHotelCheckOut">Check-out Date</label>
                <div class="te-input-wrap">
                  <i class="fa-regular fa-calendar te-input-icon"></i>
                  <input id="homeHotelCheckOut" type="date" class="te-input" [class.te-input--error]="hotelErrors.checkOut" [(ngModel)]="hotelCheckOut" (input)="clearHotelError('checkOut')" [min]="minCheckOutDate">
                </div>
              </div>

              <!-- Guests Popover Trigger -->
              <div class="te-field te-field--popover">
                <span class="te-field-label">Guests</span>
                <button
                  type="button"
                  class="te-picker-trigger"
                  [class.te-picker-trigger--open]="isGuestsOpen"
                  (click)="toggleGuestsPopover($event)"
                  [attr.aria-expanded]="isGuestsOpen"
                  aria-label="Select guests"
                >
                  <i class="fa-solid fa-user-group te-picker-icon"></i>
                  <span class="te-picker-text">{{ guestsSummary }}</span>
                  <i class="fa-solid fa-chevron-down te-picker-chevron" [class.te-picker-chevron--open]="isGuestsOpen"></i>
                </button>

                <div *ngIf="isGuestsOpen" class="te-popover" (click)="$event.stopPropagation()">
                  <div class="te-popover-header">Guests &amp; Occupants</div>

                  <div class="te-stepper-row">
                    <div>
                      <div class="te-stepper-title">Adults</div>
                      <div class="te-stepper-sub">Ages 18 or above</div>
                    </div>
                    <div class="te-stepper-controls">
                      <button type="button" class="te-stepper-btn" [disabled]="hotelAdults <= 1" (click)="decrementAdults()" aria-label="Decrease adults">-</button>
                      <span class="te-stepper-val">{{ hotelAdults }}</span>
                      <button type="button" class="te-stepper-btn" [disabled]="hotelAdults >= 16" (click)="incrementAdults()" aria-label="Increase adults">+</button>
                    </div>
                  </div>

                  <div class="te-stepper-row te-stepper-row--bordered">
                    <div>
                      <div class="te-stepper-title">Children</div>
                      <div class="te-stepper-sub">Ages 0 to 17</div>
                    </div>
                    <div class="te-stepper-controls">
                      <button type="button" class="te-stepper-btn" [disabled]="hotelChildren <= 0" (click)="decrementChildren()" aria-label="Decrease children">-</button>
                      <span class="te-stepper-val">{{ hotelChildren }}</span>
                      <button type="button" class="te-stepper-btn" [disabled]="hotelChildren >= 10" (click)="incrementChildren()" aria-label="Increase children">+</button>
                    </div>
                  </div>

                  <div class="te-popover-footer">
                    <button type="button" class="te-popover-done" (click)="isGuestsOpen = false">Done</button>
                  </div>
                </div>
              </div>

              <!-- Rooms Popover Trigger -->
              <div class="te-field te-field--popover te-field--rooms">
                <span class="te-field-label">Rooms</span>
                <button
                  type="button"
                  class="te-picker-trigger"
                  [class.te-picker-trigger--open]="isRoomsOpen"
                  (click)="toggleRoomsPopover($event)"
                  [attr.aria-expanded]="isRoomsOpen"
                  aria-label="Select rooms"
                >
                  <i class="fa-solid fa-bed te-picker-icon"></i>
                  <span class="te-picker-text">{{ roomsSummary }}</span>
                  <i class="fa-solid fa-chevron-down te-picker-chevron" [class.te-picker-chevron--open]="isRoomsOpen"></i>
                </button>

                <div *ngIf="isRoomsOpen" class="te-popover te-popover--right" (click)="$event.stopPropagation()">
                  <div class="te-popover-header">Rooms</div>

                  <div class="te-stepper-row">
                    <div>
                      <div class="te-stepper-title">Rooms</div>
                      <div class="te-stepper-sub">Minimum 1 room</div>
                    </div>
                    <div class="te-stepper-controls">
                      <button type="button" class="te-stepper-btn" [disabled]="hotelRooms <= 1" (click)="decrementRooms()" aria-label="Decrease rooms">-</button>
                      <span class="te-stepper-val">{{ hotelRooms }}</span>
                      <button type="button" class="te-stepper-btn" [disabled]="hotelRooms >= 10" (click)="incrementRooms()" aria-label="Increase rooms">+</button>
                    </div>
                  </div>

                  <div class="te-popover-footer">
                    <button type="button" class="te-popover-done" (click)="isRoomsOpen = false">Done</button>
                  </div>
                </div>
              </div>

              <button type="button" class="te-search-btn" [disabled]="isSearchingHotel" (click)="searchHotels()">
                <i class="fa-solid fa-magnifying-glass me-2"></i>
                <span>{{ isSearchingHotel ? 'Searching...' : 'Search Hotels' }}</span>
              </button>
            </div>
          </div>

          <!-- Shared Datalist for Popular Indian Destinations -->
          <datalist id="tePopularCities">
            <option *ngFor="let city of popularCities" [value]="city"></option>
          </datalist>
        </div>
      </div>
    </section>

    <!-- ===================== DESTINATIONS ===================== -->
    <section class="te-destinations" id="destinations">
      <div class="te-container">
        <div class="te-section-header">
          <div class="te-section-left">
            <div class="te-section-label">POPULAR DESTINATIONS</div>
            <h2 class="te-section-title">Discover Amazing Places</h2>
            <p class="te-section-sub">Popular routes and destinations for your next journey</p>
          </div>
          <a class="te-view-all" routerLink="/destinations">
            View All Destinations <i class="fa-solid fa-arrow-right ms-1"></i>
          </a>
        </div>

        <div class="te-dest-grid">
          <div
            class="te-dest-card"
            *ngFor="let dest of destinations"
            role="button"
            tabindex="0"
            (click)="openDestination(dest)"
            (keydown.enter)="openDestination(dest)"
            (keydown.space)="$event.preventDefault(); openDestination(dest)"
            [attr.aria-label]="'Explore ' + dest.name + ' travel guide'"
          >
            <div class="te-dest-img-wrap">
              <img [src]="dest.image" [alt]="dest.name" class="te-dest-img">
            </div>
            <div class="te-dest-info">
              <div class="te-dest-text">
                <div class="te-dest-name">{{ dest.name }}</div>
                <div class="te-dest-sub">{{ dest.subtitle || dest.tags }}</div>
              </div>
              <span class="te-dest-arrow" aria-hidden="true">
                <i class="fa-solid fa-chevron-right"></i>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== POPULAR BUS ROUTES ===================== -->
    <section class="te-routes-section">
      <div class="te-container">
        <div class="te-section-header">
          <div class="te-section-left">
            <div class="te-section-label">POPULAR BUS ROUTES</div>
            <h2 class="te-section-title">Trending Intercity Connections</h2>
            <p class="te-section-sub">Jump directly to live bus schedules and seat maps on top routes</p>
          </div>
          <a class="te-view-all" routerLink="/customer/buses">
            Explore All Buses <i class="fa-solid fa-arrow-right ms-1"></i>
          </a>
        </div>

        <div class="te-routes-grid">
          <div
            class="te-route-card"
            *ngFor="let route of popularBusRoutes"
            role="button"
            tabindex="0"
            (click)="openPopularRoute(route)"
            (keydown.enter)="openPopularRoute(route)"
            (keydown.space)="$event.preventDefault(); openPopularRoute(route)"
            [attr.aria-label]="'Search buses from ' + route.origin + ' to ' + route.destination"
          >
            <div class="te-route-top">
              <span class="te-route-badge">
                <i class="fa-solid fa-bus me-1"></i>
                {{ route.scheduleCount > 0 ? route.scheduleCount + ' Trips' : 'Daily Coaches' }}
              </span>
              <span class="te-route-fare" *ngIf="route.minFare && route.minFare > 0">
                From ₹{{ route.minFare | number:'1.0-0' }}
              </span>
            </div>

            <div class="te-route-cities">
              <span class="te-route-city">{{ route.origin }}</span>
              <i class="fa-solid fa-arrow-right te-route-arrow-mid"></i>
              <span class="te-route-city">{{ route.destination }}</span>
            </div>

            <div class="te-route-footer">
              <span class="te-route-meta">AC Sleeper &amp; Seater Options</span>
              <span class="te-route-cta">View Buses <i class="fa-solid fa-chevron-right ms-1"></i></span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== FEATURED HOTELS ===================== -->
    <section class="te-hotels-section">
      <div class="te-container">
        <div class="te-section-header">
          <div class="te-section-left">
            <div class="te-section-label">FEATURED STAYS</div>
            <h2 class="te-section-title">Handpicked Hotels &amp; Resorts</h2>
            <p class="te-section-sub">Verified properties with real-time room availability and instant booking</p>
          </div>
          <a class="te-view-all" routerLink="/customer/hotels">
            Browse All Hotels <i class="fa-solid fa-arrow-right ms-1"></i>
          </a>
        </div>

        <div class="te-hotels-grid">
          <div
            class="te-hotel-card"
            *ngFor="let hotel of featuredHotels"
            role="button"
            tabindex="0"
            (click)="openFeaturedHotel(hotel)"
            (keydown.enter)="openFeaturedHotel(hotel)"
            (keydown.space)="$event.preventDefault(); openFeaturedHotel(hotel)"
            [attr.aria-label]="'Explore ' + hotel.name + ' in ' + hotel.city"
          >
            <div class="te-hotel-img-wrap">
              <img [src]="hotel.imageUrl | gatewayImg" [alt]="hotel.name" class="te-hotel-img" (error)="onHotelImageError($event)">
              <span class="te-hotel-type-badge">{{ hotel.propertyType }}</span>
              <span class="te-hotel-rating-badge" *ngIf="hotel.starRating > 0">
                <i class="fa-solid fa-star me-1"></i>{{ hotel.starRating }}
              </span>
            </div>
            <div class="te-hotel-body">
              <div class="te-hotel-city">
                <i class="fa-solid fa-location-dot me-1"></i>{{ hotel.city }}
              </div>
              <h3 class="te-hotel-name">{{ hotel.name }}</h3>
              <p class="te-hotel-sub">{{ hotel.subtitle }}</p>
              <div class="te-hotel-footer">
                <div class="te-hotel-price" *ngIf="hotel.minPrice && hotel.minPrice > 0; else exploreStayPrice">
                  <span class="te-hotel-price-val">₹{{ hotel.minPrice | number:'1.0-0' }}</span>
                  <span class="te-hotel-price-unit">/ night</span>
                </div>
                <ng-template #exploreStayPrice>
                  <span class="te-hotel-price-unit">Check live rates</span>
                </ng-template>
                <span class="te-route-cta">Book Stay <i class="fa-solid fa-chevron-right ms-1"></i></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== TRAVEL MADE SIMPLER ===================== -->
    <section class="te-simpler" id="about">
      <div class="te-container">
        <div class="te-simpler-grid">
          <!-- Left -->
          <div class="te-simpler-left">
            <div class="te-section-label te-section-label--blue">TRAVEL MADE SIMPLER</div>
            <h2 class="te-simpler-title">Comfortable Journeys,<br>Memorable Experiences</h2>
            <p class="te-simpler-desc">
              Whether it's a quick weekend trip or a long holiday, Travel Easy helps you plan, book, and travel with confidence. Choose from a wide range of bus services and handpicked hotels, all in one place.
            </p>

            <div class="te-stats-grid">
              <div class="te-stat-card">
                <div class="te-stat-icon te-stat-icon--blue">
                  <i class="fa-solid fa-users"></i>
                </div>
                <div>
                  <div class="te-stat-number">{{ platformStats.travellers }}</div>
                  <div class="te-stat-label">Happy Travellers</div>
                </div>
              </div>
              <div class="te-stat-card">
                <div class="te-stat-icon te-stat-icon--green">
                  <i class="fa-solid fa-bus"></i>
                </div>
                <div>
                  <div class="te-stat-number">{{ platformStats.busOperators }}</div>
                  <div class="te-stat-label">Bus Operators</div>
                </div>
              </div>
              <div class="te-stat-card">
                <div class="te-stat-icon te-stat-icon--orange">
                  <i class="fa-solid fa-building"></i>
                </div>
                <div>
                  <div class="te-stat-number">{{ platformStats.hotels }}</div>
                  <div class="te-stat-label">Hotels &amp; Stays</div>
                </div>
              </div>
              <div class="te-stat-card">
                <div class="te-stat-icon te-stat-icon--purple">
                  <i class="fa-solid fa-location-dot"></i>
                </div>
                <div>
                  <div class="te-stat-number">{{ platformStats.destinations }}</div>
                  <div class="te-stat-label">Destinations</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right image -->
          <div class="te-simpler-right">
            <div class="te-simpler-img-wrap">
              <img src="assets/images/travel-experience.png" alt="Travel Experience" class="te-simpler-img">
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== PARTNER ONBOARDING ===================== -->
    <section class="te-partners" id="partners">
      <div class="te-container">
        <div class="te-section-header">
          <div class="te-section-left">
            <div class="te-section-label te-section-label--blue">PARTNER WITH TRAVEL EASY</div>
            <h2 class="te-section-title">Grow Your Travel Business With Us</h2>
            <p class="te-section-sub">Join verified bus operators and hospitality partners reaching thousands of active travellers across India.</p>
          </div>
          <a routerLink="/register" class="te-view-all">
            Compare All Account Types <i class="fa-solid fa-arrow-right ms-1"></i>
          </a>
        </div>

        <div class="te-partners-grid">
          <!-- Bus Operator Partner Card -->
          <article class="te-partner-card">
            <div class="te-partner-media">
              <img src="assets/images/bus-operator-card.png" alt="Bus Operator Fleet Management" class="te-partner-img">
              <span class="te-partner-pill">
                <i class="fa-solid fa-bus me-1"></i> Bus Fleet Owners
              </span>
            </div>
            <div class="te-partner-body">
              <h3 class="te-partner-title">Register as a Bus Operator</h3>
              <p class="te-partner-desc">Manage multi-stop routes, interactive upper/lower deck seat maps, segment fares, and live departure schedules from one unified console.</p>
              <ul class="te-partner-perks">
                <li><i class="fa-solid fa-circle-check"></i> Custom bus templates &amp; dynamic route stop matrix</li>
                <li><i class="fa-solid fa-circle-check"></i> Real-time seat holds &amp; instant ticket confirmations</li>
                <li><i class="fa-solid fa-circle-check"></i> Fast KYC onboarding &amp; automated payout tracking</li>
              </ul>
              <div class="te-partner-actions">
                <a routerLink="/register/bus-operator" class="te-partner-btn te-partner-btn--primary">
                  Register as Bus Operator <i class="fa-solid fa-arrow-right ms-2"></i>
                </a>
              </div>
            </div>
          </article>

          <!-- Hotel Partner Card -->
          <article class="te-partner-card">
            <div class="te-partner-media">
              <img src="assets/images/hotel-partner-card.png" alt="Hotel Partner Property Console" class="te-partner-img">
              <span class="te-partner-pill te-partner-pill--teal">
                <i class="fa-solid fa-hotel me-1"></i> Hotels &amp; Resorts
              </span>
            </div>
            <div class="te-partner-body">
              <h3 class="te-partner-title">Register as a Hotel Partner</h3>
              <p class="te-partner-desc">Showcase your rooms and suites to travellers planning stays, with date-wise inventory blocks, seasonal rate overrides, and instant bookings.</p>
              <ul class="te-partner-perks">
                <li><i class="fa-solid fa-circle-check"></i> Room categories, photo galleries &amp; amenity highlights</li>
                <li><i class="fa-solid fa-circle-check"></i> Date-specific pricing calendar &amp; room allocation control</li>
                <li><i class="fa-solid fa-circle-check"></i> Verified guest reservations with zero double-booking</li>
              </ul>
              <div class="te-partner-actions">
                <a routerLink="/register/hotel-partner" class="te-partner-btn te-partner-btn--primary">
                  Register as Hotel Partner <i class="fa-solid fa-arrow-right ms-2"></i>
                </a>
              </div>
            </div>
          </article>
        </div>

        <div class="te-partner-login-bar">
          <div class="te-partner-login-copy">
            <i class="fa-solid fa-building-user text-primary me-2"></i>
            <span><strong>Existing Partner?</strong> Sign in to manage your buses, schedules, hotel rooms, or check application review status.</span>
          </div>
          <a routerLink="/login" class="te-partner-login-btn">
            <i class="fa-solid fa-right-to-bracket me-2"></i>Partner Login
          </a>
        </div>
      </div>
    </section>

    <!-- ===================== TESTIMONIALS ===================== -->
    <section class="te-testimonials" id="reviews">
      <div class="te-container">
        <div class="te-section-header">
          <div class="te-section-left">
            <div class="te-section-label te-section-label--blue">WHAT OUR TRAVELLERS SAY</div>
            <h2 class="te-section-title">Real Experiences, Real Journeys</h2>
            <p class="te-section-sub">Hear from travellers who have explored India with Travel Easy.</p>
          </div>
          <div class="te-testi-nav d-flex align-items-center gap-2 flex-wrap">
            <button
              type="button"
              class="te-feedback-cta-btn"
              (click)="openPlatformFeedback()"
            >
              <i class="fa-solid me-2" [ngClass]="myPlatformReview ? 'fa-pen-to-square' : 'fa-star'"></i>
              {{ myPlatformReview ? 'Edit Your Feedback' : 'Share Your Feedback' }}
            </button>
            <button type="button" class="te-testi-nav-btn" (click)="prevTestimonial()" aria-label="Previous testimonials">
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button type="button" class="te-testi-nav-btn" (click)="nextTestimonial()" aria-label="Next testimonials">
              <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </div>

        <div *ngIf="platformFeedbackNotice" class="te-feedback-banner" [ngClass]="'te-feedback-banner--' + platformFeedbackNotice.type" role="status">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <i class="fa-solid" [ngClass]="{
              'fa-circle-check': platformFeedbackNotice.type === 'success',
              'fa-circle-info': platformFeedbackNotice.type === 'info'
            }"></i>
            <span>{{ platformFeedbackNotice.message }}</span>
            <ng-container *ngIf="!currentUser">
              <a routerLink="/login" [queryParams]="{ returnUrl: '/home' }" class="te-banner-link ms-1">Sign In</a>
              <span aria-hidden="true">·</span>
              <a routerLink="/register/traveller" class="te-banner-link">Create Traveller Account</a>
            </ng-container>
          </div>
          <button type="button" class="btn-close btn-sm" aria-label="Dismiss feedback notice" (click)="platformFeedbackNotice = null"></button>
        </div>

        <div class="te-testi-grid">
          <div class="te-testi-card" *ngFor="let t of visibleTestimonials">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
              <div class="te-stars mb-0" [attr.aria-label]="t.rating + ' out of 5 stars'">
                <i
                  *ngFor="let s of [1,2,3,4,5]"
                  [class]="s <= t.rating ? 'fa-solid fa-star' : 'fa-regular fa-star te-star--muted'"
                ></i>
              </div>
              <span *ngIf="t.verified" class="te-testi-verified-pill">
                <i class="fa-solid fa-circle-check me-1" aria-hidden="true"></i>Verified
              </span>
            </div>
            <p class="te-testi-text">"{{ t.review }}"</p>
            <div class="te-testi-author">
              <div class="te-testi-avatar">
                <i class="fa-solid fa-user"></i>
              </div>
              <div class="min-w-0">
                <div class="te-testi-name">{{ t.name }}</div>
                <div class="te-testi-role">{{ t.role }}</div>
                <div *ngIf="t.contextLabel" class="te-testi-context text-truncate" [title]="t.contextLabel">
                  {{ t.contextLabel }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="te-testi-dots">
          <button
            type="button"
            class="te-dot"
            [class.te-dot--active]="testimonialPage === i"
            *ngFor="let pageIdx of testimonialPages; let i = index"
            (click)="goToTestimonialPage(i)"
            [attr.aria-label]="'Show testimonials page ' + (i + 1)"
            [attr.aria-current]="testimonialPage === i ? 'true' : null"
          ></button>
        </div>
      </div>
    </section>

    <!-- ===================== HOME PLATFORM FEEDBACK MODAL ===================== -->
    <div *ngIf="showPlatformFeedbackModal" class="modal fade show d-block bg-dark bg-opacity-50" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="homePlatformFeedbackTitle">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content rounded-4 border-0 shadow-lg">
          <div class="modal-header bg-primary text-white border-0">
            <h5 id="homePlatformFeedbackTitle" class="modal-title fw-bold">
              <i class="fa-solid fa-star me-2"></i>{{ myPlatformReview ? 'Edit TravelEasy Feedback' : 'Rate Your TravelEasy Experience' }}
            </h5>
            <button type="button" class="btn-close btn-close-white" aria-label="Close feedback modal" [disabled]="isSubmittingPlatformFeedback" (click)="closePlatformFeedbackModal()"></button>
          </div>
          <div class="modal-body p-4">
            <p class="text-muted small mb-3">
              Share feedback on booking, checkout, support, or overall platform quality as a verified TravelEasy traveller.
            </p>

            <div *ngIf="platformFeedbackError" class="alert alert-danger py-2 px-3 small rounded-3 mb-3" role="alert">
              <i class="fa-solid fa-circle-exclamation me-2"></i>{{ platformFeedbackError }}
            </div>

            <div class="mb-3">
              <label for="homeFeedbackCategory" class="form-label fw-bold small mb-1">Feedback Area</label>
              <select id="homeFeedbackCategory" class="form-select rounded-3" [(ngModel)]="platformFeedbackCategory" [disabled]="isSubmittingPlatformFeedback">
                <option *ngFor="let cat of platformExperienceCategories" [value]="cat.value">{{ cat.label }}</option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label fw-bold small d-block mb-2">Your Rating</label>
              <div class="d-flex align-items-center gap-2" (mouseleave)="hoverPlatformRating = 0">
                <button
                  *ngFor="let star of [1, 2, 3, 4, 5]"
                  type="button"
                  class="btn btn-link p-1 border-0 text-decoration-none"
                  (mouseenter)="hoverPlatformRating = star"
                  (click)="platformFeedbackRating = star; platformFeedbackError = ''"
                  [attr.aria-label]="'Rate ' + star + ' out of 5 stars'"
                  [attr.aria-pressed]="platformFeedbackRating === star"
                >
                  <i class="fs-4" [class]="star <= (hoverPlatformRating || platformFeedbackRating) ? 'fa-solid fa-star text-warning' : 'fa-regular fa-star text-muted'"></i>
                </button>
              </div>
            </div>

            <div class="mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <label for="homeFeedbackComment" class="form-label fw-bold small mb-0">Your Review</label>
                <small class="text-muted">{{ (platformFeedbackComment || '').trim().length }}/1000</small>
              </div>
              <textarea
                id="homeFeedbackComment"
                class="form-control rounded-3"
                rows="3"
                maxlength="1000"
                [(ngModel)]="platformFeedbackComment"
                (input)="platformFeedbackError = ''"
                placeholder="Tell fellow travellers about your experience with TravelEasy..."
              ></textarea>
            </div>

            <button
              type="button"
              class="btn btn-primary w-100 rounded-pill fw-bold"
              [disabled]="isSubmittingPlatformFeedback"
              (click)="submitPlatformFeedback()"
            >
              <span *ngIf="isSubmittingPlatformFeedback" class="spinner-border spinner-border-sm me-2"></span>
              {{ isSubmittingPlatformFeedback ? 'Saving...' : (myPlatformReview ? 'Update Feedback' : 'Submit Feedback') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* ===================================================
       TRAVEL EASY LANDING PAGE STYLES
       All classes prefixed with "te-" to avoid conflicts
    =================================================== */

    /* ---------- RESET for home page ---------- */
    :host {
      display: block;
      font-family: 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
      color: #1e293b;
    }

    /* ============ HERO ============ */
    .te-hero {
      position: relative;
      min-height: 550px;
      background-image: url('/assets/images/travel-hero.png');
      background-size: cover;
      background-position: center bottom;
      background-repeat: no-repeat;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 92px 0 22px;
      overflow-x: clip;
      overflow-y: visible;
    }
    .te-hero-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(
        ellipse 52% 48% at 24% 38%,
        rgba(255, 255, 255, 0.42) 0%,
        rgba(255, 255, 255, 0.12) 65%,
        rgba(255, 255, 255, 0) 100%
      );
      pointer-events: none;
    }
    .te-hero-content {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 1200px;
      margin: 0 auto;
      padding: 12px 32px 26px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .te-hero-left {
      max-width: 650px;
    }
    .te-hero-title {
      font-family: Georgia, 'Times New Roman', Times, serif;
      font-size: clamp(40px, 4.8vw, 58px);
      font-weight: 700;
      line-height: 1.08;
      color: #0b192c;
      margin-bottom: 12px;
    }
    .te-hero-title-blue { color: #0d5bd9; }
    .te-hero-subtitle {
      font-size: 16.5px;
      color: #0f172a;
      margin-bottom: 24px;
      font-weight: 500;
    }
    .te-hero-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 22px;
    }
    .te-badge {
      display: flex;
      align-items: center;
      gap: 10px;
      background: transparent;
      padding: 0;
      border: none;
      box-shadow: none;
    }
    .te-badge-icon-wrap {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.92);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      flex-shrink: 0;
    }
    .te-badge-icon {
      font-size: 17px;
      color: #0f172a;
      flex-shrink: 0;
    }
    .te-badge-title {
      font-size: 13.5px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.2;
    }
    .te-badge-sub {
      font-size: 12px;
      color: #1e293b;
      font-weight: 500;
    }
    .te-hero-right {
      flex-shrink: 0;
      align-self: flex-start;
      margin-top: 32px;
    }
    .te-hero-tagline {
      position: relative;
      font-size: clamp(20px, 2.4vw, 27px);
      font-weight: 600;
      color: #ffffff;
      text-align: center;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
      font-style: italic;
      line-height: 1.25;
      transform: rotate(-4deg);
      padding-bottom: 8px;
    }
    .te-hero-tagline::after {
      content: '';
      display: block;
      width: 72%;
      height: 3px;
      margin: 4px auto 0;
      background: #facc15;
      border-radius: 4px;
    }

    /* ============ SEARCH PANEL (OVERLAPPING HERO BOTTOM) ============ */
    .te-search-wrapper {
      display: flex;
      justify-content: center;
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 32px;
    }
    .te-search-panel {
      background: transparent;
      border-radius: 0;
      box-shadow: none;
      padding: 0;
      width: 100%;
      overflow: visible;
    }
    .te-search-tabs {
      display: flex;
      align-items: stretch;
      gap: 4px;
      border-bottom: none;
    }
    .te-tab {
      position: relative;
      padding: 13px 34px;
      border: none;
      border-radius: 12px 12px 0 0;
      background: rgba(255, 255, 255, 0.92);
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(4px);
    }
    .te-tab:hover { color: #0d5bd9; }
    .te-tab--active {
      color: #ffffff;
      background: #0d5bd9;
    }
    .te-tab--active:hover { color: #ffffff; }
    .te-tab--active::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      border-left: 7px solid transparent;
      border-right: 7px solid transparent;
      border-bottom: 7px solid #ffffff;
    }
    .te-search-form {
      background: #ffffff;
      border-radius: 10px 14px 14px 14px;
      box-shadow: 0 10px 36px rgba(0, 0, 0, 0.18);
      padding: 18px 26px 22px;
    }
    .te-search-fields {
      display: flex;
      align-items: flex-end;
      gap: 14px;
      flex-wrap: wrap;
    }
    .te-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
      min-width: 140px;
    }
    .te-field--wide { flex: 2; min-width: 200px; }
    .te-search-fields--hotel { gap: 12px; }
    .te-field--hotel-city { flex: 1.5; min-width: 185px; }
    .te-field--hotel-date { flex: 1; min-width: 138px; }
    .te-field--popover {
      position: relative;
      flex: 1.05;
      min-width: 150px;
    }
    .te-field--rooms {
      flex: 0.85;
      min-width: 122px;
    }
    .te-picker-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 11px 12px;
      border: 1.5px solid #dbe3ee;
      border-radius: 8px;
      background: #ffffff;
      color: #0f172a;
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .te-picker-trigger:hover,
    .te-picker-trigger--open {
      border-color: #0d5bd9;
    }
    .te-picker-trigger--open {
      box-shadow: 0 0 0 3px rgba(13, 91, 217, 0.1);
    }
    .te-picker-icon {
      color: #334155;
      font-size: 13.5px;
      flex-shrink: 0;
    }
    .te-picker-text {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .te-picker-chevron {
      font-size: 11px;
      color: #64748b;
      transition: transform 0.2s;
      flex-shrink: 0;
    }
    .te-picker-chevron--open {
      transform: rotate(180deg);
    }
    .te-popover {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      z-index: 60;
      width: 260px;
      background: #ffffff;
      border: 1px solid #dbe3ee;
      border-radius: 12px;
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16);
      padding: 14px 16px;
    }
    .te-popover--right {
      right: 0;
      left: auto;
    }
    .te-popover-header {
      font-size: 13px;
      font-weight: 700;
      color: #0f172a;
      padding-bottom: 8px;
      margin-bottom: 8px;
      border-bottom: 1px solid #e2e8f0;
    }
    .te-stepper-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 0;
      gap: 12px;
    }
    .te-stepper-row--bordered {
      border-top: 1px solid #f1f5f9;
    }
    .te-stepper-title {
      font-size: 13.5px;
      font-weight: 600;
      color: #0f172a;
    }
    .te-stepper-sub {
      font-size: 11.5px;
      color: #64748b;
    }
    .te-stepper-controls {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .te-stepper-btn {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-weight: 700;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s;
    }
    .te-stepper-btn:hover:not(:disabled) {
      border-color: #0d5bd9;
      color: #0d5bd9;
      background: #eff6ff;
    }
    .te-stepper-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .te-stepper-val {
      min-width: 20px;
      text-align: center;
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
    }
    .te-popover-footer {
      padding-top: 10px;
      margin-top: 6px;
      border-top: 1px solid #f1f5f9;
      text-align: right;
    }
    .te-popover-done {
      padding: 6px 16px;
      border-radius: 999px;
      border: none;
      background: #0d5bd9;
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .te-popover-done:hover {
      background: #0a4bb5;
    }
    .te-field-label {
      font-size: 13px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: 0;
    }
    .te-input-wrap {
      position: relative;
    }
    .te-input-icon {
      position: absolute;
      left: 13px;
      top: 50%;
      transform: translateY(-50%);
      color: #334155;
      font-size: 14px;
      pointer-events: none;
    }
    .te-input {
      width: 100%;
      padding: 11px 12px 11px 36px;
      border: 1.5px solid #dbe3ee;
      border-radius: 8px;
      font-size: 14px;
      color: #0f172a;
      background: #ffffff;
      transition: border-color 0.2s;
      outline: none;
    }
    .te-input:focus { border-color: #0d5bd9; background: white; }
    .te-input::placeholder { color: #94a3b8; }
    .te-swap-btn {
      width: 38px; height: 38px;
      border-radius: 50%;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      color: #0f172a;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      margin-bottom: 3px;
      transition: all 0.2s;
    }
    .te-swap-btn:hover {
      background: #eff6ff;
      color: #0d5bd9;
      border-color: #0d5bd9;
    }
    .te-search-btn {
      padding: 11px 30px;
      background: #0d5bd9;
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      display: flex; align-items: center;
      transition: background 0.2s;
      flex-shrink: 0;
    }
    .te-search-btn:hover { background: #0a4bb5; }
    .te-search-btn:disabled {
      background: #93c5fd;
      cursor: not-allowed;
    }
    .te-search-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      padding: 9px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
    }
    .te-input--error {
      border-color: #ef4444 !important;
      background-color: #fff8f8;
    }

    /* ============ COMMON CONTAINER ============ */
    .te-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 32px;
    }
    .te-section-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-bottom: 28px;
    }
    .te-section-label {
      font-size: 12px;
      font-weight: 700;
      color: #0d5bd9;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .te-section-label--blue { color: #0d5bd9; }
    .te-section-title {
      font-size: clamp(22px, 3vw, 32px);
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 6px;
      line-height: 1.2;
    }
    .te-section-sub {
      font-size: 14px;
      color: #64748b;
      margin: 0;
    }
    .te-section-left { flex: 1; }

    /* ============ DESTINATIONS ============ */
    .te-destinations {
      background: #f0f7ff;
      padding: 48px 0 60px;
    }
    .te-view-all {
      display: inline-flex;
      align-items: center;
      padding: 9px 18px;
      border: 1.5px solid #1a56db;
      border-radius: 24px;
      color: #1a56db;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      white-space: nowrap;
      transition: all 0.2s;
      flex-shrink: 0;
      margin-left: 20px;
    }
    .te-view-all:hover {
      background: #1a56db;
      color: white;
    }
    .te-dest-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 16px;
    }
    .te-dest-card {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 12px rgba(0,0,0,0.07);
      transition: transform 0.2s, box-shadow 0.2s;
      cursor: pointer;
    }
    .te-dest-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 24px rgba(0,0,0,0.12);
    }
    .te-dest-img-wrap {
      width: 100%;
      height: 140px;
      overflow: hidden;
    }
    .te-dest-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.3s;
    }
    .te-dest-card:hover .te-dest-img { transform: scale(1.05); }
    .te-dest-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 12px 12px 14px;
    }
    .te-dest-name {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.2;
    }
    .te-dest-sub {
      font-size: 11.5px;
      color: #64748b;
      margin-top: 2px;
    }
    .te-dest-arrow {
      width: 28px; height: 28px;
      border-radius: 50%;
      border: 1.5px solid #e2e8f0;
      background: white;
      color: #64748b;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      font-size: 11px;
      flex-shrink: 0;
      transition: all 0.2s;
    }
    .te-dest-card:hover .te-dest-arrow,
    .te-dest-card:focus-visible .te-dest-arrow {
      background: #1a56db;
      border-color: #1a56db;
      color: white;
    }
    .te-dest-card:focus-visible {
      outline: 2px solid #0d5bd9;
      outline-offset: 2px;
    }

    /* ============ POPULAR BUS ROUTES ============ */
    .te-routes-section {
      background: #ffffff;
      padding: 56px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .te-routes-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 18px;
    }
    .te-route-card {
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 14px;
      padding: 18px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
      outline: none;
    }
    .te-route-card:hover,
    .te-route-card:focus-visible {
      transform: translateY(-3px);
      background: #ffffff;
      border-color: #93c5fd;
      box-shadow: 0 10px 24px rgba(13, 91, 217, 0.1);
    }
    .te-route-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .te-route-badge {
      font-size: 11.5px;
      font-weight: 700;
      color: #0d5bd9;
      background: #eff6ff;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .te-route-fare {
      font-size: 13px;
      font-weight: 800;
      color: #0f172a;
    }
    .te-route-cities {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      flex-wrap: wrap;
    }
    .te-route-arrow-mid {
      color: #0d5bd9;
      font-size: 12px;
    }
    .te-route-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      font-size: 12px;
    }
    .te-route-meta {
      color: #64748b;
    }
    .te-route-cta {
      color: #0d5bd9;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      white-space: nowrap;
    }

    /* ============ FEATURED HOTELS ============ */
    .te-hotels-section {
      background: #f8fafc;
      padding: 56px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .te-hotels-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 18px;
    }
    .te-hotel-card {
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      box-shadow: 0 2px 12px rgba(15, 23, 42, 0.05);
      transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
      outline: none;
    }
    .te-hotel-card:hover,
    .te-hotel-card:focus-visible {
      transform: translateY(-4px);
      border-color: #93c5fd;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.11);
    }
    .te-hotel-img-wrap {
      position: relative;
      height: 155px;
      overflow: hidden;
      background: #e2e8f0;
    }
    .te-hotel-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.35s;
    }
    .te-hotel-card:hover .te-hotel-img {
      transform: scale(1.05);
    }
    .te-hotel-type-badge {
      position: absolute;
      left: 10px;
      top: 10px;
      background: rgba(15, 23, 42, 0.78);
      color: #ffffff;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .te-hotel-rating-badge {
      position: absolute;
      right: 10px;
      top: 10px;
      background: #ffffff;
      color: #b45309;
      font-size: 11.5px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
    }
    .te-hotel-body {
      padding: 16px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .te-hotel-city {
      font-size: 12px;
      font-weight: 600;
      color: #0d5bd9;
      margin-bottom: 4px;
    }
    .te-hotel-name {
      font-size: 15.5px;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 4px;
      line-height: 1.3;
    }
    .te-hotel-sub {
      font-size: 12.5px;
      color: #64748b;
      margin: 0 0 14px;
      flex: 1;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .te-hotel-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 10px;
      border-top: 1px solid #f1f5f9;
      font-size: 12.5px;
    }
    .te-hotel-price-val {
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
    }
    .te-hotel-price-unit {
      font-size: 12px;
      color: #64748b;
    }

    /* ============ TRAVEL MADE SIMPLER ============ */
    .te-simpler {
      padding: 64px 0;
      background: white;
    }
    .te-simpler-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 60px;
      align-items: center;
    }
    .te-simpler-title {
      font-size: clamp(24px, 2.8vw, 36px);
      font-weight: 800;
      color: #0f172a;
      line-height: 1.2;
      margin: 10px 0 16px;
    }
    .te-simpler-desc {
      font-size: 15px;
      color: #475569;
      line-height: 1.7;
      margin-bottom: 32px;
    }
    .te-stats-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .te-stat-card {
      display: flex;
      align-items: center;
      gap: 14px;
      background: #f8fafc;
      border-radius: 12px;
      padding: 18px 20px;
      border: 1px solid #e2e8f0;
    }
    .te-stat-icon {
      width: 48px; height: 48px;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .te-stat-icon--blue   { background: #eff6ff; color: #1a56db; }
    .te-stat-icon--green  { background: #f0fdf4; color: #16a34a; }
    .te-stat-icon--orange { background: #fff7ed; color: #ea580c; }
    .te-stat-icon--purple { background: #faf5ff; color: #9333ea; }
    .te-stat-number {
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
      line-height: 1;
    }
    .te-stat-label {
      font-size: 13px;
      color: #64748b;
      margin-top: 3px;
    }
    .te-simpler-right {
      display: flex;
      justify-content: center;
    }
    .te-simpler-img-wrap {
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 16px 48px rgba(0,0,0,0.14);
      width: 100%;
      max-width: 800px;
    }
    .te-simpler-img {
      width: 100%;
      height: 500px;
      object-fit: cover;
      display: block;
    }

    /* ============ TESTIMONIALS ============ */
    .te-testimonials {
      background: #f8fafc;
      padding: 64px 0;
    }
    .te-testi-nav {
      display: flex;
      gap: 10px;
    }
    .te-testi-nav-btn {
      width: 38px; height: 38px;
      border-radius: 50%;
      border: 1.5px solid #e2e8f0;
      background: white;
      color: #64748b;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
    }
    .te-testi-nav-btn:hover {
      background: #1a56db;
      border-color: #1a56db;
      color: white;
    }
    .te-testi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }
    .te-stars {
      color: #f59e0b;
      font-size: 14px;
      margin-bottom: 12px;
      display: flex;
      gap: 3px;
    }
    .te-star--muted {
      color: #cbd5e1;
    }
    .te-testi-card {
      background: white;
      border-radius: 14px;
      padding: 24px;
      border: 1.5px solid #e2e8f0;
      box-shadow: 0 2px 12px rgba(0,0,0,0.05);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .te-testi-text {
      font-size: 14px;
      color: #374151;
      line-height: 1.65;
      margin-bottom: 20px;
      flex: 1;
    }
    .te-testi-author {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .te-testi-avatar {
      width: 44px; height: 44px;
      border-radius: 50%;
      background: #e2e8f0;
      display: flex; align-items: center; justify-content: center;
      color: #64748b;
      font-size: 18px;
      flex-shrink: 0;
    }
    .te-testi-name {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
    }
    .te-testi-role {
      font-size: 12px;
      color: #94a3b8;
    }
    .te-testi-dots {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-top: 28px;
    }
    .te-dot {
      width: 10px; height: 10px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: #cbd5e1;
      cursor: pointer;
      transition: all 0.2s;
    }
    .te-dot--active {
      background: #1a56db;
      width: 24px;
      border-radius: 5px;
    }
    .te-feedback-cta-btn {
      display: inline-flex;
      align-items: center;
      padding: 9px 18px;
      border-radius: 999px;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
    }
    .te-feedback-cta-btn:hover {
      background: #1a56db;
      color: #ffffff;
      border-color: #1a56db;
    }
    .te-feedback-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      border-radius: 12px;
      margin-bottom: 18px;
      font-size: 14px;
      font-weight: 500;
    }
    .te-feedback-banner--info {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1e3a8a;
    }
    .te-feedback-banner--success {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
    }
    .te-banner-link {
      font-weight: 700;
      color: #1d4ed8;
      text-decoration: underline;
    }
    .te-testi-verified-pill {
      display: inline-flex;
      align-items: center;
      font-size: 11px;
      font-weight: 700;
      color: #047857;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-radius: 999px;
      padding: 2px 9px;
    }
    .te-testi-context {
      font-size: 11.5px;
      color: #64748b;
      margin-top: 2px;
      max-width: 240px;
    }

    /* ============ PARTNER ONBOARDING ============ */
    .te-partners {
      padding: 68px 0;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
    }
    .te-partners-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin-bottom: 24px;
    }
    .te-partner-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 6px 22px rgba(15, 23, 42, 0.05);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .te-partner-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 14px 32px rgba(15, 23, 42, 0.09);
    }
    .te-partner-media {
      position: relative;
      height: 196px;
      overflow: hidden;
      background: #e2e8f0;
    }
    .te-partner-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .te-partner-pill {
      position: absolute;
      left: 16px;
      bottom: 14px;
      display: inline-flex;
      align-items: center;
      padding: 6px 13px;
      border-radius: 999px;
      background: rgba(11, 30, 59, 0.88);
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      backdrop-filter: blur(4px);
    }
    .te-partner-pill--teal {
      background: rgba(15, 118, 110, 0.9);
    }
    .te-partner-body {
      padding: 24px;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .te-partner-title {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 8px;
    }
    .te-partner-desc {
      font-size: 14px;
      color: #475569;
      line-height: 1.55;
      margin: 0 0 16px;
    }
    .te-partner-perks {
      list-style: none;
      padding: 0;
      margin: 0 0 22px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }
    .te-partner-perks li {
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 13.5px;
      color: #334155;
    }
    .te-partner-perks i {
      color: #16a34a;
      font-size: 14px;
    }
    .te-partner-actions {
      display: flex;
      align-items: center;
    }
    .te-partner-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 11px 22px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 700;
      text-decoration: none;
      transition: background 0.2s ease, transform 0.15s ease;
    }
    .te-partner-btn--primary {
      background: #1a56db;
      color: #ffffff;
    }
    .te-partner-btn--primary:hover {
      background: #1648c0;
      transform: translateY(-1px);
    }
    .te-partner-login-bar {
      background: #ffffff;
      border: 1px solid #dbeafe;
      border-radius: 14px;
      padding: 16px 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .te-partner-login-copy {
      display: flex;
      align-items: center;
      font-size: 14px;
      color: #334155;
    }
    .te-partner-login-btn {
      display: inline-flex;
      align-items: center;
      padding: 9px 20px;
      border-radius: 999px;
      border: 1.5px solid #1a56db;
      color: #1a56db;
      font-weight: 700;
      font-size: 13.5px;
      text-decoration: none;
      white-space: nowrap;
      transition: all 0.2s ease;
    }
    .te-partner-login-btn:hover {
      background: #1a56db;
      color: #ffffff;
    }

    /* ============ RESPONSIVE ============ */
    @media (max-width: 1100px) {
      .te-dest-grid { grid-template-columns: repeat(3, 1fr); }
      .te-routes-grid,
      .te-hotels-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 900px) {
      .te-simpler-grid { grid-template-columns: 1fr; gap: 36px; }
      .te-simpler-right { order: -1; }
      .te-simpler-img { height: 280px; }
      .te-partners-grid { grid-template-columns: 1fr; }
      .te-testi-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 768px) {
      .te-hero { height: auto; min-height: auto; padding: 76px 0 24px; }
      .te-hero-content { flex-direction: column; align-items: flex-start; padding: 16px 20px 24px; }
      .te-hero-right { display: none; }
      .te-hero-badges { gap: 14px; }
      .te-badge { min-width: auto; flex: 1 0 calc(50% - 7px); }
      .te-search-wrapper { margin-top: 0; padding: 0 16px; }
      .te-search-fields { flex-direction: column; }
      .te-swap-btn { display: flex; align-self: center; margin: 2px 0; transform: rotate(90deg); }
      .te-field { min-width: 100%; }
      .te-popover, .te-popover--right { width: 100%; left: 0; right: auto; }
      .te-search-btn { width: 100%; justify-content: center; }
      .te-dest-grid { grid-template-columns: repeat(2, 1fr); }
      .te-routes-grid,
      .te-hotels-grid { grid-template-columns: 1fr; }
      .te-testi-grid { grid-template-columns: 1fr; }
      .te-container { padding: 0 16px; }
      .te-section-header { flex-direction: column; align-items: flex-start; gap: 12px; }
    }
    @media (max-width: 480px) {
      .te-dest-grid { grid-template-columns: 1fr 1fr; gap: 10px; }
      .te-stats-grid { grid-template-columns: 1fr 1fr; }
    }
  `]
})
export class HomeComponent implements OnInit {
  searchTab: 'bus' | 'hotel' = 'bus';
  busFrom = '';
  busTo = '';
  busDate = '';
  hotelCity = '';
  hotelCheckIn = '';
  hotelCheckOut = '';
  hotelAdults = 2;
  hotelChildren = 0;
  hotelRooms = 1;
  isGuestsOpen = false;
  isRoomsOpen = false;
  testimonialPage = 0;

  currentUser: User | null = null;
  myPlatformReview: TravellerReviewRecord | null = null;
  showPlatformFeedbackModal = false;
  platformFeedbackRating = 5;
  hoverPlatformRating = 0;
  platformFeedbackComment = '';
  platformFeedbackCategory: PlatformExperienceCategory = 'OVERALL';
  platformExperienceCategories = PLATFORM_EXPERIENCE_CATEGORIES;
  isSubmittingPlatformFeedback = false;
  platformFeedbackError = '';
  platformFeedbackNotice: { type: 'success' | 'info'; message: string } | null = null;

  private readonly defaultPopularCities: string[] = [
    'Bengaluru',
    'Hyderabad',
    'Vijayawada',
    'Chennai',
    'Goa',
    'Ooty',
    'Munnar',
    'Varanasi'
  ];

  popularCities: string[] = [...this.defaultPopularCities];

  private readonly fallbackBusRoutes: PopularBusRouteItem[] = [
    { origin: 'Bengaluru', destination: 'Hyderabad', scheduleCount: 0, minFare: null },
    { origin: 'Vijayawada', destination: 'Hyderabad', scheduleCount: 0, minFare: null },
    { origin: 'Hyderabad', destination: 'Bengaluru', scheduleCount: 0, minFare: null },
    { origin: 'Bengaluru', destination: 'Chennai', scheduleCount: 0, minFare: null }
  ];

  popularBusRoutes: PopularBusRouteItem[] = [...this.fallbackBusRoutes];

  private readonly fallbackFeaturedHotels: FeaturedHotelCard[] = [
    {
      id: 0,
      name: 'Luxury Stays in Hyderabad',
      city: 'Hyderabad',
      propertyType: 'Hotel',
      starRating: 5,
      minPrice: null,
      imageUrl: 'assets/images/gsr_premier.jpg',
      subtitle: 'Business suites, heritage stays & city-center hotels'
    },
    {
      id: 0,
      name: 'Premier Hotels in Vijayawada',
      city: 'Vijayawada',
      propertyType: 'Hotel',
      starRating: 4,
      minPrice: null,
      imageUrl: 'assets/images/5-starHotel.jpg',
      subtitle: 'Comfortable stays near transit hubs and riverside dining'
    },
    {
      id: 0,
      name: 'Garden City Stays in Bengaluru',
      city: 'Bengaluru',
      propertyType: 'Resort',
      starRating: 5,
      minPrice: null,
      imageUrl: 'assets/images/superior_rooms.jpg',
      subtitle: 'Modern boutique properties & executive suites'
    },
    {
      id: 0,
      name: 'Coastal Retreats in Goa',
      city: 'Goa',
      propertyType: 'Resort',
      starRating: 5,
      minPrice: null,
      imageUrl: 'assets/images/executive_suites.jpg',
      subtitle: 'Beachside resorts and relaxing holiday getaways'
    }
  ];

  featuredHotels: FeaturedHotelCard[] = [...this.fallbackFeaturedHotels];

  platformStats = {
    travellers: '10,000+',
    busOperators: '500+',
    hotels: '2,000+',
    destinations: '1,000+'
  };

  busErrorMessage = '';
  hotelErrorMessage = '';
  busErrors = { from: false, to: false, date: false };
  hotelErrors = { city: false, checkIn: false, checkOut: false };
  isSearchingBus = false;
  isSearchingHotel = false;

  get minDate(): string {
    return this.getTodayDate();
  }

  get minCheckOutDate(): string {
    return this.hotelCheckIn ? this.getTomorrowDate(this.hotelCheckIn) : this.getTomorrowDate();
  }

  getTodayDate(): string {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parseISODate(isoStr: string): Date {
    const parts = (isoStr || '').split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
        return new Date(year, month - 1, day, 12, 0, 0);
      }
    }
    return new Date();
  }

  getTomorrowDate(baseDateStr?: string): string {
    const d = baseDateStr ? this.parseISODate(baseDateStr) : new Date();
    d.setDate(d.getDate() + 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  get guestsSummary(): string {
    const adultLabel = this.hotelAdults === 1 ? '1 Adult' : `${this.hotelAdults} Adults`;
    if (this.hotelChildren === 0) {
      return adultLabel;
    }
    const childLabel = this.hotelChildren === 1 ? '1 Child' : `${this.hotelChildren} Children`;
    return `${adultLabel}, ${childLabel}`;
  }

  get roomsSummary(): string {
    return this.hotelRooms === 1 ? '1 Room' : `${this.hotelRooms} Rooms`;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (!target || !target.closest('.te-field--popover')) {
      this.isGuestsOpen = false;
      this.isRoomsOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    this.isGuestsOpen = false;
    this.isRoomsOpen = false;
  }

  toggleGuestsPopover(event: Event) {
    event.stopPropagation();
    this.isRoomsOpen = false;
    this.isGuestsOpen = !this.isGuestsOpen;
  }

  toggleRoomsPopover(event: Event) {
    event.stopPropagation();
    this.isGuestsOpen = false;
    this.isRoomsOpen = !this.isRoomsOpen;
  }

  incrementAdults() {
    if (this.hotelAdults < 16) this.hotelAdults++;
  }

  decrementAdults() {
    if (this.hotelAdults > 1) this.hotelAdults--;
  }

  incrementChildren() {
    if (this.hotelChildren < 10) this.hotelChildren++;
  }

  decrementChildren() {
    if (this.hotelChildren > 0) this.hotelChildren--;
  }

  incrementRooms() {
    if (this.hotelRooms < 10) this.hotelRooms++;
  }

  decrementRooms() {
    if (this.hotelRooms > 1) this.hotelRooms--;
  }

  setTab(tab: 'bus' | 'hotel') {
    this.searchTab = tab;
    this.busErrorMessage = '';
    this.hotelErrorMessage = '';
    this.isGuestsOpen = false;
    this.isRoomsOpen = false;
  }

  clearBusError(field: 'from' | 'to' | 'date') {
    this.busErrors[field] = false;
    if (!this.busErrors.from && !this.busErrors.to && !this.busErrors.date) {
      this.busErrorMessage = '';
    }
  }

  clearHotelError(field: 'city' | 'checkIn' | 'checkOut') {
    this.hotelErrors[field] = false;
    if (!this.hotelErrors.city && !this.hotelErrors.checkIn && !this.hotelErrors.checkOut) {
      this.hotelErrorMessage = '';
    }
  }

  onCheckInChange() {
    this.clearHotelError('checkIn');
    if (this.hotelCheckIn && this.hotelCheckOut && this.hotelCheckOut <= this.hotelCheckIn) {
      this.hotelCheckOut = this.getTomorrowDate(this.hotelCheckIn);
    }
  }

  destinations: Destination[] = getHomeFeaturedDestinations();

  private readonly curatedTestimonials: TestimonialCard[] = [
    {
      name: 'Arjun Mehta',
      review: 'Booking was super easy and the service was excellent. Had a wonderful trip to Goa!',
      rating: 5,
      role: 'Verified Bus Traveller'
    },
    {
      name: 'Sneha Iyer',
      review: 'Great hotel options and seamless booking experience. Highly recommended!',
      rating: 5,
      role: 'Verified Hotel Guest'
    },
    {
      name: 'Rohit Verma',
      review: 'Reliable service, competitive prices and amazing support throughout the journey.',
      rating: 5,
      role: 'Verified Bus Traveller'
    },
    {
      name: 'Priya Nair',
      review: 'Picking our seats with boarding point timings made our overnight trip to Munnar stress-free.',
      rating: 5,
      role: 'Verified Bus Traveller'
    },
    {
      name: 'Karthik Reddy',
      review: 'Instant room confirmation and transparent pricing with zero last-minute surprises in Hyderabad.',
      rating: 4,
      role: 'Verified Hotel Guest'
    },
    {
      name: 'Meera Krishnan',
      review: 'Booked both our intercity coach and Ooty stay in minutes. Smooth experience end to end!',
      rating: 5,
      role: 'Verified Traveller'
    }
  ];

  readonly testimonialPageSize = 3;
  testimonials: TestimonialCard[] = [...this.curatedTestimonials];

  get totalTestimonialPages(): number {
    return Math.max(1, Math.ceil(this.testimonials.length / this.testimonialPageSize));
  }

  get testimonialPages(): number[] {
    return Array.from({ length: this.totalTestimonialPages }, (_, i) => i);
  }

  get visibleTestimonials(): TestimonialCard[] {
    const start = this.testimonialPage * this.testimonialPageSize;
    return this.testimonials.slice(start, start + this.testimonialPageSize);
  }

  constructor(
    private router: Router,
    private authService: AuthService,
    private reviewService: ReviewService,
    private busService: BusService,
    private hotelService: HotelService
  ) {
    this.busDate = this.getTodayDate();
    this.hotelCheckIn = this.getTodayDate();
    this.hotelCheckOut = this.getTomorrowDate();

    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user && user.role === 'ROLE_CUSTOMER') {
        this.loadMyPlatformReview();
      } else {
        this.myPlatformReview = null;
      }
    });
  }

  ngOnInit() {
    this.loadFeaturedTestimonials();
    this.loadPublicDiscoveryAndStats();
  }

  private formatStatCount(count: number): string {
    return `${count.toLocaleString('en-IN')}+`;
  }

  private mergeCityLists(...lists: Array<string[] | undefined>): string[] {
    const map = new Map<string, string>();
    for (const list of lists) {
      for (const raw of list || []) {
        const trimmed = (raw || '').trim();
        if (trimmed && !map.has(trimmed.toLowerCase())) {
          map.set(trimmed.toLowerCase(), trimmed);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }

  private loadPublicDiscoveryAndStats() {
    forkJoin({
      bus: this.busService.getPublicDiscovery(),
      hotel: this.hotelService.getPublicSummary(),
      users: this.authService.getPublicUserStats()
    }).subscribe(({ bus, hotel, users }) => {
      const mergedCities = this.mergeCityLists(
        this.defaultPopularCities,
        bus?.cities,
        hotel?.cities
      );
      if (mergedCities.length > 0) {
        this.popularCities = mergedCities;
      }

      if (Array.isArray(bus?.popularRoutes) && bus.popularRoutes.length > 0) {
        this.popularBusRoutes = bus.popularRoutes.slice(0, 4);
      }

      if (Array.isArray(hotel?.featuredHotels) && hotel.featuredHotels.length > 0) {
        this.featuredHotels = hotel.featuredHotels.slice(0, 4).map((h: HotelPublicDto) => ({
          id: h.id,
          name: h.name,
          city: h.city,
          propertyType: this.formatPropertyTypeLabel(h.propertyType),
          starRating: h.starRating || 4,
          minPrice: h.minPrice ?? null,
          imageUrl: resolveImageUrl(h.imageUrl, DEFAULT_HOTEL_PLACEHOLDER),
          subtitle: h.address ? `${h.address}${h.amenities ? ' · ' + h.amenities : ''}` : (h.amenities || 'Verified Travel Easy stay')
        }));
      }

      if (users) {
        if (users.travellers > 0) {
          this.platformStats.travellers = this.formatStatCount(users.travellers);
        }
        if (users.busOperators > 0) {
          this.platformStats.busOperators = this.formatStatCount(users.busOperators);
        }
      }
      if (hotel && hotel.totalActiveHotels > 0) {
        this.platformStats.hotels = this.formatStatCount(hotel.totalActiveHotels);
      }
      if (mergedCities.length > 0 && (bus?.cities?.length > 0 || hotel?.cities?.length > 0)) {
        this.platformStats.destinations = this.formatStatCount(mergedCities.length);
      }
    });
  }

  private formatPropertyTypeLabel(raw?: string): string {
    const upper = (raw || '').trim().toUpperCase();
    if (upper === 'RESORT') return 'Resort';
    if (upper === 'GUEST_HOUSE' || upper === 'GUESTHOUSE') return 'Guest House';
    if (upper.includes('APARTMENT')) return 'Apartment';
    return 'Hotel';
  }

  openPopularRoute(route: PopularBusRouteItem) {
    const date = route.nextTravelDate && route.nextTravelDate >= this.minDate
      ? route.nextTravelDate
      : (this.busDate || this.minDate);
    this.router.navigate(['/customer/buses'], {
      queryParams: {
        from: route.origin,
        to: route.destination,
        date
      }
    });
  }

  openFeaturedHotel(hotel: FeaturedHotelCard) {
    const checkIn = this.hotelCheckIn || this.minDate;
    const checkOut = this.hotelCheckOut && this.hotelCheckOut > checkIn
      ? this.hotelCheckOut
      : this.getTomorrowDate(checkIn);

    if (hotel.id > 0) {
      this.router.navigate(['/customer/hotels', hotel.id], {
        queryParams: {
          city: hotel.city,
          checkIn,
          checkOut,
          rooms: this.hotelRooms,
          adults: this.hotelAdults,
          children: this.hotelChildren
        }
      });
      return;
    }

    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        city: hotel.city,
        checkIn,
        checkOut,
        rooms: this.hotelRooms,
        adults: this.hotelAdults,
        children: this.hotelChildren
      }
    });
  }

  onHotelImageError(event: Event) {
    const img = event.target as HTMLImageElement | null;
    if (img && img.src !== DEFAULT_HOTEL_PLACEHOLDER) {
      img.src = DEFAULT_HOTEL_PLACEHOLDER;
    }
  }

  private formatExperienceCategory(category?: string | null): string | null {
    const upper = (category || '').trim().toUpperCase();
    if (!upper) return null;
    const found = this.platformExperienceCategories.find(c => c.value === upper);
    return found ? found.label : null;
  }

  private loadFeaturedTestimonials() {
    this.reviewService.getFeaturedReviews(9).subscribe(items => {
      if (!Array.isArray(items) || items.length === 0) {
        this.testimonials = [...this.curatedTestimonials];
        this.testimonialPage = 0;
        return;
      }

      const liveCards: TestimonialCard[] = items
        .filter((item: FeaturedReviewItem) => !!item && !!item.comment && item.comment.trim().length > 0)
        .map((item: FeaturedReviewItem) => {
          const rawRating = Number(item.rating);
          const rating = Number.isFinite(rawRating) ? Math.max(1, Math.min(5, Math.round(rawRating))) : 5;
          const serviceType = (item.serviceType || '').toUpperCase();
          const role = serviceType === 'BUS'
            ? 'Verified Bus Traveller'
            : (serviceType === 'HOTEL' ? 'Verified Hotel Guest' : (item.verifiedTrip ? 'Verified Traveller' : 'TravelEasy Member'));
          const categoryLabel = serviceType === 'PLATFORM' ? this.formatExperienceCategory(item.experienceCategory) : null;
          const contextLabel = serviceType === 'PLATFORM'
            ? (categoryLabel || 'TravelEasy Platform')
            : (item.serviceTitle ? item.serviceTitle.trim() : undefined);
          return {
            name: (item.customerName || '').trim() || 'TravelEasy Traveller',
            review: item.comment.trim(),
            rating,
            role,
            contextLabel,
            verified: serviceType === 'BUS' || serviceType === 'HOTEL' || Boolean(item.verifiedTrip)
          };
        });

      if (liveCards.length >= 6) {
        this.testimonials = liveCards.slice(0, 9);
      } else {
        const merged = [...liveCards];
        for (const fallback of this.curatedTestimonials) {
          if (merged.length >= 6) break;
          const duplicate = merged.some(
            m => m.review.toLowerCase() === fallback.review.toLowerCase()
          );
          if (!duplicate) {
            merged.push(fallback);
          }
        }
        this.testimonials = merged;
      }

      if (this.testimonialPage >= this.totalTestimonialPages) {
        this.testimonialPage = 0;
      }
    });
  }

  swapCities() {
    const tmp = this.busFrom;
    this.busFrom = this.busTo;
    this.busTo = tmp;
    this.clearBusError('from');
    this.clearBusError('to');
  }

  searchBuses() {
    this.busErrorMessage = '';
    this.busErrors = { from: false, to: false, date: false };

    const from = this.busFrom ? this.busFrom.trim() : '';
    const to = this.busTo ? this.busTo.trim() : '';
    const date = this.busDate ? this.busDate.trim() : '';

    if (!from) {
      this.busErrorMessage = 'Please enter a source city.';
      this.busErrors.from = true;
      return;
    }
    if (!to) {
      this.busErrorMessage = 'Please enter a destination city.';
      this.busErrors.to = true;
      return;
    }
    if (from.toLowerCase() === to.toLowerCase()) {
      this.busErrorMessage = 'Source and destination cities cannot be the same.';
      this.busErrors.from = true;
      this.busErrors.to = true;
      return;
    }
    if (!date) {
      this.busErrorMessage = 'Please select a travel date.';
      this.busErrors.date = true;
      return;
    }
    if (date < this.minDate) {
      this.busErrorMessage = 'Travel date cannot be in the past.';
      this.busErrors.date = true;
      return;
    }

    if (this.isSearchingBus) return;
    this.isSearchingBus = true;

    this.router.navigate(['/customer/buses'], {
      queryParams: {
        from: from,
        to: to,
        date: date
      }
    }).finally(() => {
      this.isSearchingBus = false;
    });
  }

  searchHotels() {
    this.hotelErrorMessage = '';
    this.hotelErrors = { city: false, checkIn: false, checkOut: false };

    const city = this.hotelCity ? this.hotelCity.trim() : '';
    const checkIn = this.hotelCheckIn ? this.hotelCheckIn.trim() : '';
    const checkOut = this.hotelCheckOut ? this.hotelCheckOut.trim() : '';

    if (!city) {
      this.hotelErrorMessage = 'Please enter a city or destination.';
      this.hotelErrors.city = true;
      return;
    }
    if (!checkIn) {
      this.hotelErrorMessage = 'Please select a check-in date.';
      this.hotelErrors.checkIn = true;
      return;
    }
    if (checkIn < this.minDate) {
      this.hotelErrorMessage = 'Check-in date cannot be in the past.';
      this.hotelErrors.checkIn = true;
      return;
    }
    if (!checkOut) {
      this.hotelErrorMessage = 'Please select a check-out date.';
      this.hotelErrors.checkOut = true;
      return;
    }
    if (checkOut <= checkIn) {
      this.hotelErrorMessage = 'Check-out date must be later than check-in date.';
      this.hotelErrors.checkOut = true;
      return;
    }

    if (this.hotelAdults < 1) {
      this.hotelErrorMessage = 'At least 1 adult is required.';
      return;
    }
    if (this.hotelRooms < 1) {
      this.hotelErrorMessage = 'At least 1 room is required.';
      return;
    }

    if (this.isSearchingHotel) return;
    this.isSearchingHotel = true;
    this.isGuestsOpen = false;
    this.isRoomsOpen = false;

    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        city: city,
        checkIn: checkIn,
        checkOut: checkOut,
        rooms: this.hotelRooms,
        adults: this.hotelAdults,
        children: this.hotelChildren
      }
    }).finally(() => {
      this.isSearchingHotel = false;
    });
  }

  openDestination(dest: Destination) {
    this.router.navigate(['/customer/destinations', dest.id]);
  }

  prevTestimonial() {
    const total = this.totalTestimonialPages;
    this.testimonialPage = (this.testimonialPage - 1 + total) % total;
  }

  nextTestimonial() {
    const total = this.totalTestimonialPages;
    this.testimonialPage = (this.testimonialPage + 1) % total;
  }

  goToTestimonialPage(index: number) {
    if (index >= 0 && index < this.totalTestimonialPages) {
      this.testimonialPage = index;
    }
  }

  private loadMyPlatformReview() {
    if (typeof this.reviewService.getMyReviews !== 'function') {
      return;
    }
    this.reviewService.getMyReviews().subscribe({
      next: (reviews) => {
        const list = Array.isArray(reviews) ? reviews : [];
        this.myPlatformReview = list.find(r => (r?.serviceType || '').toUpperCase() === 'PLATFORM') || null;
      },
      error: () => {
        this.myPlatformReview = null;
      }
    });
  }

  openPlatformFeedback() {
    if (!this.currentUser) {
      this.platformFeedbackNotice = {
        type: 'info',
        message: 'Sign in with your Traveller account to share feedback about TravelEasy.'
      };
      return;
    }
    if (this.currentUser.role !== 'ROLE_CUSTOMER') {
      this.platformFeedbackNotice = {
        type: 'info',
        message: 'Platform reviews can only be submitted from a Traveller account.'
      };
      return;
    }

    this.platformFeedbackNotice = null;
    this.platformFeedbackError = '';
    this.isSubmittingPlatformFeedback = false;
    this.hoverPlatformRating = 0;

    if (this.myPlatformReview) {
      this.platformFeedbackRating = this.myPlatformReview.rating || 5;
      this.platformFeedbackComment = this.myPlatformReview.comment || '';
      const cat = (this.myPlatformReview.experienceCategory || 'OVERALL').toUpperCase() as PlatformExperienceCategory;
      this.platformFeedbackCategory = this.platformExperienceCategories.some(c => c.value === cat) ? cat : 'OVERALL';
    } else {
      this.platformFeedbackRating = 5;
      this.platformFeedbackComment = '';
      this.platformFeedbackCategory = 'OVERALL';
    }
    this.showPlatformFeedbackModal = true;
  }

  closePlatformFeedbackModal() {
    if (this.isSubmittingPlatformFeedback) return;
    this.showPlatformFeedbackModal = false;
    this.platformFeedbackError = '';
  }

  submitPlatformFeedback() {
    if (!this.currentUser || this.currentUser.role !== 'ROLE_CUSTOMER' || this.isSubmittingPlatformFeedback) {
      return;
    }
    const trimmedComment = (this.platformFeedbackComment || '').trim();
    if (this.platformFeedbackRating < 1 || this.platformFeedbackRating > 5) {
      this.platformFeedbackError = 'Please select a star rating between 1 and 5.';
      return;
    }
    if (!trimmedComment) {
      this.platformFeedbackError = 'Please write a short review before submitting.';
      return;
    }

    this.isSubmittingPlatformFeedback = true;
    this.platformFeedbackError = '';

    const request$ = this.myPlatformReview?.id
      ? this.reviewService.updateReview(this.myPlatformReview.id, {
          rating: this.platformFeedbackRating,
          comment: trimmedComment,
          experienceCategory: this.platformFeedbackCategory
        })
      : this.reviewService.submitReview({
          serviceType: 'PLATFORM',
          experienceCategory: this.platformFeedbackCategory,
          rating: this.platformFeedbackRating,
          comment: trimmedComment
        });

    request$.subscribe({
      next: (saved) => {
        this.isSubmittingPlatformFeedback = false;
        this.myPlatformReview = saved;
        this.showPlatformFeedbackModal = false;
        this.platformFeedbackNotice = {
          type: 'success',
          message: 'Thank you! Your TravelEasy feedback has been saved.'
        };
        this.loadFeaturedTestimonials();
      },
      error: (err) => {
        this.isSubmittingPlatformFeedback = false;
        this.platformFeedbackError = err?.error?.message || 'Unable to save feedback right now. Please try again.';
        if (err?.status === 409) {
          this.loadMyPlatformReview();
        }
      }
    });
  }
}
