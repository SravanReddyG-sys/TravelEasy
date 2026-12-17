import { Component, OnInit, OnDestroy } from '@angular/core';
import { NotificationService } from '../../services/notification.service';
import { FormattedNotification } from '../../models/notification.model';
import { Subscription, timeout, finalize, filter, forkJoin, of } from 'rxjs';
import { catchError, take } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { BusService } from '../../services/bus.service';
import { HotelService } from '../../services/hotel.service';
import { BookingService } from '../../services/booking.service';
import { PLATFORM_EXPERIENCE_CATEGORIES, PlatformExperienceCategory, PublicServiceReviewItem, TravellerReviewRecord } from '../../services/review.service';
import { TravellerService } from '../../services/traveller.service';
import { NewsletterService } from '../../services/newsletter.service';
import { User } from '../../models/user.model';
import { CoTraveller, TravellerPreferences, TravellerProfile } from '../../models/traveller.model';
import {
  ID_PROOF_OPTIONS,
  computeAgeFromDob,
  extractIndian10Digits,
  formatIdProofLabel,
  getIdProofRule,
  maskIdProofNumber,
  validateIdProofByType,
  validateIndianMobile,
  validatePincode
} from '../../shared/utils/traveller-profile.util';
import { Destination, DestinationAttraction } from '../../models/destination.model';
import {
  DESTINATIONS_CATALOG,
  getDashboardFeaturedDestinations,
  getDestinationBySlug
} from '../../shared/data/destinations.catalog';
import { TripSeatLayout } from '../../models/bus.model';

import { TravellerHeaderComponent } from '../../shared/components/traveller-header/traveller-header.component';
import { TravellerSidebarComponent } from '../../shared/components/traveller-sidebar/traveller-sidebar.component';
import { BusSearchPanelComponent } from '../../features/traveller/bus-booking/components/bus-search-panel/bus-search-panel.component';
import { BusFilterPanelComponent } from '../../features/traveller/bus-booking/components/bus-filter-panel/bus-filter-panel.component';
import { BusResultsListComponent } from '../../features/traveller/bus-booking/components/bus-results-list/bus-results-list.component';
import { BusSeatPickerComponent } from '../../features/traveller/bus-booking/components/bus-seat-picker/bus-seat-picker.component';
import { BusReviewsModalComponent } from '../../features/traveller/bus-booking/components/bus-reviews-modal/bus-reviews-modal.component';
import { DestinationDetailsComponent } from '../../features/traveller/destination-details/destination-details.component';
import { HotelSearchPanelComponent } from '../../features/traveller/hotel-booking/components/hotel-search-panel/hotel-search-panel.component';
import { HotelFilterPanelComponent, PropertyTypeOption, AmenityOption } from '../../features/traveller/hotel-booking/components/hotel-filter-panel/hotel-filter-panel.component';
import { HotelResultsListComponent } from '../../features/traveller/hotel-booking/components/hotel-results-list/hotel-results-list.component';
import {
  HotelDetailsResponseDto,
  HotelPublicDto,
  HotelReservationDetailResponse,
  HotelSearchCriteria,
  HotelStaySummary,
  PaymentTransactionDto,
  PhysicalRoomAllocation,
  PrimaryGuestDtoPayload,
  ReservationReviewSummaryMetrics
} from '../../models/hotel.model';
import { HotelResultCardComponent } from '../../features/traveller/hotel-booking/components/hotel-result-card/hotel-result-card.component';
import { HotelDetailsPageComponent } from '../../features/traveller/hotel-booking/components/hotel-details-page/hotel-details-page.component';
import { GuestAllocationPageComponent } from '../../features/traveller/hotel-booking/components/guest-allocation-page/guest-allocation-page.component';
import { ReservationReviewPageComponent } from '../../features/traveller/hotel-booking/components/reservation-review-page/reservation-review-page.component';
import { HotelPaymentCheckoutPageComponent } from '../../features/traveller/hotel-booking/components/hotel-payment-checkout-page/hotel-payment-checkout-page.component';
import {
  buildPhysicalRoomsFromStaySummary,
  formatGenderLabel,
  formatStayDisplayDate,
  loadGuestAllocationState,
  loadStaySummaryFromSession,
  saveStaySummaryToSession
} from '../../shared/utils/guest-allocation.util';
import { loadReservationReviewState } from '../../shared/utils/reservation-review.util';
import {
  clearBusBookingResumeState,
  loadBusBookingResumeState,
  saveBusBookingResumeState
} from '../../shared/utils/bus-booking-resume.util';
import { MyBookingsListComponent } from '../../features/traveller/bookings/components/my-bookings-list/my-bookings-list.component';
import { BookingDetailsModalComponent } from '../../features/traveller/bookings/components/booking-details-modal/booking-details-modal.component';
import { HotelBookingDetailsModalComponent } from '../../features/traveller/bookings/components/hotel-booking-details-modal/hotel-booking-details-modal.component';
import { HotelCancellationModalComponent } from '../../features/traveller/bookings/components/hotel-cancellation-modal/hotel-cancellation-modal.component';
import { HotelBookingCardViewModel } from '../../features/traveller/bookings/models/hotel-booking-view.model';
import { HotelCancellationResultViewModel } from '../../features/traveller/bookings/models/hotel-cancellation.model';
import {
  buildHotelBookingCardViewModel,
  resolveHotelCoverImageUrl
} from '../../features/traveller/bookings/utils/hotel-booking-presenter.util';
import {
  evaluateBusBookingLifecycle,
  extractBusTravelDateIsoFromBooking
} from '../../features/traveller/bookings/utils/booking-lifecycle.util';
import { DEFAULT_HOTEL_PLACEHOLDER, resolveImageUrl } from '../../shared/utils/image-url.util';
import { GatewayImagePipe } from '../../shared/pipes/gateway-image.pipe';
import {
  DEFAULT_BUS_PLACEHOLDER,
  DEFAULT_DESTINATION_PLACEHOLDER,
  SavedCardViewModel,
  SavedCategoryCounts,
  buildSavedCardViewModel,
  computeSavedCategoryCounts,
  extractPrimaryHotelHeroImageUrl,
  filterFavouritesByCategory,
  sortFavouritesMostRecentFirst
} from '../../shared/utils/saved-items.util';

export { Destination, DestinationAttraction };

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TravellerHeaderComponent,
    TravellerSidebarComponent,
    BusSearchPanelComponent,
    BusFilterPanelComponent,
    BusResultsListComponent,
    BusSeatPickerComponent,
    BusReviewsModalComponent,
    DestinationDetailsComponent,
    HotelSearchPanelComponent,
    HotelFilterPanelComponent,
    HotelResultsListComponent,
    HotelResultCardComponent,
    HotelDetailsPageComponent,
    GuestAllocationPageComponent,
    ReservationReviewPageComponent,
    HotelPaymentCheckoutPageComponent,
    MyBookingsListComponent,
    BookingDetailsModalComponent,
    HotelBookingDetailsModalComponent,
    HotelCancellationModalComponent,
    GatewayImagePipe
  ],
  template: `
    <div class="dashboard-wrapper d-flex flex-column min-vh-100">
      
      <!-- ==================== TOP HEADER ==================== -->
      <app-traveller-header
        [currentUser]="currentUser"
        [profilePictureUrl]="resolvedProfileAvatarUrl || null"
        [(searchQuery)]="searchQuery"
        [showSearchSuggestions]="showSearchSuggestions"
        [filteredSuggestions]="filteredSuggestions"
        [notificationList]="preferencesModel.inAppNotificationsEnabled === false ? [] : notificationList"
        [unreadNotificationsCount]="preferencesModel.inAppNotificationsEnabled === false ? 0 : unreadNotificationsCount"
        [showNotifications]="showNotifications"
        [showUserMenu]="showUserMenu"
        (navigateTab)="switchTab($event)"
        (searchInput)="onSearchInput()"
        (searchSubmit)="executeGlobalSearch()"
        (selectSuggestion)="selectSuggestion($event)"
        (clearSearch)="clearSearch()"
        (toggleNotifications)="toggleNotifications()"
        (markNotificationsRead)="markNotificationsRead()"
        (notificationClick)="handleNotificationClick($event)"
        (toggleUserMenu)="toggleUserMenu()"
        (logout)="logout()"
        (goHome)="goHome()"
        (loginClick)="goToLogin()"
        (registerClick)="goToRegister()"
        (toggleMobileSidebar)="toggleMobileSidebar()"
      ></app-traveller-header>

      <!-- ==================== MAIN BODY: SIDEBAR + CONTENT ==================== -->
      <div class="dashboard-body d-flex flex-grow-1">
        
        <!-- ==================== LEFT SIDEBAR ==================== -->
        <app-traveller-sidebar
          [activeTab]="activeTab"
          [isCollapsed]="isSidebarCollapsed"
          [mobileOpen]="isMobileSidebarOpen"
          (switchTab)="switchTab($event)"
          (toggleCollapse)="toggleSidebar()"
          (closeMobile)="isMobileSidebarOpen = false"
        ></app-traveller-sidebar>

        <!-- ==================== MAIN CONTENT AREA ==================== -->
        <main class="main-content flex-grow-1" [ngClass]="busViewMode === 'seat-selection' ? 'p-2 px-md-3 py-md-1' : 'p-3 p-md-4'" style="background-color: #F5F9FE; min-width: 0;">

          <!-- Non-Blocking Dashboard Toast / Status Banner -->
          <div *ngIf="dashboardNotice"
               class="alert border-0 shadow-sm rounded-4 d-flex align-items-center justify-content-between gap-2 mb-3"
               [ngClass]="{
                 'alert-success': dashboardNotice.type === 'success',
                 'alert-info': dashboardNotice.type === 'info',
                 'alert-danger': dashboardNotice.type === 'danger'
               }"
               role="status">
            <div class="d-flex align-items-center gap-2 small fw-semibold">
              <i class="fa-solid" [ngClass]="{
                'fa-circle-check text-success': dashboardNotice.type === 'success',
                'fa-circle-info text-info': dashboardNotice.type === 'info',
                'fa-circle-exclamation text-danger': dashboardNotice.type === 'danger'
              }"></i>
              <span>{{ dashboardNotice.message }}</span>
            </div>
            <button type="button" class="btn-close btn-sm" aria-label="Dismiss notification" (click)="dashboardNotice = null"></button>
          </div>

          <!-- Inline Guest Sign-In Notice Banner (when guest triggers a member-only action like Save) -->
          <div *ngIf="!currentUser && guestPromptNotice" class="alert alert-primary border-0 shadow-sm rounded-4 d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
            <div class="d-flex align-items-center gap-2 small">
              <i class="fa-solid fa-circle-info fs-5 text-primary"></i>
              <span>{{ guestPromptNotice }}</span>
            </div>
            <div class="d-flex align-items-center gap-2">
              <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 fw-semibold" (click)="goToLogin()">Sign In</button>
              <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold" (click)="goToRegister()">Register</button>
              <button type="button" class="btn-close btn-sm ms-1" aria-label="Dismiss" (click)="guestPromptNotice = null"></button>
            </div>
          </div>

          <!-- Reusable Inline Guest Sign-In Card for Protected Tabs -->
          <ng-template #guestSignInPrompt let-title="title" let-description="description" let-icon="icon">
            <div class="card bg-white rounded-4 border shadow-sm p-5 text-center mx-auto my-3" style="max-width: 560px;">
              <div class="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle bg-soft-blue text-primary" style="width: 64px; height: 64px;">
                <i [class]="icon + ' fs-3'"></i>
              </div>
              <h4 class="fw-bold text-navy mb-2">{{ title }}</h4>
              <p class="text-muted small mb-4">{{ description }}</p>
              <div class="d-flex flex-wrap justify-content-center gap-2">
                <button type="button" class="btn btn-primary rounded-pill px-4 fw-semibold" (click)="goToLogin()">
                  <i class="fa-solid fa-right-to-bracket me-2"></i>Sign In to Continue
                </button>
                <button type="button" class="btn btn-outline-primary rounded-pill px-4 fw-semibold" (click)="goToRegister()">
                  Create Account
                </button>
              </div>
            </div>
          </ng-template>

          <!-- #################### TAB 0: DASHBOARD #################### -->
          <div *ngIf="activeTab === 'dashboard'">
            <!-- Greeting Header -->
            <div class="greeting-section d-flex align-items-center gap-3 mb-4">
              <div *ngIf="currentUser" class="overview-avatar-circle d-flex align-items-center justify-content-center overflow-hidden shadow-sm">
                <img *ngIf="resolvedProfileAvatarUrl && !overviewAvatarFailed"
                     [src]="resolvedProfileAvatarUrl | gatewayImg:''"
                     [alt]="(currentUser.fullName || 'Traveller') + ' photo'"
                     class="w-100 h-100 object-fit-cover"
                     (error)="overviewAvatarFailed = true">
                <span *ngIf="!resolvedProfileAvatarUrl || overviewAvatarFailed">{{ getUserInitials() }}</span>
              </div>
              <div>
                <h1 class="greeting-title fw-bold text-navy mb-1">Hi, {{ getFirstName() }}! 👋</h1>
                <p class="greeting-subtitle text-muted mb-0">Where would you like to go next?</p>
              </div>
            </div>

            <!-- Two Hero Booking Cards -->
            <div class="row g-4 mb-4">
              <!-- Book a Bus Card -->
              <div class="col-lg-6">
                <div class="hero-booking-card bus-hero-card position-relative overflow-hidden rounded-4 cursor-pointer" (click)="switchTab('bus')">
                  <div class="hero-card-overlay d-flex flex-column justify-content-between p-4 h-100">
                    <div>
                      <div class="hero-icon-pill bus-icon-pill d-inline-flex align-items-center justify-content-center mb-3">
                        <i class="fa-solid fa-bus fs-5 text-white"></i>
                      </div>
                      <h3 class="hero-card-title text-white fw-bold mb-1">Book a Bus</h3>
                      <p class="hero-card-sub text-white-50 mb-0">Explore routes and book your seats</p>
                    </div>
                    <div class="d-flex justify-content-end">
                      <div class="hero-arrow-btn d-flex align-items-center justify-content-center rounded-circle bg-white shadow">
                        <i class="fa-solid fa-arrow-right text-primary"></i>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Book a Hotel Card -->
              <div class="col-lg-6">
                <div class="hero-booking-card hotel-hero-card position-relative overflow-hidden rounded-4 cursor-pointer" (click)="switchTab('hotel')">
                  <div class="hero-card-overlay d-flex flex-column justify-content-between p-4 h-100">
                    <div>
                      <div class="hero-icon-pill hotel-icon-pill d-inline-flex align-items-center justify-content-center mb-3">
                        <i class="fa-solid fa-hotel fs-5 text-white"></i>
                      </div>
                      <h3 class="hero-card-title text-white fw-bold mb-1">Book a Hotel</h3>
                      <p class="hero-card-sub text-white-50 mb-0">Find a hotel and plan your stay</p>
                    </div>
                    <div class="d-flex justify-content-end">
                      <div class="hero-arrow-btn d-flex align-items-center justify-content-center rounded-circle bg-white shadow">
                        <i class="fa-solid fa-arrow-right text-primary"></i>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Popular Destinations Section -->
            <div class="popular-destinations-section mb-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h4 class="fw-bold text-navy mb-0">Popular Destinations</h4>
                <a class="text-primary text-decoration-none fw-semibold small cursor-pointer" routerLink="/destinations">
                  View All <i class="fa-solid fa-angle-right ms-1"></i>
                </a>
              </div>

              <div class="row row-cols-2 row-cols-md-3 row-cols-lg-6 g-3">
                <div *ngFor="let dest of destinations" class="col">
                  <div class="destination-card h-100 bg-white rounded-4 border overflow-hidden cursor-pointer shadow-sm position-relative" (click)="viewDestinationDetails(dest)">
                    <!-- Image container -->
                    <div class="dest-img-wrapper position-relative">
                      <img [src]="dest.image" [alt]="dest.name" class="dest-thumb w-100 object-fit-cover" (error)="onImageError($event, dest.heroImage)">
                      <!-- Heart Icon -->
                      <button 
                        class="btn-fav-circle position-absolute top-0 end-0 m-2 rounded-circle border-0 d-flex align-items-center justify-content-center shadow-sm"
                        (click)="toggleDestinationFavourite($event, dest)"
                        [title]="isDestinationFavourited(dest.name) ? 'Remove from Saved' : 'Save to Favourites'"
                      >
                        <i [class]="isDestinationFavourited(dest.name) ? 'fa-solid fa-heart text-danger' : 'fa-regular fa-heart text-muted'"></i>
                      </button>
                    </div>
                    <!-- Body -->
                    <div class="p-3">
                      <h6 class="fw-bold text-navy mb-1 text-truncate">{{ dest.name }}</h6>
                      <p class="text-muted smaller mb-0 text-truncate">{{ dest.tags }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Live Traveller KPI Summary Strip (from GET /api/traveller/dashboard) -->
            <div *ngIf="currentUser && dashboardData" class="row g-3 mb-4">
              <div class="col-6 col-xl-3">
                <div class="kpi-summary-card bg-white rounded-4 p-3 border shadow-sm h-100 cursor-pointer" (click)="switchTab('my-bookings')">
                  <div class="d-flex align-items-center justify-content-between mb-2">
                    <span class="kpi-label text-muted small fw-semibold">Total Trips</span>
                    <span class="kpi-icon-pill bg-soft-blue text-primary">
                      <i class="fa-solid fa-suitcase-rolling"></i>
                    </span>
                  </div>
                  <div class="fs-4 fw-bold text-navy">{{ dashboardData.totalBookings || 0 }}</div>
                  <small class="text-success fw-semibold">{{ dashboardData.confirmedBookings || 0 }} confirmed</small>
                </div>
              </div>

              <div class="col-6 col-xl-3">
                <div class="kpi-summary-card bg-white rounded-4 p-3 border shadow-sm h-100 cursor-pointer" (click)="switchTab('favourites')">
                  <div class="d-flex align-items-center justify-content-between mb-2">
                    <span class="kpi-label text-muted small fw-semibold">Saved Trips</span>
                    <span class="kpi-icon-pill bg-soft-pink text-danger">
                      <i class="fa-solid fa-heart"></i>
                    </span>
                  </div>
                  <div class="fs-4 fw-bold text-navy">{{ dashboardData.favouritesCount || 0 }}</div>
                  <small class="text-muted">Destinations, buses &amp; stays</small>
                </div>
              </div>

              <div class="col-6 col-xl-3">
                <div class="kpi-summary-card bg-white rounded-4 p-3 border shadow-sm h-100 cursor-pointer" (click)="switchTab('support')">
                  <div class="d-flex align-items-center justify-content-between mb-2">
                    <span class="kpi-label text-muted small fw-semibold">Support Desk</span>
                    <span class="kpi-icon-pill bg-soft-amber text-warning">
                      <i class="fa-solid fa-headset"></i>
                    </span>
                  </div>
                  <div class="fs-4 fw-bold text-navy">{{ dashboardData.openTicketsCount || 0 }}</div>
                  <small class="text-muted">{{ (dashboardData.openTicketsCount || 0) > 0 ? 'Open tickets' : 'All tickets resolved' }}</small>
                </div>
              </div>

              <div class="col-6 col-xl-3">
                <div class="kpi-summary-card bg-white rounded-4 p-3 border shadow-sm h-100 cursor-pointer" (click)="switchTab('profile')">
                  <div class="d-flex align-items-center justify-content-between mb-2">
                    <span class="kpi-label text-muted small fw-semibold">Profile Readiness</span>
                    <span class="kpi-icon-pill bg-soft-green text-success">
                      <i class="fa-solid fa-user-check"></i>
                    </span>
                  </div>
                  <div class="d-flex align-items-baseline gap-2">
                    <span class="fs-4 fw-bold text-navy">{{ dashboardData.profileCompletionPercentage || 0 }}%</span>
                    <small [class.text-success]="dashboardData.profileComplete" [class.text-warning]="!dashboardData.profileComplete" class="fw-semibold">
                      {{ dashboardData.profileComplete ? 'Ready' : 'Update profile' }}
                    </small>
                  </div>
                  <div class="progress mt-2" style="height: 5px;">
                    <div class="progress-bar bg-primary" role="progressbar"
                         [style.width.%]="dashboardData.profileCompletionPercentage || 0"
                         [attr.aria-valuenow]="dashboardData.profileCompletionPercentage || 0"
                         aria-valuemin="0" aria-valuemax="100"></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Two-Column Bottom Section: Upcoming Bookings & Saved -->
            <div class="row g-4">
              <!-- Upcoming Bookings Panel (Left) -->
              <div class="col-lg-7">
                <div class="content-panel bg-white rounded-4 p-4 border shadow-sm h-100">
                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <div class="d-flex align-items-center gap-2">
                      <div class="icon-squircle bg-soft-blue text-primary d-flex align-items-center justify-content-center">
                        <i class="fa-solid fa-calendar-days fs-5"></i>
                      </div>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">Upcoming Bookings</h5>
                        <small class="text-muted">Your upcoming trips and reservations</small>
                      </div>
                    </div>
                    <a class="text-primary text-decoration-none fw-semibold small cursor-pointer" (click)="switchTab('my-bookings')">
                      View All
                    </a>
                  </div>

                  <!-- Bookings List (Strict real data) -->
                  <ng-container *ngIf="currentUser; else guestBookingsCard">
                    <div *ngIf="displayBookings.length > 0; else emptyBookings">
                      <div *ngFor="let b of displayBookings" class="booking-row-card d-flex align-items-center justify-content-between p-3 rounded-4 mb-2 border cursor-pointer" (click)="openUpcomingBooking(b)">
                        <div class="d-flex align-items-center gap-3">
                          <img [src]="b.thumbnail | gatewayImg:(b.serviceType === 'BUS' ? 'assets/images/travel-easy-bus.png' : 'assets/images/hotel-placeholder.svg')" class="booking-thumb rounded-3 object-fit-cover" alt="Booking Thumbnail" (error)="onUpcomingThumbError($event, b.serviceType)">
                          <div>
                            <div class="d-flex align-items-center gap-2 mb-1">
                              <span class="badge" [class.badge-bus]="b.serviceType === 'BUS'" [class.badge-hotel]="b.serviceType === 'HOTEL'">{{ b.serviceType === 'BUS' ? 'Bus' : 'Hotel' }}</span>
                              <span class="fw-bold text-navy">{{ b.title }}</span>
                            </div>
                            <div class="text-muted smaller mb-1">
                              <i class="fa-regular fa-clock me-1"></i>{{ b.dateString }}
                            </div>
                            <div class="text-secondary smaller">
                              {{ b.metaString }}
                            </div>
                          </div>
                        </div>
                        <div class="d-flex align-items-center gap-3">
                          <span class="badge" [class.badge-confirmed]="b.status === 'CONFIRMED' || b.status === 'CHECKED_IN'" [class.badge-upcoming]="b.status === 'UPCOMING' || b.status === 'PENDING_PAYMENT'">
                            {{ b.status === 'CHECKED_IN' ? 'Checked In' : (b.status === 'CONFIRMED' ? 'Confirmed' : 'Upcoming') }}
                          </span>
                          <div class="chevron-circle d-flex align-items-center justify-content-center text-muted">
                            <i class="fa-solid fa-chevron-right smaller"></i>
                          </div>
                        </div>
                      </div>
                    </div>

                    <ng-template #emptyBookings>
                      <div class="text-center py-4 text-muted">
                        <i class="fa-solid fa-ticket-simple fs-1 opacity-50 mb-2"></i>
                        <p class="mb-2">No upcoming bookings found. Ready for your next journey?</p>
                        <div class="d-flex justify-content-center gap-2">
                          <button class="btn btn-primary btn-sm rounded-pill px-3" (click)="switchTab('bus')">Book a Bus</button>
                          <button class="btn btn-outline-primary btn-sm rounded-pill px-3" (click)="switchTab('hotel')">Book a Hotel</button>
                        </div>
                      </div>
                    </ng-template>
                  </ng-container>

                  <ng-template #guestBookingsCard>
                    <div class="text-center py-4 text-muted">
                      <i class="fa-solid fa-ticket-simple fs-1 opacity-50 mb-2"></i>
                      <p class="mb-3">Sign in to view your upcoming bus tickets and hotel stays.</p>
                      <button type="button" class="btn btn-primary btn-sm rounded-pill px-4 fw-semibold" (click)="goToLogin()">Sign In</button>
                    </div>
                  </ng-template>
                </div>
              </div>

              <!-- Saved Panel (Right) -->
              <div class="col-lg-5">
                <div class="content-panel bg-white rounded-4 p-4 border shadow-sm h-100">
                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <div class="d-flex align-items-center gap-2">
                      <div class="icon-squircle bg-soft-pink text-danger d-flex align-items-center justify-content-center">
                        <i class="fa-solid fa-heart fs-5"></i>
                      </div>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">Saved</h5>
                        <small class="text-muted">Your saved hotels, buses and destinations</small>
                      </div>
                    </div>
                    <a class="text-primary text-decoration-none fw-semibold small cursor-pointer" (click)="switchTab('favourites')">
                      View All
                    </a>
                  </div>

                  <!-- Saved Grid (Strict real data) -->
                  <ng-container *ngIf="currentUser; else guestSavedCard">
                    <div *ngIf="displaySavedItems.length > 0; else emptySaved">
                      <div class="row g-3">
                        <div *ngFor="let s of displaySavedItems" class="col-sm-6">
                          <div class="saved-card h-100 bg-white rounded-4 border overflow-hidden position-relative shadow-sm cursor-pointer" (click)="openSavedItem(s)">
                            <div class="saved-img-wrapper position-relative">
                              <img [src]="s.thumbnail | gatewayImg:(s.itemType === 'BUS' || s.itemType === 'ROUTE' ? 'assets/images/travel-easy-bus.png' : 'assets/images/hotel-placeholder.svg')" class="w-100 object-fit-cover" style="height: 100px;" alt="Saved thumbnail">
                              <button class="btn-fav-circle position-absolute top-0 end-0 m-2 rounded-circle border-0 d-flex align-items-center justify-content-center shadow-sm" (click)="removeSavedItemFromPanel($event, s)">
                                <i class="fa-solid fa-heart text-danger"></i>
                              </button>
                            </div>
                            <div class="p-3">
                              <span class="badge bg-light text-secondary border small mb-1">{{ s.itemType }}</span>
                              <h6 class="fw-bold text-navy mb-1 text-truncate">{{ s.title }}</h6>
                              <p class="text-muted smaller mb-0 text-truncate">{{ s.subtitle }}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <ng-template #emptySaved>
                      <div class="text-center py-4 text-muted">
                        <i class="fa-regular fa-heart fs-1 opacity-50 mb-2"></i>
                        <p class="mb-2">No saved items yet. Tap the heart icon on any bus, hotel, or destination to bookmark it!</p>
                      </div>
                    </ng-template>
                  </ng-container>

                  <ng-template #guestSavedCard>
                    <div class="text-center py-4 text-muted">
                      <i class="fa-regular fa-heart fs-1 opacity-50 mb-2"></i>
                      <p class="mb-3">Sign in to bookmark favourite destinations, bus routes, and hotels.</p>
                      <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-4 fw-semibold" (click)="goToLogin()">Sign In</button>
                    </div>
                  </ng-template>
                </div>
              </div>
            </div>

            <!-- ==================== FEEDBACK & MY REVIEWS SECTION ==================== -->
            <div *ngIf="currentUser?.role === 'ROLE_CUSTOMER'" class="row g-4 mt-1 align-items-stretch" id="traveller-reviews-section">
              <!-- Prominent Platform-Wide Feedback Card -->
              <div class="col-lg-5">
                <div class="content-panel reviews-overview-panel bg-white rounded-4 p-4 border shadow-sm h-100 d-flex flex-column">
                  <div class="d-flex justify-content-between align-items-start gap-2 mb-3 flex-shrink-0">
                    <div class="d-flex align-items-center gap-2">
                      <div class="icon-squircle bg-soft-blue text-primary d-flex align-items-center justify-content-center">
                        <i class="fa-solid fa-comment-dots fs-5"></i>
                      </div>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">TravelEasy Feedback</h5>
                        <small class="text-muted">Rate your overall experience with our platform</small>
                      </div>
                    </div>
                    <span *ngIf="platformFeedbackReview?.verifiedTrip" class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2 py-1 smaller fw-semibold">
                      <i class="fa-solid fa-circle-check me-1"></i>Verified Traveller
                    </span>
                  </div>

                  <ng-container *ngIf="platformFeedbackReview as pf; else noPlatformFeedbackTpl">
                    <div class="p-3 rounded-4 bg-light border mb-3 flex-shrink-0">
                      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                        <div class="text-warning small" [attr.aria-label]="pf.rating + ' out of 5 stars'">
                          <i *ngFor="let s of [1,2,3,4,5]" [class]="s <= pf.rating ? 'fa-solid fa-star me-1' : 'fa-regular fa-star text-muted me-1'"></i>
                          <span class="fw-bold text-navy ms-1">{{ pf.rating }}/5</span>
                        </div>
                        <span class="badge bg-white text-secondary border smaller">{{ getExperienceCategoryLabel(pf.experienceCategory) }}</span>
                      </div>
                      <p class="small text-dark mb-2">"{{ pf.comment }}"</p>
                      <div class="smaller text-muted">
                        Submitted {{ pf.createdAt | date:'mediumDate' }}
                        <span *ngIf="pf.updatedAt"> • Edited {{ pf.updatedAt | date:'mediumDate' }}</span>
                      </div>
                    </div>
                  </ng-container>

                  <ng-template #noPlatformFeedbackTpl>
                    <div class="p-3 rounded-4 bg-light border border-dashed mb-3 flex-shrink-0">
                      <p class="small text-secondary mb-0">
                        Help us make TravelEasy better. Share how booking buses, hotels, payments, and support worked for you—you can update your feedback anytime.
                      </p>
                    </div>
                  </ng-template>

                  <!-- Pending Completed Trips Quick Prompts (Bounded & Independently Scrollable) -->
                  <div *ngIf="pendingReviewBookings.length > 0" class="pending-reviews-wrap mb-3 d-flex flex-column">
                    <div class="d-flex align-items-center justify-content-between mb-2 flex-shrink-0">
                      <span class="smaller text-uppercase fw-bold text-muted">Awaiting Your Trip Review</span>
                      <span class="badge rounded-pill bg-light text-navy border smaller">{{ pendingReviewBookings.length }}</span>
                    </div>
                    <div class="pending-reviews-scroll reviews-scroll-area d-flex flex-column gap-2">
                      <div *ngFor="let pb of pendingReviewBookings" class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 bg-light border flex-shrink-0">
                        <div class="overflow-hidden">
                          <div class="fw-semibold text-navy small text-truncate">{{ pb.displayTitle }}</div>
                          <div class="smaller text-muted text-truncate">{{ pb.serviceType === 'BUS' ? 'Completed Bus Journey' : 'Completed Hotel Stay' }} • {{ pb.bookingRef }}</div>
                        </div>
                        <button type="button" class="btn btn-outline-primary btn-xs rounded-pill px-3 py-1 fw-semibold flex-shrink-0" (click)="openReviewModal(pb.raw)">
                          Rate &amp; Review
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class="mt-auto pt-2 flex-shrink-0">
                    <button type="button" class="btn btn-primary rounded-pill fw-semibold w-100" (click)="openPlatformReviewModal()">
                      <i class="fa-solid me-2" [ngClass]="platformFeedbackReview ? 'fa-pen-to-square' : 'fa-star'"></i>
                      {{ platformFeedbackReview ? 'Edit TravelEasy Feedback' : 'Rate TravelEasy Platform' }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- My Reviews History Panel (Bounded & Independently Scrollable) -->
              <div class="col-lg-7">
                <div class="content-panel reviews-overview-panel bg-white rounded-4 p-4 border shadow-sm h-100 d-flex flex-column">
                  <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3 flex-shrink-0">
                    <div class="d-flex align-items-center gap-2">
                      <div class="icon-squircle bg-soft-amber text-warning d-flex align-items-center justify-content-center">
                        <i class="fa-solid fa-star fs-5"></i>
                      </div>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">
                          My Reviews
                          <span class="badge rounded-pill bg-light text-navy border ms-1 small">{{ myReviewsList.length }}</span>
                        </h5>
                        <small class="text-muted">Feedback submitted for your journeys, hotel stays &amp; TravelEasy</small>
                      </div>
                    </div>
                    <a class="text-primary text-decoration-none fw-semibold small cursor-pointer" (click)="switchTab('my-bookings')">
                      My Bookings <i class="fa-solid fa-angle-right ms-1"></i>
                    </a>
                  </div>

                  <div *ngIf="isLoadingMyReviews" class="text-center py-4 text-muted small">
                    <span class="spinner-border spinner-border-sm me-2 text-primary"></span>Loading your reviews...
                  </div>

                  <div *ngIf="!isLoadingMyReviews && myReviewsList.length > 0" class="my-reviews-scroll reviews-scroll-area d-flex flex-column gap-2">
                    <div *ngFor="let rev of myReviewsList" class="p-3 rounded-4 border bg-light bg-opacity-50 flex-shrink-0">
                      <div class="d-flex justify-content-between align-items-start gap-2 flex-wrap mb-1">
                        <div>
                          <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                            <span class="badge rounded-pill smaller"
                                  [ngClass]="{
                                    'bg-primary-subtle text-primary': rev.serviceType === 'BUS',
                                    'bg-info-subtle text-info-emphasis': rev.serviceType === 'HOTEL',
                                    'bg-dark-subtle text-dark': rev.serviceType === 'PLATFORM'
                                  }">
                              <i class="fa-solid me-1"
                                 [ngClass]="{
                                   'fa-bus': rev.serviceType === 'BUS',
                                   'fa-hotel': rev.serviceType === 'HOTEL',
                                   'fa-compass': rev.serviceType === 'PLATFORM'
                                 }"></i>
                              {{ rev.serviceType === 'PLATFORM' ? 'TravelEasy App' : (rev.serviceType === 'BUS' ? 'Bus Journey' : 'Hotel Stay') }}
                            </span>
                            <span *ngIf="rev.serviceType === 'PLATFORM' && rev.experienceCategory" class="badge bg-white text-secondary border smaller">
                              {{ getExperienceCategoryLabel(rev.experienceCategory) }}
                            </span>
                            <span *ngIf="rev.verifiedTrip" class="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 smaller">
                              <i class="fa-solid fa-circle-check me-1"></i>{{ rev.serviceType === 'PLATFORM' ? 'Verified Traveller' : 'Verified Booking' }}
                            </span>
                          </div>
                          <div class="fw-bold text-navy small">
                            {{ rev.serviceTitle || (rev.serviceType === 'PLATFORM' ? 'TravelEasy Platform' : (rev.serviceType + ' #' + rev.serviceId)) }}
                          </div>
                          <div *ngIf="rev.bookingRef" class="smaller text-muted">Ref: {{ rev.bookingRef }}</div>
                        </div>

                        <div class="d-flex align-items-center gap-2">
                          <div class="text-warning small text-nowrap">
                            <i *ngFor="let s of [1,2,3,4,5]" [class]="s <= rev.rating ? 'fa-solid fa-star' : 'fa-regular fa-star text-muted'"></i>
                          </div>
                          <button type="button" class="btn btn-outline-primary btn-xs rounded-pill px-3 py-1 fw-semibold" (click)="openEditReviewModal(rev)">
                            <i class="fa-regular fa-pen-to-square me-1"></i>Edit
                          </button>
                        </div>
                      </div>

                      <p class="small text-secondary mb-1 mt-1">"{{ rev.comment }}"</p>
                      <div class="smaller text-muted">
                        Posted {{ rev.createdAt | date:'mediumDate' }}
                        <span *ngIf="rev.updatedAt"> • Edited {{ rev.updatedAt | date:'mediumDate' }}</span>
                      </div>
                    </div>
                  </div>

                  <div *ngIf="!isLoadingMyReviews && myReviewsList.length === 0" class="text-center py-4 text-muted">
                    <i class="fa-regular fa-star fs-1 opacity-50 mb-2 d-block"></i>
                    <p class="small mb-3">You haven't submitted any reviews yet. Review completed bus journeys or hotel stays from My Bookings, or share feedback on TravelEasy!</p>
                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-4 fw-semibold" (click)="openPlatformReviewModal()">
                      Share TravelEasy Feedback
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- #################### TAB: DESTINATION DETAILS #################### -->
          <div *ngIf="activeTab === 'destination-details' && selectedDestination">
            <app-destination-details
              [destination]="selectedDestination"
              [isFavourited]="isDestinationFavourited(selectedDestination.name)"
              (back)="switchTab('dashboard')"
              (toggleFavourite)="toggleDestinationFavourite($event, selectedDestination)"
              (findBuses)="findBusesToDestination($event)"
              (findHotels)="findHotelsInDestination($event)"
            ></app-destination-details>
          </div>

          <!-- #################### TAB 1: BUS BOOKING #################### -->
          <div *ngIf="activeTab === 'bus'">
            
            <!-- Standard Search & Results View -->
            <div *ngIf="busViewMode === 'results'">
              <!-- Bus Search Scenic Banner -->
              <app-bus-search-panel
                [origin]="busOrigin"
                [destination]="busDestination"
                [journeyDate]="busDate"
                [isSearching]="isSearchingBuses"
                [searchError]="busSearchError"
                (originChange)="busOrigin = $event"
                (destinationChange)="busDestination = $event"
                (journeyDateChange)="busDate = $event"
                (swapCities)="swapBusCities()"
                (search)="onSearchBuses()"
              ></app-bus-search-panel>

              <!-- Loading Spinner State -->
              <div *ngIf="isSearchingBuses" class="text-center py-5">
                <div class="spinner-border text-primary mb-3" role="status"></div>
                <h6 class="fw-bold text-navy">Searching buses from {{ busOrigin }} to {{ busDestination }}...</h6>
              </div>

              <!-- Initial Bus Discovery State (Before user performs first search) -->
              <div *ngIf="!isSearchingBuses && !busesSearched" class="hotel-discovery-panel bg-white rounded-4 border p-4 shadow-sm my-3 text-center">
                <div class="mb-3">
                  <i class="fa-solid fa-bus fs-1 text-primary"></i>
                </div>
                <h5 class="fw-bold text-navy mb-1">Explore Intercity Bus Routes Across India</h5>
                <p class="text-muted small mb-3" style="max-width: 540px; margin: 0 auto;">
                  Enter your origin, destination, and journey date above, or pick one of these popular routes to view live schedules and seat layouts.
                </p>
                <div class="d-flex flex-wrap justify-content-center gap-2">
                  <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Bengaluru', 'Hyderabad')">
                    <i class="fa-solid fa-route me-1"></i> Bengaluru → Hyderabad
                  </button>
                  <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Vijayawada', 'Hyderabad')">
                    <i class="fa-solid fa-route me-1"></i> Vijayawada → Hyderabad
                  </button>
                  <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Hyderabad', 'Bengaluru')">
                    <i class="fa-solid fa-route me-1"></i> Hyderabad → Bengaluru
                  </button>
                  <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Bengaluru', 'Chennai')">
                    <i class="fa-solid fa-route me-1"></i> Bengaluru → Chennai
                  </button>
                </div>
              </div>

              <!-- Search Results State -->
              <div *ngIf="!isSearchingBuses && busesSearched">
                
                <!-- Route Empty State: No schedules found -->
                <div *ngIf="busResults.length === 0" class="empty-state-card bg-white rounded-4 border p-5 text-center shadow-sm">
                  <div class="empty-icon-wrap mx-auto mb-3">
                    <i class="fa-solid fa-bus text-primary fs-2"></i>
                  </div>
                  <h5 class="fw-bold text-navy mb-2">No buses found for this route and journey date</h5>
                  <p class="text-secondary small mb-4" style="max-width: 520px; margin: 0 auto;">
                    No scheduled buses were found from <strong>{{ busOrigin }}</strong> to <strong>{{ busDestination }}</strong> on {{ formattedBusDate }}. Try selecting an active route with scheduled departures:
                  </p>
                  <div class="d-flex flex-wrap justify-content-center gap-2">
                    <button class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Bengaluru', 'Hyderabad')">
                      <i class="fa-solid fa-route me-1"></i> Bengaluru → Hyderabad
                    </button>
                    <button class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Vijayawada', 'Hyderabad')">
                      <i class="fa-solid fa-route me-1"></i> Vijayawada → Hyderabad
                    </button>
                    <button class="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickRoute('Hyderabad', 'Bengaluru')">
                      <i class="fa-solid fa-route me-1"></i> Hyderabad → Bengaluru
                    </button>
                  </div>
                </div>

                <!-- When Buses Found: Two-Column Layout -->
                <div *ngIf="busResults.length > 0" class="row g-4 align-items-start">
                  
                  <!-- ================= LEFT COLUMN: FILTERS PANEL ================= -->
                  <div class="col-xl-3 col-lg-4">
                    <app-bus-filter-panel
                      [filterBusTypeAC]="filterBusTypeAC"
                      [filterBusTypeNonAC]="filterBusTypeNonAC"
                      [filterSeatTypeSeater]="filterSeatTypeSeater"
                      [filterSeatTypeSleeper]="filterSeatTypeSleeper"
                      [filterSeatTypeSeaterCumSleeper]="filterSeatTypeSeaterCumSleeper"
                      [filterSingleSeatOnly]="filterSingleSeatOnly"
                      [selectedSeatLayouts]="selectedSeatLayouts"
                      [layoutCounts]="layoutCounts"
                      [filterMinRating]="filterMinRating"
                      [countRating45]="countRating45"
                      [countRating40]="countRating40"
                      [countRating35]="countRating35"
                      [depBands]="depBands"
                      [arrBands]="arrBands"
                      [countBusTypeAC]="countBusTypeAC"
                      [countBusTypeNonAC]="countBusTypeNonAC"
                      [countSeatTypeSeater]="countSeatTypeSeater"
                      [countSeatTypeSleeper]="countSeatTypeSleeper"
                      [countSeatTypeSeaterCumSleeper]="countSeatTypeSeaterCumSleeper"
                      [countDepBefore6am]="countDepBefore6am"
                      [countDep6to12]="countDep6to12"
                      [countDep12to18]="countDep12to18"
                      [countDepAfter6pm]="countDepAfter6pm"
                      [countArrBefore6am]="countArrBefore6am"
                      [countArr6to12]="countArr6to12"
                      [countArr12to18]="countArr12to18"
                      [countArrAfter6pm]="countArrAfter6pm"
                      [availablePickupPoints]="availablePickupPoints"
                      [displayedPickupPoints]="displayedPickupPoints"
                      [selectedPickupPoints]="selectedPickupPoints"
                      [showAllPickupPoints]="showAllPickupPoints"
                      [pickupSearchQuery]="pickupSearchQuery"
                      [availableDroppingPoints]="availableDroppingPoints"
                      [displayedDroppingPoints]="displayedDroppingPoints"
                      [selectedDroppingPoints]="selectedDroppingPoints"
                      [showAllDroppingPoints]="showAllDroppingPoints"
                      [droppingSearchQuery]="droppingSearchQuery"
                      [amenityDefinitions]="amenityDefinitions"
                      [selectedAmenities]="selectedAmenities"
                      [filterMinPrice]="filterMinPrice"
                      [filterMaxPrice]="filterMaxPrice"
                      [defaultMinPrice]="defaultMinPrice"
                      [defaultMaxPrice]="defaultMaxPrice"
                      [hasActiveFilters]="hasActiveBusFilters"
                      [filterSectionsOpen]="filterSectionsOpen"
                      [amenityCounts]="amenityCounts"
                      (filterChange)="onFilterStateChanged($event)"
                      (priceChange)="onFilterPriceChanged($event)"
                      (clearAll)="clearAllBusFilters()"
                      (togglePickupPoint)="togglePickupPoint($event)"
                      (toggleDroppingPoint)="toggleDroppingPoint($event)"
                      (toggleAmenity)="toggleAmenity($event)"
                      (toggleSeatLayout)="toggleSeatLayout($event)"
                      (ratingChange)="onRatingFilterChanged($event)"
                      (toggleSection)="toggleFilterSection($event)"
                    ></app-bus-filter-panel>
                  </div>

                  <!-- ================= RIGHT COLUMN: BUS RESULTS ================= -->
                  <div class="col-xl-9 col-lg-8">
                    <app-bus-results-list
                      [buses]="pagedBusList"
                      [totalFilteredBuses]="totalFilteredBuses"
                      [origin]="busOrigin"
                      [destination]="busDestination"
                      [formattedDate]="formattedBusDate"
                      [sortBy]="busSortBy"
                      [currentPage]="busCurrentPage"
                      [pageSize]="busPageSize"
                      [selectedSchedule]="selectedSchedule"
                      [selectedSeatNumbers]="selectedSeatNumbers"
                      [selectedBoardingPoint]="selectedBoardingPoint"
                      [selectedDroppingPoint]="selectedDroppingPoint"
                      [savedBusIds]="savedBusIds"
                      [seatList]="seatList"
                      [isLoadingSeats]="isLoadingSeats"
                      [travellerPreferences]="preferencesModel"
                      (sortChange)="busSortBy = $event; applyFilters()"
                      (pageChange)="setBusPage($event)"
                      (clearFilters)="clearAllBusFilters()"
                      (toggleSeats)="openBusSeatMap($event)"
                      (saveToFavourites)="saveBusToFavourites($event)"
                      (viewReviews)="openBusReviewsModal($event)"
                      (seatToggled)="toggleSeatByNumber($event)"
                      (boardingPointChanged)="selectedBoardingPoint = $event"
                      (droppingPointChanged)="selectedDroppingPoint = $event"
                      (proceedToCheckout)="proceedToBusCheckout($event)"
                    ></app-bus-results-list>
                  </div>

                </div>
              </div>
            </div>

            <!-- ================= DEDICATED SEAT SELECTION PAGE (APPROVED MOCKUP) ================= -->
            <div *ngIf="busViewMode === 'seat-selection'" class="container-fluid px-2 px-md-3">
              <app-bus-seat-picker
                [schedule]="selectedSchedule"
                [layout]="currentTripLayout"
                [isLoading]="isLoadingSeats"
                [origin]="busOrigin"
                [destination]="busDestination"
                [travelDate]="busDate"
                [selectedSeats]="selectedSeatNumbers"
                [selectedBoardingPoint]="selectedBoardingPoint"
                [selectedDroppingPoint]="selectedDroppingPoint"
                [currentUser]="currentUser"
                [travellerProfile]="profileData"
                [travellerPreferences]="preferencesModel"
                [coTravellers]="coTravellersList"
                [autoFillCheckout]="preferencesModel.autoFillCheckout !== false"
                [resumeStage]="resumeBusStage"
                [resumeFromOrder]="resumeBusFromOrder"
                [resumeToOrder]="resumeBusToOrder"
                (backToResults)="returnToBusResults()"
                (seatToggled)="toggleSeatByNumber($event)"
                (seatRemoved)="removeSeatByNumber($event)"
                (seatsReset)="resetSelectedSeats()"
                (boardingPointChanged)="selectedBoardingPoint = $event"
                (droppingPointChanged)="selectedDroppingPoint = $event"
                (proceedToPayment)="onSeatPickerProceedToPayment($event)"
                (bookingConfirmed)="onSeatPickerBookingConfirmed($event)"
                (viewMyBookings)="switchTab('my-bookings')"
                (guestAuthRequested)="onBusGuestAuthRequested($event)"
                (resumeHandled)="clearBusResumeInputs()"
              ></app-bus-seat-picker>
            </div>

          </div>

          <!-- #################### TAB 2: HOTEL BOOKING #################### -->
          <div *ngIf="activeTab === 'hotel'">

            <!-- STAGE 3: Multi-Room Guest Allocation -->
            <app-guest-allocation-page
              *ngIf="hotelBookingStage === 'guests'"
              [staySummary]="guestAllocationSummary"
              [requestedHotelId]="selectedHotelId"
              [travellerProfile]="profileData"
              [coTravellers]="coTravellersList"
              [autoFillCheckout]="preferencesModel.autoFillCheckout !== false"
              (backToRoomSelection)="onBackFromGuestAllocation()"
              (continueToReservationReview)="onProceedToReservationReview($event)"
            ></app-guest-allocation-page>

            <!-- STAGE 4: Primary Guest & Reservation Review (WP-HB-UI-04) -->
            <app-reservation-review-page
              *ngIf="hotelBookingStage === 'review-entry'"
              [staySummary]="guestAllocationSummary"
              [allocatedRooms]="validatedGuestRooms"
              [requestedHotelId]="selectedHotelId"
              [cachedProfileData]="profileData"
              (backToGuestDetails)="onBackFromReviewEntry()"
              (proceedToPayment)="onProceedToHotelPayment($event)"
            ></app-reservation-review-page>

            <!-- STAGE 5: Hotel Reservation Payment Checkout (WP-HB-UI-05) -->
            <ng-container *ngIf="hotelBookingStage === 'payment-entry'">
              <div *ngIf="!currentUser" class="card bg-white rounded-4 border shadow-sm p-5 text-center mx-auto my-3" style="max-width: 580px;">
                <div class="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle bg-soft-blue text-primary" style="width: 64px; height: 64px;">
                  <i class="fa-solid fa-lock fs-3"></i>
                </div>
                <h4 class="fw-bold text-navy mb-2">Sign in to Complete Your Hotel Booking</h4>
                <p class="text-muted small mb-4">
                  Your selected rooms and guest details are saved. Sign in to confirm your reservation and proceed to secure payment.
                </p>
                <div class="d-flex flex-wrap justify-content-center gap-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4 fw-semibold" (click)="onBackFromPaymentEntry()">
                    Back to Review
                  </button>
                  <button type="button" class="btn btn-primary rounded-pill px-4 fw-semibold" (click)="goToLogin()">
                    <i class="fa-solid fa-right-to-bracket me-2"></i>Sign In to Pay
                  </button>
                  <button type="button" class="btn btn-outline-primary rounded-pill px-4 fw-semibold" (click)="goToRegister()">
                    Create Account
                  </button>
                </div>
              </div>
              <app-hotel-payment-checkout-page
                *ngIf="currentUser"
                [staySummary]="guestAllocationSummary"
                [allocatedRooms]="validatedGuestRooms"
                [primaryGuest]="validatedPrimaryGuest"
                [currentUser]="currentUser"
                [requestedHotelId]="selectedHotelId"
                [initiationToken]="hotelPaymentInitiationToken"
                (backToReview)="onBackFromPaymentEntry()"
                (backToSearch)="onHotelPaymentBackToSearch()"
                (backToHotelDetails)="onHotelPaymentBackToDetails($event)"
                (viewMyBookings)="onHotelPaymentViewMyBookings()"
                (reservationConfirmed)="onHotelReservationConfirmed()"
              ></app-hotel-payment-checkout-page>
            </ng-container>

            <!-- STAGE 2: Hotel Details & Date-Aware Room Discovery -->
            <app-hotel-details-page
              *ngIf="hotelBookingStage === 'details' && selectedHotelId"
              [hotelId]="selectedHotelId"
              [city]="hotelCity"
              [checkIn]="checkInDate"
              [checkOut]="checkOutDate"
              [rooms]="hotelRoomsCount"
              [adults]="hotelAdultsCount"
              [children]="hotelChildrenCount"
              [savedHotelIds]="savedHotelIds"
              (backToResults)="clearSelectedHotel()"
              (toggleFavourite)="toggleHotelFavourite($event)"
              (searchModified)="onHotelDetailsSearchModified($event)"
              (proceedToGuestAllocation)="onProceedToGuestAllocation($event)"
            ></app-hotel-details-page>

            <!-- STAGE 1: Hotel Search & Search Results -->
            <div *ngIf="hotelBookingStage === 'search'">
              <!-- Hotel Search Banner & 5-Control Floating Search Bar -->
              <app-hotel-search-panel
                [city]="hotelCity"
                [checkIn]="checkInDate"
                [checkOut]="checkOutDate"
                [rooms]="hotelRoomsCount"
                [adults]="hotelAdultsCount"
                [children]="hotelChildrenCount"
                [isSearching]="isSearchingHotels"
                (cityChange)="hotelCity = $event"
                (checkInChange)="checkInDate = $event"
                (checkOutChange)="checkOutDate = $event"
                (roomsChange)="hotelRoomsCount = $event"
                (adultsChange)="hotelAdultsCount = $event"
                (childrenChange)="hotelChildrenCount = $event"
                (search)="onSearchHotels($event)"
              ></app-hotel-search-panel>

              <!-- Loading Spinner State -->
              <div *ngIf="isSearchingHotels" class="text-center py-5">
                <div class="spinner-border mb-3" role="status" style="color: #0891B2;"></div>
                <h6 class="fw-bold text-navy">Searching hotels in {{ hotelCity }}...</h6>
                <p class="text-muted small">Checking live inventory and best available rates</p>
              </div>

              <!-- Error State with Retry -->
              <div *ngIf="!isSearchingHotels && hotelSearchError" class="alert alert-danger rounded-4 border-0 shadow-sm p-4 text-center my-4">
                <i class="fa-solid fa-triangle-exclamation fs-3 text-danger mb-2"></i>
                <h6 class="fw-bold text-navy mb-1">{{ hotelSearchError }}</h6>
                <p class="text-secondary small mb-3">Unable to retrieve hotels right now. Please verify your connection or try again.</p>
                <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-4 fw-bold" (click)="onSearchHotels()">
                  <i class="fa-solid fa-rotate-right me-1"></i> Retry Search
                </button>
              </div>

              <!-- Initial Discovery State (Before user performs first search) -->
              <div *ngIf="!isSearchingHotels && !hotelsSearched && !hotelSearchError" class="hotel-discovery-panel bg-white rounded-4 border p-4 shadow-sm my-3 text-center">
                <div class="mb-3">
                  <i class="fa-solid fa-hotel fs-1" style="color: #0891B2;"></i>
                </div>
                <h5 class="fw-bold text-navy mb-1">Discover Handpicked Stays Across Popular Destinations</h5>
                <p class="text-muted small mb-3" style="max-width: 540px; margin: 0 auto;">
                  Select your travel dates and number of guests above, or pick one of these popular cities to find top-rated hotels, resorts, and apartments.
                </p>
                <div class="d-flex flex-wrap justify-content-center gap-2">
                  <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickHotelCity('Hyderabad')">
                    <i class="fa-solid fa-location-dot me-1 text-primary"></i> Hyderabad
                  </button>
                  <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickHotelCity('Vijayawada')">
                    <i class="fa-solid fa-location-dot me-1 text-primary"></i> Vijayawada
                  </button>
                  <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickHotelCity('Bengaluru')">
                    <i class="fa-solid fa-location-dot me-1 text-primary"></i> Bengaluru
                  </button>
                  <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickHotelCity('Goa')">
                    <i class="fa-solid fa-location-dot me-1 text-primary"></i> Goa
                  </button>
                </div>
              </div>

              <!-- Search Results State -->
              <div *ngIf="!isSearchingHotels && hotelsSearched && !hotelSearchError">

                <!-- Destination Empty State (Backend returned 0 hotels for destination) -->
                <div *ngIf="rawHotelResults.length === 0" class="empty-state-card bg-white rounded-4 border p-5 text-center shadow-sm">
                  <div class="empty-icon-wrap mx-auto mb-3">
                    <i class="fa-solid fa-hotel fs-2" style="color: #0891B2;"></i>
                  </div>
                  <h5 class="fw-bold text-navy mb-2">No hotels found in "{{ hotelCity }}"</h5>
                  <p class="text-secondary small mb-4" style="max-width: 520px; margin: 0 auto;">
                    No active hotel properties matched your destination and dates. Try searching for cities with registered hotel inventory:
                  </p>
                  <div class="d-flex flex-wrap justify-content-center gap-2">
                    <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickHotelCity('Hyderabad')">
                      <i class="fa-solid fa-location-dot me-1"></i> Search Hyderabad
                    </button>
                    <button type="button" class="btn btn-outline-teal btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="searchQuickHotelCity('Vijayawada')">
                      <i class="fa-solid fa-location-dot me-1"></i> Search Vijayawada
                    </button>
                  </div>
                </div>

                <!-- When Hotels Found: Two-Column Layout matching approved mockup -->
                <div *ngIf="rawHotelResults.length > 0" class="row g-4 align-items-start">
                  
                  <!-- LEFT COLUMN: FILTERS SIDEBAR -->
                  <div class="col-xl-3 col-lg-4">
                    <app-hotel-filter-panel
                      [minPriceLimit]="hotelMinPriceLimit"
                      [maxPriceLimit]="hotelMaxPriceLimit"
                      [minPriceSelected]="hotelMinPriceSelected"
                      [maxPriceSelected]="hotelMaxPriceSelected"
                      [availablePropertyTypes]="hotelAvailablePropertyTypes"
                      [selectedPropertyTypes]="hotelSelectedPropertyTypes"
                      [availableAmenities]="hotelAvailableAmenities"
                      [selectedAmenities]="hotelSelectedAmenities"
                      [minRating]="hotelFilterMinRating"
                      [countRating45]="hotelCountRating45"
                      [countRating40]="hotelCountRating40"
                      [countRating35]="hotelCountRating35"
                      (priceChange)="onHotelPriceChange($event)"
                      (propertyTypeChange)="onHotelPropertyTypeChange($event)"
                      (amenityChange)="onHotelAmenityChange($event)"
                      (ratingChange)="onHotelRatingChange($event)"
                      (clearAll)="onHotelClearAllFilters()"
                    ></app-hotel-filter-panel>
                  </div>

                  <!-- RIGHT COLUMN: RESULTS OVERVIEW & HOTEL CARDS -->
                  <div class="col-xl-9 col-lg-8">
                    <app-hotel-results-list
                      [city]="hotelCity"
                      [hotels]="filteredHotelResults"
                      [totalCount]="rawHotelResults.length"
                      [savedHotelIds]="savedHotelIds"
                      [nights]="hotelStayNights"
                      [roomsCount]="hotelRoomsCount"
                      [adultsCount]="hotelAdultsCount"
                      [childrenCount]="hotelChildrenCount"
                      [checkInDate]="checkInDate"
                      [checkOutDate]="checkOutDate"
                      [sortBy]="hotelSortBy"
                      [pageSize]="hotelPageSize"
                      [currentPage]="hotelCurrentPage"
                      [travellerPreferences]="preferencesModel"
                      (sortByChange)="onHotelSortChange($event)"
                      (pageChange)="hotelCurrentPage = $event"
                      (clearFilters)="onHotelClearAllFilters()"
                      (viewRooms)="onViewHotelRooms($event)"
                      (toggleFavourite)="toggleHotelFavourite($event)"
                    ></app-hotel-results-list>
                  </div>

                </div>
              </div>
            </div>

          </div>

          <!-- #################### TAB 3: MY BOOKINGS #################### -->
          <div *ngIf="activeTab === 'my-bookings'">
            <ng-container *ngIf="currentUser; else guestBookingsTab">
              <app-my-bookings-list
                [categoryTab]="bookingCategoryTab"
                [allBookingsCount]="allBookingsCount"
                [busBookingsCount]="busBookingsCount"
                [hotelBookingsCount]="hotelBookingsCount"
                [searchQuery]="bookingSearchQuery"
                [fromDate]="bookingFromDate"
                [toDate]="bookingToDate"
                [statusFilter]="bookingStatusFilter"
                [hasActiveFilters]="hasActiveBookingFilters()"
                [isLoading]="isLoadingBookings"
                [errorMessage]="bookingsError"
                [totalBookingsCount]="allBookingsCount"
                [totalFilteredCount]="filteredBookings.length"
                [bookings]="pagedBookings"
                [currentPage]="bookingCurrentPage"
                [totalPages]="totalBookingPages"
                [paginationStartItem]="paginationStartItem"
                [paginationEndItem]="paginationEndItem"
                [pageNumbers]="paginationPagesList"
                [reviewedBookingRefs]="reviewedBookingRefs"
                (categoryTabChange)="setBookingCategoryTab($event)"
                (searchQueryChange)="bookingSearchQuery = $event; bookingCurrentPage = 1"
                (fromDateChange)="bookingFromDate = $event; onFromDateChange()"
                (toDateChange)="bookingToDate = $event; onToDateChange()"
                (statusFilterChange)="bookingStatusFilter = $event; bookingCurrentPage = 1"
                (clearFilters)="clearBookingFilters()"
                (pageChange)="setBookingPage($event)"
                (openDetails)="openBookingDetails($event)"
                (cancelBooking)="promptCancelBooking($event)"
                (rateReview)="openReviewModal($event)"
                (switchTab)="switchTab($event)"
                (retryLoad)="loadMyBookings()"
                (refresh)="loadMyBookings()"
                (newBooking)="switchTab($event)"
              ></app-my-bookings-list>
            </ng-container>
            <ng-template #guestBookingsTab>
              <ng-container *ngTemplateOutlet="guestSignInPrompt; context: {
                title: 'Sign in to View Your Bookings',
                description: 'Access your confirmed bus tickets, hotel reservations, cancellations, and trip details.',
                icon: 'fa-solid fa-calendar-days'
              }"></ng-container>
            </ng-template>
          </div>

          <!-- #################### TAB 4: SAVED (FAVOURITES) #################### -->
          <div *ngIf="activeTab === 'favourites'" class="saved-page-section">
            <ng-container *ngIf="currentUser; else guestFavouritesTab">
              <!-- Page Header -->
              <div class="saved-page-header mb-4">
                <h3 class="fw-bold text-navy mb-1">Saved</h3>
                <p class="text-muted mb-0">Your favourite destinations, buses and hotels, all in one place.</p>
              </div>

              <!-- Horizontal Category Filter Tabs with Dynamic Counts -->
              <div class="saved-filter-bar d-flex align-items-center gap-2 mb-4 pb-1 overflow-x-auto"
                   role="tablist"
                   aria-label="Filter saved items by category">
                <button type="button"
                        class="saved-filter-tab"
                        role="tab"
                        [attr.aria-selected]="favouriteFilter === ''"
                        [class.active]="favouriteFilter === ''"
                        (click)="filterFavourites('')">
                  <span>All</span>
                  <span class="saved-filter-count">{{ savedCategoryCounts.all }}</span>
                </button>
                <button type="button"
                        class="saved-filter-tab"
                        role="tab"
                        [attr.aria-selected]="favouriteFilter === 'DESTINATION'"
                        [class.active]="favouriteFilter === 'DESTINATION'"
                        (click)="filterFavourites('DESTINATION')">
                  <span>Destinations</span>
                  <span class="saved-filter-count">{{ savedCategoryCounts.destination }}</span>
                </button>
                <button type="button"
                        class="saved-filter-tab"
                        role="tab"
                        [attr.aria-selected]="favouriteFilter === 'BUS'"
                        [class.active]="favouriteFilter === 'BUS'"
                        (click)="filterFavourites('BUS')">
                  <span>Buses</span>
                  <span class="saved-filter-count">{{ savedCategoryCounts.bus }}</span>
                </button>
                <button type="button"
                        class="saved-filter-tab"
                        role="tab"
                        [attr.aria-selected]="favouriteFilter === 'HOTEL'"
                        [class.active]="favouriteFilter === 'HOTEL'"
                        (click)="filterFavourites('HOTEL')">
                  <span>Hotels</span>
                  <span class="saved-filter-count">{{ savedCategoryCounts.hotel }}</span>
                </button>
              </div>

              <!-- Loading State: Skeleton Cards Matching 3 / 2 / 1 Grid -->
              <div *ngIf="isLoadingFavourites"
                   class="row g-4"
                   aria-busy="true"
                   aria-label="Loading saved items">
                <div *ngFor="let skeleton of savedSkeletonPlaceholders" class="col-12 col-md-6 col-lg-4">
                  <div class="saved-visual-card saved-skeleton-card bg-white rounded-4 h-100 d-flex flex-column overflow-hidden">
                    <div class="saved-card-media saved-skeleton-shimmer"></div>
                    <div class="saved-card-body p-3 p-xl-4 d-flex flex-column flex-grow-1">
                      <div class="saved-skeleton-pill saved-skeleton-shimmer mb-3"></div>
                      <div class="saved-skeleton-title saved-skeleton-shimmer mb-2"></div>
                      <div class="saved-skeleton-line saved-skeleton-shimmer mb-2"></div>
                      <div class="saved-skeleton-line saved-skeleton-line-short saved-skeleton-shimmer mb-3"></div>
                      <div class="mt-auto pt-2">
                        <div class="saved-skeleton-btn saved-skeleton-shimmer"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Error State with Retry Action -->
              <div *ngIf="!isLoadingFavourites && favouritesLoadError"
                   class="saved-state-card bg-white rounded-4 border p-4 p-md-5 text-center shadow-sm"
                   role="alert">
                <div class="saved-state-icon saved-state-icon-error mx-auto mb-3">
                  <i class="fa-solid fa-triangle-exclamation fs-4"></i>
                </div>
                <h5 class="fw-bold text-navy mb-2">Couldn't load saved items</h5>
                <p class="text-muted small mb-4 mx-auto" style="max-width: 420px;">
                  {{ favouritesLoadError }}
                </p>
                <button type="button"
                        class="btn saved-primary-btn rounded-pill px-4 fw-semibold"
                        (click)="loadFavourites()">
                  <i class="fa-solid fa-rotate-right me-2"></i>Try Again
                </button>
              </div>

              <!-- Empty State (Category-Specific with Relevant Exploration CTA) -->
              <div *ngIf="!isLoadingFavourites && !favouritesLoadError && filteredSavedCards.length === 0"
                   class="saved-state-card bg-white rounded-4 border p-4 p-md-5 text-center shadow-sm">
                <div class="saved-state-icon saved-state-icon-cyan mx-auto mb-3">
                  <i [class]="savedEmptyStateConfig.icon + ' fs-4'"></i>
                </div>
                <h5 class="fw-bold text-navy mb-2">{{ savedEmptyStateConfig.title }}</h5>
                <p class="text-muted small mb-4 mx-auto" style="max-width: 420px;">
                  {{ savedEmptyStateConfig.message }}
                </p>
                <button type="button"
                        class="btn saved-primary-btn rounded-pill px-4 fw-semibold"
                        (click)="exploreFromSavedEmpty(favouriteFilter)">
                  {{ savedEmptyStateConfig.ctaLabel }}
                </button>
              </div>

              <!-- Visual Card Grid (3 Desktop / 2 Tablet / 1 Mobile) -->
              <div *ngIf="!isLoadingFavourites && !favouritesLoadError && filteredSavedCards.length > 0"
                   class="row g-4">
                <div *ngFor="let card of filteredSavedCards; trackBy: trackSavedCardById"
                     class="col-12 col-md-6 col-lg-4">
                  <article class="saved-visual-card bg-white rounded-4 h-100 d-flex flex-column overflow-hidden">
                    <!-- Card Image + Top-Right Remove Heart Button -->
                    <div class="saved-card-media position-relative overflow-hidden">
                      <img [src]="card.imageUrl | gatewayImg:(card.categoryKey === 'BUS' ? 'assets/images/travel-easy-bus.png' : 'assets/images/hotel-placeholder.svg')"
                           [alt]="card.title"
                           class="saved-card-img"
                           loading="lazy"
                           (error)="onSavedCardImageError($event, card)">
                      <button type="button"
                              class="saved-heart-btn"
                              [disabled]="removingFavouriteIds.has(card.id)"
                              (click)="removeSavedCard($event, card)"
                              title="Remove from Saved"
                              [attr.aria-label]="'Remove ' + card.title + ' from Saved'">
                        <i *ngIf="!removingFavouriteIds.has(card.id)" class="fa-solid fa-heart text-danger"></i>
                        <i *ngIf="removingFavouriteIds.has(card.id)" class="fa-solid fa-spinner fa-spin text-muted small"></i>
                      </button>
                    </div>

                    <!-- Card Content -->
                    <div class="saved-card-body p-3 p-xl-4 d-flex flex-column flex-grow-1">
                      <span class="saved-category-label align-self-start mb-2">{{ card.categoryLabel }}</span>

                      <!-- Destination Content -->
                      <ng-container *ngIf="card.categoryKey === 'DESTINATION'">
                        <h5 class="saved-card-title fw-bold text-navy mb-2">{{ card.title }}</h5>
                        <div *ngIf="card.subtitleTags.length > 0" class="d-flex flex-wrap gap-1 mb-2">
                          <span *ngFor="let tag of card.subtitleTags" class="saved-tag-chip">{{ tag }}</span>
                        </div>
                        <p *ngIf="card.description" class="saved-card-desc text-muted small mb-0">
                          {{ card.description }}
                        </p>
                      </ng-container>

                      <!-- Bus Content -->
                      <ng-container *ngIf="card.categoryKey === 'BUS'">
                        <h5 class="saved-card-title fw-bold text-navy mb-2">{{ card.title }}</h5>
                        <div *ngIf="card.routeText" class="saved-card-meta d-flex align-items-center gap-2 text-navy fw-semibold small mb-2">
                          <i class="fa-solid fa-route saved-meta-icon"></i>
                          <span class="text-truncate">{{ card.routeText }}</span>
                        </div>
                        <div *ngIf="card.busType" class="saved-card-meta d-flex align-items-center gap-2 text-muted small mb-0">
                          <i class="fa-solid fa-bus saved-meta-icon"></i>
                          <span class="text-truncate">{{ card.busType }}</span>
                        </div>
                      </ng-container>

                      <!-- Hotel Content -->
                      <ng-container *ngIf="card.categoryKey === 'HOTEL'">
                        <h5 class="saved-card-title fw-bold text-navy mb-2">{{ card.title }}</h5>
                        <div *ngIf="card.location" class="saved-card-meta d-flex align-items-start gap-2 text-muted small mb-0">
                          <i class="fa-solid fa-location-dot saved-meta-icon mt-1"></i>
                          <span class="saved-location-text">{{ card.location }}</span>
                        </div>
                      </ng-container>

                      <!-- Bottom-Aligned Full-Width Cyan Primary Action -->
                      <div class="mt-auto pt-3">
                        <button type="button"
                                class="btn saved-primary-btn w-100 rounded-3 fw-semibold"
                                (click)="openSavedItem(card.raw)">
                          {{ card.actionLabel }}
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </ng-container>
            <ng-template #guestFavouritesTab>
              <ng-container *ngTemplateOutlet="guestSignInPrompt; context: {
                title: 'Sign in to Access Saved Trips',
                description: 'View and manage your bookmarked destinations, bus routes, and hotels across devices.',
                icon: 'fa-solid fa-heart'
              }"></ng-container>
            </ng-template>
          </div>

          <!-- #################### TAB 5: PROFILE #################### -->
          <div *ngIf="activeTab === 'profile'">
            <ng-container *ngIf="currentUser; else guestProfileTab">
              <div class="d-flex flex-column gap-4">

                <!-- PROFILE HERO BANNER (Photo + Identity + Completion) -->
                <div class="card profile-hero-card border-0 rounded-4 shadow-sm overflow-hidden">
                  <div class="card-body p-4 p-lg-4">
                    <div class="row align-items-center g-4">
                      <div class="col-auto">
                        <div class="profile-avatar-wrap position-relative">
                          <div class="profile-avatar-lg d-flex align-items-center justify-content-center overflow-hidden shadow">
                            <img *ngIf="resolvedProfileAvatarUrl && !profileAvatarFailed"
                                 [src]="resolvedProfileAvatarUrl | gatewayImg:''"
                                 [alt]="currentUser.fullName + ' profile picture'"
                                 class="w-100 h-100 object-fit-cover"
                                 (error)="profileAvatarFailed = true">
                            <span *ngIf="!resolvedProfileAvatarUrl || profileAvatarFailed" class="fs-2 fw-bold text-white">
                              {{ getUserInitials() }}
                            </span>
                          </div>
                          <button type="button"
                                  class="btn btn-light btn-sm rounded-circle shadow position-absolute bottom-0 end-0 border"
                                  title="Upload or change profile picture"
                                  [disabled]="isUploadingPhoto"
                                  (click)="profilePhotoInput.click()">
                            <i class="fa-solid" [ngClass]="isUploadingPhoto ? 'fa-spinner fa-spin' : 'fa-camera text-primary'"></i>
                          </button>
                          <input #profilePhotoInput
                                 type="file"
                                 class="d-none"
                                 accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                 (change)="onProfilePhotoSelected($event)">
                        </div>
                      </div>

                      <div class="col">
                        <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <h4 class="fw-bold text-navy mb-0">{{ currentUser.fullName }}</h4>
                          <span class="badge rounded-pill bg-primary-subtle text-primary fw-semibold px-3 py-1">
                            <i class="fa-solid fa-shield-check me-1"></i>Verified Traveller
                          </span>
                          <span class="badge rounded-pill px-3 py-1"
                                [ngClass]="profileCompletionScore >= 80 ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'">
                            {{ profileCompletionScore >= 80 ? 'Complete Profile' : 'Setup In Progress' }}
                          </span>
                        </div>
                        <div class="text-muted small d-flex flex-wrap align-items-center gap-3 mb-3">
                          <span><i class="fa-regular fa-envelope me-1 text-primary"></i>{{ currentUser.email }}</span>
                          <span *ngIf="profileData?.mobileNumber"><i class="fa-solid fa-phone me-1 text-primary"></i>{{ profileData.mobileNumber }}</span>
                          <span *ngIf="profileData?.city"><i class="fa-solid fa-location-dot me-1 text-primary"></i>{{ profileData.city }}<ng-container *ngIf="profileData?.state">, {{ profileData.state }}</ng-container></span>
                        </div>
                        <div class="d-flex flex-wrap align-items-center gap-2">
                          <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold"
                                  [disabled]="isUploadingPhoto"
                                  (click)="profilePhotoInput.click()">
                            <i class="fa-solid fa-upload me-1"></i>{{ profileData?.profilePictureUrl ? 'Change Photo' : 'Upload Photo' }}
                          </button>
                          <button *ngIf="profileData?.profilePictureUrl"
                                  type="button"
                                  class="btn btn-outline-danger btn-sm rounded-pill px-3 fw-semibold"
                                  [disabled]="isUploadingPhoto"
                                  (click)="removeProfilePhoto()">
                            <i class="fa-regular fa-trash-can me-1"></i>Remove Photo
                          </button>
                          <span class="text-muted smaller">JPG, PNG, or WEBP • Max 1 MB</span>
                        </div>
                        <div *ngIf="photoUploadError" class="text-danger small fw-semibold mt-2">
                          <i class="fa-solid fa-circle-exclamation me-1"></i>{{ photoUploadError }}
                        </div>
                      </div>

                      <div class="col-lg-4">
                        <div class="bg-light rounded-4 p-3 border">
                          <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="small fw-bold text-navy">Profile Completeness</span>
                            <span class="small fw-bold text-primary">{{ profileCompletionScore }}%</span>
                          </div>
                          <div class="progress rounded-pill mb-2" style="height: 8px;">
                            <div class="progress-bar rounded-pill"
                                 role="progressbar"
                                 [ngClass]="profileCompletionScore >= 80 ? 'bg-success' : 'bg-primary'"
                                 [style.width.%]="profileCompletionScore"></div>
                          </div>
                          <div *ngIf="missingProfileHints.length > 0" class="d-flex flex-wrap gap-1">
                            <span *ngFor="let hint of missingProfileHints" class="badge bg-white text-secondary border fw-normal smaller">
                              + {{ hint }}
                            </span>
                          </div>
                          <div *ngIf="missingProfileHints.length === 0" class="text-success smaller fw-semibold">
                            <i class="fa-solid fa-circle-check me-1"></i>All key details added for express checkouts!
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- PROFILE CATEGORIZED DETAILS FORM (a, b, c, d) -->
                <form (ngSubmit)="saveProfile()" class="d-flex flex-column gap-4">
                  <div *ngIf="profileValidationError" class="alert alert-danger border-0 rounded-4 shadow-sm mb-0 d-flex align-items-center justify-content-between">
                    <span class="small fw-semibold"><i class="fa-solid fa-triangle-exclamation me-2"></i>{{ profileValidationError }}</span>
                    <button type="button" class="btn-close btn-sm" aria-label="Close" (click)="profileValidationError = ''"></button>
                  </div>

                  <div class="row g-4">
                    <!-- a) Personal Details -->
                    <div class="col-lg-6">
                      <div class="card profile-section-card bg-white rounded-4 border shadow-sm p-4 h-100">
                        <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                          <span class="section-icon-pill bg-soft-blue text-primary"><i class="fa-regular fa-id-card"></i></span>
                          <div>
                            <h6 class="fw-bold text-navy mb-0">Personal Details</h6>
                            <small class="text-muted smaller">Account name is locked to protect your bookings &amp; tickets</small>
                          </div>
                        </div>
                        <div class="row g-3">
                          <div class="col-12">
                            <label class="form-label fw-semibold small">Full Name <span class="badge bg-light text-muted border ms-1">Account Fixed</span></label>
                            <input type="text" class="form-control rounded-3 bg-light" [value]="currentUser.fullName" disabled>
                          </div>
                          <div class="col-md-6">
                            <label class="form-label fw-semibold small">Date of Birth</label>
                            <input type="date" class="form-control rounded-3" [(ngModel)]="profileModel.dateOfBirth" name="dateOfBirth" [max]="todayIsoDate">
                          </div>
                          <div class="col-md-6">
                            <label class="form-label fw-semibold small">Gender</label>
                            <select class="form-select rounded-3" [(ngModel)]="profileModel.gender" name="gender">
                              <option value="">Select gender</option>
                              <option value="MALE">Male</option>
                              <option value="FEMALE">Female</option>
                              <option value="OTHER">Other</option>
                              <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                            </select>
                          </div>
                          <div class="col-12">
                            <label class="form-label fw-semibold small">Nationality</label>
                            <select class="form-select rounded-3" [(ngModel)]="profileModel.nationality" name="nationality">
                              <option value="">Select nationality</option>
                              <option value="Indian">Indian</option>
                              <option value="NRI / OCI">NRI / OCI</option>
                              <option value="American">American</option>
                              <option value="British">British</option>
                              <option value="Australian">Australian</option>
                              <option value="Singaporean">Singaporean</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- c) Contact & Emergency Details -->
                    <div class="col-lg-6">
                      <div class="card profile-section-card bg-white rounded-4 border shadow-sm p-4 h-100">
                        <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                          <span class="section-icon-pill bg-soft-green text-success"><i class="fa-solid fa-phone-volume"></i></span>
                          <div>
                            <h6 class="fw-bold text-navy mb-0">Contact &amp; Emergency Details</h6>
                            <small class="text-muted smaller">Used for SMS/email boarding alerts and ticket auto-fill</small>
                          </div>
                        </div>
                        <div class="row g-3">
                          <div class="col-12">
                            <label class="form-label fw-semibold small">Email ID <span class="badge bg-light text-muted border ms-1">Account Fixed</span></label>
                            <input type="email" class="form-control rounded-3 bg-light" [value]="currentUser.email" disabled>
                          </div>
                          <div class="col-12">
                            <label class="form-label fw-semibold small">Mobile Number (India)</label>
                            <div class="input-group">
                              <span class="input-group-text bg-light fw-semibold text-navy">+91</span>
                              <input type="tel"
                                     class="form-control"
                                     [(ngModel)]="profileMobileDigits"
                                     name="profileMobileDigits"
                                     maxlength="10"
                                     placeholder="10-digit mobile number (e.g., 9876543210)">
                            </div>
                          </div>
                          <div class="col-md-6">
                            <label class="form-label fw-semibold small">Emergency Contact Name</label>
                            <input type="text" class="form-control rounded-3" [(ngModel)]="profileModel.emergencyContactName" name="emergencyContactName" placeholder="Parent / Spouse / Friend">
                          </div>
                          <div class="col-md-6">
                            <label class="form-label fw-semibold small">Emergency Contact Number</label>
                            <div class="input-group">
                              <span class="input-group-text bg-light fw-semibold text-navy">+91</span>
                              <input type="tel"
                                     class="form-control"
                                     [(ngModel)]="emergencyMobileDigits"
                                     name="emergencyMobileDigits"
                                     maxlength="10"
                                     placeholder="10-digit number">
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- b) Address Details -->
                    <div class="col-lg-6">
                      <div class="card profile-section-card bg-white rounded-4 border shadow-sm p-4 h-100">
                        <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                          <span class="section-icon-pill bg-soft-amber text-warning-emphasis"><i class="fa-solid fa-location-dot"></i></span>
                          <div>
                            <h6 class="fw-bold text-navy mb-0">Address Details</h6>
                            <small class="text-muted smaller">Your primary residential address for billing &amp; check-in records</small>
                          </div>
                        </div>
                        <div class="row g-3">
                          <div class="col-12">
                            <label class="form-label fw-semibold small">Locality / Street &amp; Area</label>
                            <input type="text" class="form-control rounded-3" [(ngModel)]="profileModel.locality" name="locality" placeholder="Flat/House No., Street, Landmark, Locality">
                          </div>
                          <div class="col-md-4">
                            <label class="form-label fw-semibold small">City</label>
                            <input type="text" class="form-control rounded-3" [(ngModel)]="profileModel.city" name="city" placeholder="City">
                          </div>
                          <div class="col-md-4">
                            <label class="form-label fw-semibold small">State</label>
                            <input type="text" class="form-control rounded-3" [(ngModel)]="profileModel.state" name="state" placeholder="State">
                          </div>
                          <div class="col-md-4">
                            <label class="form-label fw-semibold small">Pincode</label>
                            <input type="text" class="form-control rounded-3" [(ngModel)]="profileModel.pincode" name="pincode" maxlength="6" placeholder="6-digit PIN">
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- d) Traveller Document Details -->
                    <div class="col-lg-6">
                      <div class="card profile-section-card bg-white rounded-4 border shadow-sm p-4 h-100">
                        <div class="d-flex align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom">
                          <div class="d-flex align-items-center gap-2">
                            <span class="section-icon-pill bg-soft-pink text-danger"><i class="fa-solid fa-passport"></i></span>
                            <div>
                              <h6 class="fw-bold text-navy mb-0">Traveller Document Details</h6>
                              <small class="text-muted smaller">Validated by document format • Masked by default for privacy</small>
                            </div>
                          </div>
                        </div>
                        <div class="row g-3">
                          <div class="col-md-5">
                            <label class="form-label fw-semibold small">ID Proof Type</label>
                            <select class="form-select rounded-3"
                                    [(ngModel)]="profileModel.idProofType"
                                    name="idProofType"
                                    (ngModelChange)="onProfileIdProofTypeChange()">
                              <option value="">Select ID Proof</option>
                              <option *ngFor="let opt of idProofOptions" [value]="opt.value">{{ opt.label }}</option>
                            </select>
                          </div>
                          <div class="col-md-7">
                            <label class="form-label fw-semibold small">ID Proof Number</label>

                            <!-- Masked View when saved & not editing -->
                            <div *ngIf="profileData?.idProofNumber && !isEditingIdProof && !showProfileIdProofPlain"
                                 class="id-proof-mask-box d-flex align-items-center justify-content-between rounded-3 border px-3 py-2 bg-light">
                              <span class="fw-semibold text-navy letter-spacing-1">{{ getMaskedProfileIdProof() }}</span>
                              <div class="d-flex align-items-center gap-1">
                                <button type="button" class="btn btn-sm btn-link text-primary p-1" title="Reveal ID number" (click)="showProfileIdProofPlain = true">
                                  <i class="fa-regular fa-eye"></i>
                                </button>
                                <button type="button" class="btn btn-sm btn-link text-secondary p-1" title="Edit ID proof" (click)="isEditingIdProof = true; showProfileIdProofPlain = true">
                                  <i class="fa-regular fa-pen-to-square"></i>
                                </button>
                              </div>
                            </div>

                            <!-- Revealed or Edit Mode -->
                            <div *ngIf="!profileData?.idProofNumber || isEditingIdProof || showProfileIdProofPlain">
                              <div class="input-group">
                                <input type="text"
                                       class="form-control"
                                       [(ngModel)]="profileModel.idProofNumber"
                                       name="idProofNumber"
                                       [readonly]="!!(profileData?.idProofNumber && !isEditingIdProof)"
                                       [placeholder]="getIdProofPlaceholder(profileModel.idProofType)"
                                       (ngModelChange)="isEditingIdProof = true">
                                <button *ngIf="profileData?.idProofNumber"
                                        type="button"
                                        class="btn btn-outline-secondary"
                                        title="Mask ID number"
                                        (click)="showProfileIdProofPlain = false; isEditingIdProof = false">
                                  <i class="fa-regular fa-eye-slash"></i>
                                </button>
                              </div>
                            </div>

                            <small class="text-muted smaller d-block mt-1">
                              {{ getIdProofHelper(profileModel.idProofType) }}
                            </small>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="d-flex justify-content-end">
                    <button type="submit" class="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm" [disabled]="isSavingProfile">
                      <i class="fa-solid" [ngClass]="isSavingProfile ? 'fa-spinner fa-spin me-2' : 'fa-floppy-disk me-2'"></i>
                      {{ isSavingProfile ? 'Saving...' : 'Save Profile Details' }}
                    </button>
                  </div>
                </form>

                <!-- e) TRAVEL PREFERENCES (BUS + HOTEL) -->
                <div class="card profile-section-card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                    <div class="d-flex align-items-center gap-2">
                      <span class="section-icon-pill bg-soft-blue text-primary"><i class="fa-solid fa-sliders"></i></span>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">Travel Preferences</h5>
                        <small class="text-muted smaller">Used to badge matching Bus/Hotel search results and highlight preferred seats</small>
                      </div>
                    </div>
                  </div>

                  <form (ngSubmit)="savePreferences()">
                    <div class="row g-4">
                      <!-- Bus Preferences -->
                      <div class="col-lg-6">
                        <div class="bg-light rounded-4 p-3 border h-100">
                          <h6 class="fw-bold text-navy mb-3"><i class="fa-solid fa-bus text-primary me-2"></i>Bus Preferences</h6>
                          <div class="row g-3">
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Seat Position</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.seatPreference" name="prefSeat">
                                <option value="WINDOW">Window Seat</option>
                                <option value="AISLE">Aisle Seat</option>
                                <option value="NO_PREFERENCE">No Preference</option>
                              </select>
                            </div>
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Deck / Berth</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.berthPreference" name="prefBerth">
                                <option value="LOWER">Lower Deck / Berth</option>
                                <option value="UPPER">Upper Deck / Berth</option>
                                <option value="NO_PREFERENCE">No Preference</option>
                              </select>
                            </div>
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Bus Layout Type</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.busTypePreference" name="prefBusType">
                                <option value="NO_PREFERENCE">No Preference</option>
                                <option value="SEATER">Seater</option>
                                <option value="SLEEPER">Sleeper</option>
                                <option value="SEATER_CUM_SLEEPER">Seater Cum Sleeper</option>
                              </select>
                            </div>
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Climate Control</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.busAcPreference" name="prefBusAc">
                                <option value="NO_PREFERENCE">No Preference</option>
                                <option value="AC">AC Buses Only</option>
                                <option value="NON_AC">Non-AC Buses</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      <!-- Hotel Preferences -->
                      <div class="col-lg-6">
                        <div class="bg-light rounded-4 p-3 border h-100">
                          <h6 class="fw-bold text-navy mb-3"><i class="fa-solid fa-hotel text-primary me-2"></i>Hotel Preferences</h6>
                          <div class="row g-3">
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Room Category</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.hotelRoomTypePreference" name="prefHotelRoom">
                                <option value="NO_PREFERENCE">No Preference</option>
                                <option value="STANDARD">Standard Room</option>
                                <option value="DELUXE">Deluxe Room</option>
                                <option value="SUITE">Suite</option>
                                <option value="FAMILY">Family Room</option>
                              </select>
                            </div>
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Bed Type</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.hotelBedPreference" name="prefHotelBed">
                                <option value="NO_PREFERENCE">No Preference</option>
                                <option value="KING">King Bed</option>
                                <option value="QUEEN">Queen Bed</option>
                                <option value="TWIN">Twin Beds</option>
                              </select>
                            </div>
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Meal / Board Plan</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.hotelMealPreference" name="prefHotelMeal">
                                <option value="NO_PREFERENCE">No Preference</option>
                                <option value="ROOM_ONLY">Room Only</option>
                                <option value="BREAKFAST_INCLUDED">Breakfast Included</option>
                                <option value="HALF_BOARD">Half Board (Breakfast + Dinner)</option>
                              </select>
                            </div>
                            <div class="col-sm-6">
                              <label class="form-label fw-semibold small">Dietary Preference</label>
                              <select class="form-select rounded-3" [(ngModel)]="preferencesModel.mealPreference" name="prefDiet">
                                <option value="VEG">Vegetarian</option>
                                <option value="NON_VEG">Non-Vegetarian</option>
                                <option value="JAIN">Jain Meal</option>
                                <option value="ANY">Any / No Preference</option>
                              </select>
                            </div>
                            <div class="col-12">
                              <div class="form-check form-switch mt-1">
                                <input class="form-check-input" type="checkbox" id="prefNonSmoking" [(ngModel)]="preferencesModel.nonSmokingRoom" name="nonSmokingRoom">
                                <label class="form-check-label small fw-semibold" for="prefNonSmoking">Prefer Non-Smoking Hotel Rooms</label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div class="d-flex justify-content-end mt-3">
                      <button type="submit" class="btn btn-outline-primary rounded-pill px-4 fw-bold">
                        <i class="fa-solid fa-floppy-disk me-2"></i>Save Travel Preferences
                      </button>
                    </div>
                  </form>
                </div>

                <!-- f) CO-TRAVELLER MASTER LIST -->
                <div class="card profile-section-card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                    <div class="d-flex align-items-center gap-2">
                      <span class="section-icon-pill bg-soft-blue text-primary"><i class="fa-solid fa-users"></i></span>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">
                          Co-Travellers Master List
                          <span class="badge rounded-pill bg-light text-navy border ms-2 small">{{ coTravellersList.length }}</span>
                        </h5>
                        <small class="text-muted smaller">Save family &amp; frequent companions for 1-click filling during Bus &amp; Hotel bookings</small>
                      </div>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 fw-semibold" (click)="openCoTravellerForm()">
                      <i class="fa-solid fa-user-plus me-1"></i>Add Co-Traveller
                    </button>
                  </div>

                  <!-- Inline Add/Edit Co-Traveller Form -->
                  <div *ngIf="showCoTravellerForm" class="bg-light rounded-4 border p-4 mb-4">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                      <h6 class="fw-bold text-navy mb-0">
                        <i class="fa-solid fa-user-pen text-primary me-2"></i>
                        {{ editingCoTravellerId ? 'Edit Co-Traveller' : 'New Co-Traveller' }}
                      </h6>
                      <button type="button" class="btn-close btn-sm" aria-label="Close co-traveller form" (click)="cancelCoTravellerForm()"></button>
                    </div>

                    <div *ngIf="coTravellerError" class="alert alert-danger border-0 py-2 px-3 small mb-3">
                      <i class="fa-solid fa-circle-exclamation me-1"></i>{{ coTravellerError }}
                    </div>

                    <form (ngSubmit)="saveCoTraveller()" class="row g-3">
                      <div class="col-md-5">
                        <label class="form-label fw-semibold small">Full Name <span class="text-danger">*</span></label>
                        <input type="text" class="form-control rounded-3" [(ngModel)]="coTravellerForm.fullName" name="coName" required placeholder="Companion full name">
                      </div>
                      <div class="col-md-3">
                        <label class="form-label fw-semibold small">Date of Birth <span class="text-danger">*</span></label>
                        <input type="date"
                               class="form-control rounded-3"
                               [(ngModel)]="coTravellerForm.dateOfBirth"
                               name="coDob"
                               [max]="todayIsoDate"
                               (ngModelChange)="onCoTravellerDobChange($event)">
                      </div>
                      <div class="col-md-2">
                        <label class="form-label fw-semibold small">Age</label>
                        <input type="number" class="form-control rounded-3 bg-white" [(ngModel)]="coTravellerForm.age" name="coAge" min="0" max="120" [readonly]="!!coTravellerForm.dateOfBirth" placeholder="Auto">
                      </div>
                      <div class="col-md-2">
                        <label class="form-label fw-semibold small">Gender <span class="text-danger">*</span></label>
                        <select class="form-select rounded-3" [(ngModel)]="coTravellerForm.gender" name="coGender" required>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                      <div class="col-md-4">
                        <label class="form-label fw-semibold small">Relationship <span class="text-muted fw-normal">(Optional)</span></label>
                        <select class="form-select rounded-3" [(ngModel)]="coTravellerForm.relationship" name="coRelation">
                          <option value="">Not specified</option>
                          <option value="SPOUSE">Spouse</option>
                          <option value="CHILD">Child</option>
                          <option value="PARENT">Parent</option>
                          <option value="SIBLING">Sibling</option>
                          <option value="FRIEND">Friend</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                      <div class="col-md-4">
                        <label class="form-label fw-semibold small">ID Proof Type <span class="text-muted fw-normal">(Optional)</span></label>
                        <select class="form-select rounded-3" [(ngModel)]="coTravellerForm.idProofType" name="coIdType">
                          <option value="">None</option>
                          <option *ngFor="let opt of idProofOptions" [value]="opt.value">{{ opt.label }}</option>
                        </select>
                      </div>
                      <div class="col-md-4">
                        <label class="form-label fw-semibold small">ID Proof Number <span class="text-muted fw-normal">(Optional)</span></label>
                        <input type="text"
                               class="form-control rounded-3"
                               [(ngModel)]="coTravellerForm.idProofNumber"
                               name="coIdNum"
                               [disabled]="!coTravellerForm.idProofType"
                               [placeholder]="getIdProofPlaceholder(coTravellerForm.idProofType)">
                      </div>
                      <div class="col-12 d-flex justify-content-end gap-2 mt-2">
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="cancelCoTravellerForm()">Cancel</button>
                        <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4 fw-bold" [disabled]="isSavingCoTraveller">
                          <i class="fa-solid fa-check me-1"></i>{{ editingCoTravellerId ? 'Update Co-Traveller' : 'Save Co-Traveller' }}
                        </button>
                      </div>
                    </form>
                  </div>

                  <!-- Co-Travellers List -->
                  <div *ngIf="coTravellersList.length === 0 && !showCoTravellerForm" class="text-center py-4 text-muted">
                    <i class="fa-solid fa-user-group fs-2 text-primary opacity-50 mb-2 d-block"></i>
                    <p class="small mb-2">No co-travellers saved yet. Add frequent travel companions to skip re-typing passenger details at checkout.</p>
                  </div>

                  <div *ngIf="coTravellersList.length > 0" class="row g-3">
                    <div *ngFor="let ct of coTravellersList" class="col-md-6 col-xl-4">
                      <div class="co-traveller-card border rounded-4 p-3 h-100 d-flex flex-column justify-content-between bg-light bg-opacity-50">
                        <div>
                          <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div class="d-flex align-items-center gap-2">
                              <span class="co-traveller-avatar">{{ getInitialsForName(ct.fullName) }}</span>
                              <div>
                                <div class="fw-bold text-navy small">{{ ct.fullName }}</div>
                                <div class="text-muted smaller">{{ ct.age }} yrs • {{ ct.gender | titlecase }}</div>
                              </div>
                            </div>
                            <span *ngIf="ct.relationship" class="badge rounded-pill bg-white border text-primary smaller">
                              {{ ct.relationship | titlecase }}
                            </span>
                          </div>
                          <div *ngIf="ct.dateOfBirth" class="text-muted smaller mb-1">
                            <i class="fa-regular fa-calendar me-1"></i>DOB: {{ ct.dateOfBirth }}
                          </div>
                          <div *ngIf="ct.idProofNumber" class="text-muted smaller d-flex align-items-center gap-1">
                            <i class="fa-regular fa-id-badge text-primary"></i>
                            <span>{{ formatIdProofTypeLabel(ct.idProofType) }}:</span>
                            <strong class="text-navy">
                              {{ shouldShowCoTravellerIdPlain(ct.id) ? ct.idProofNumber : maskIdValue(ct.idProofType, ct.idProofNumber) }}
                            </strong>
                            <button type="button" class="btn btn-link btn-sm p-0 ms-1 text-secondary"
                                    [title]="shouldShowCoTravellerIdPlain(ct.id) ? 'Mask ID' : 'Reveal ID'"
                                    (click)="toggleCoTravellerIdReveal(ct.id)">
                              <i class="fa-regular" [ngClass]="shouldShowCoTravellerIdPlain(ct.id) ? 'fa-eye-slash' : 'fa-eye'"></i>
                            </button>
                          </div>
                        </div>

                        <div class="d-flex justify-content-end align-items-center gap-2 mt-3 pt-2 border-top">
                          <ng-container *ngIf="pendingDeleteCoTravellerId === ct.id; else defaultCoActions">
                            <span class="smaller text-danger fw-semibold me-auto">Remove?</span>
                            <button type="button" class="btn btn-danger btn-xs rounded-pill px-2 py-1 smaller" (click)="confirmDeleteCoTraveller(ct.id!)">Yes</button>
                            <button type="button" class="btn btn-outline-secondary btn-xs rounded-pill px-2 py-1 smaller" (click)="pendingDeleteCoTravellerId = null">No</button>
                          </ng-container>
                          <ng-template #defaultCoActions>
                            <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-2 py-0 smaller" (click)="openCoTravellerForm(ct)">
                              <i class="fa-regular fa-pen-to-square me-1"></i>Edit
                            </button>
                            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-2 py-0 smaller" (click)="pendingDeleteCoTravellerId = ct.id || null">
                              <i class="fa-regular fa-trash-can me-1"></i>Remove
                            </button>
                          </ng-template>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </ng-container>
            <ng-template #guestProfileTab>
              <ng-container *ngTemplateOutlet="guestSignInPrompt; context: {
                title: 'Sign in to Manage Your Profile',
                description: 'Keep your photo, personal details, ID proofs, travel preferences, and co-travellers ready for faster checkouts.',
                icon: 'fa-regular fa-user'
              }"></ng-container>
            </ng-template>
          </div>

          <!-- #################### TAB 6: SETTINGS #################### -->
          <div *ngIf="activeTab === 'settings'">
            <ng-container *ngIf="currentUser; else guestSettingsTab">
              <div class="d-flex flex-column gap-4">

                <!-- Header Strip -->
                <div class="card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                      <h4 class="fw-bold text-navy mb-1">
                        <i class="fa-solid fa-gear text-primary me-2"></i>Account Settings &amp; Preferences
                      </h4>
                      <p class="text-muted small mb-0">
                        All notification, display, and privacy toggles take effect immediately when changed.
                      </p>
                    </div>
                    <span *ngIf="isSyncingPreference" class="badge rounded-pill bg-primary-subtle text-primary px-3 py-2">
                      <i class="fa-solid fa-spinner fa-spin me-1"></i>Syncing...
                    </span>
                    <span *ngIf="!isSyncingPreference && settingsLastSavedLabel" class="badge rounded-pill bg-success-subtle text-success px-3 py-2">
                      <i class="fa-solid fa-check me-1"></i>{{ settingsLastSavedLabel }}
                    </span>
                  </div>
                </div>

                <!-- CARD 1: ACCOUNT SECURITY & CHANGE PASSWORD -->
                <div class="card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom">
                    <div class="d-flex align-items-center gap-2">
                      <span class="section-icon-pill bg-soft-blue text-primary"><i class="fa-solid fa-shield-halved"></i></span>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">Account Security &amp; Password</h5>
                        <small class="text-muted smaller">Manage your login credentials and session security</small>
                      </div>
                    </div>
                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-semibold" (click)="logout()">
                      <i class="fa-solid fa-right-from-bracket me-1"></i>Sign Out
                    </button>
                  </div>

                  <div class="row g-3 bg-light rounded-4 p-3 border mb-4">
                    <div class="col-md-5">
                      <div class="text-muted smaller">Signed-in Email</div>
                      <div class="fw-bold text-navy small">{{ currentUser.email }}</div>
                    </div>
                    <div class="col-md-3">
                      <div class="text-muted smaller">Account Type</div>
                      <span class="badge bg-primary-subtle text-primary fw-semibold">Verified Traveller</span>
                    </div>
                    <div class="col-md-4" *ngIf="currentUser.createdAt">
                      <div class="text-muted smaller">Member Since</div>
                      <div class="fw-semibold text-navy small">{{ currentUser.createdAt | date:'mediumDate' }}</div>
                    </div>
                  </div>

                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div>
                      <h6 class="fw-bold text-navy mb-0"><i class="fa-solid fa-key text-primary me-2"></i>Password Management</h6>
                      <small class="text-muted smaller">Update your login password anytime using your current password</small>
                    </div>
                    <button *ngIf="!showChangePasswordForm"
                            type="button"
                            class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold"
                            (click)="openChangePasswordForm()">
                      <i class="fa-solid fa-key me-1"></i>Change Password
                    </button>
                  </div>

                  <div *ngIf="passwordChangeSuccess" class="alert alert-success border-0 py-2 px-3 small rounded-3 mb-3">
                    <i class="fa-solid fa-circle-check me-1"></i>{{ passwordChangeSuccess }}
                  </div>

                  <ng-container *ngIf="showChangePasswordForm">
                    <div *ngIf="passwordChangeError" class="alert alert-danger border-0 py-2 px-3 small rounded-3 mb-3">
                      <i class="fa-solid fa-circle-exclamation me-1"></i>{{ passwordChangeError }}
                    </div>

                    <form (ngSubmit)="submitPasswordChange()" class="row g-3 bg-light rounded-4 p-3 border">
                      <div class="col-md-4">
                        <label class="form-label fw-semibold small">Current Password <span class="text-danger">*</span></label>
                        <div class="input-group">
                          <input [type]="showCurrentPwd ? 'text' : 'password'"
                                 class="form-control"
                                 [(ngModel)]="passwordForm.currentPassword"
                                 name="currentPassword"
                                 placeholder="Enter current password"
                                 required>
                          <button type="button" class="btn btn-outline-secondary bg-white" (click)="showCurrentPwd = !showCurrentPwd" aria-label="Toggle current password visibility">
                            <i class="fa-regular" [ngClass]="showCurrentPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                          </button>
                        </div>
                      </div>
                      <div class="col-md-4">
                        <label class="form-label fw-semibold small">New Password <span class="text-danger">*</span></label>
                        <div class="input-group">
                          <input [type]="showNewPwd ? 'text' : 'password'"
                                 class="form-control"
                                 [(ngModel)]="passwordForm.newPassword"
                                 name="newPassword"
                                 placeholder="Min 8 chars, Aa1!"
                                 required>
                          <button type="button" class="btn btn-outline-secondary bg-white" (click)="showNewPwd = !showNewPwd" aria-label="Toggle new password visibility">
                            <i class="fa-regular" [ngClass]="showNewPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                          </button>
                        </div>
                      </div>
                      <div class="col-md-4">
                        <label class="form-label fw-semibold small">Confirm New Password <span class="text-danger">*</span></label>
                        <div class="input-group">
                          <input [type]="showConfirmPwd ? 'text' : 'password'"
                                 class="form-control"
                                 [(ngModel)]="passwordForm.confirmNewPassword"
                                 name="confirmNewPassword"
                                 placeholder="Re-enter new password"
                                 required>
                          <button type="button" class="btn btn-outline-secondary bg-white" (click)="showConfirmPwd = !showConfirmPwd" aria-label="Toggle confirm password visibility">
                            <i class="fa-regular" [ngClass]="showConfirmPwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                          </button>
                        </div>
                      </div>
                      <div class="col-12 d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
                        <small class="text-muted smaller">Must be 8+ characters with uppercase, lowercase, number, and special character.</small>
                        <div class="d-flex align-items-center gap-2">
                          <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="cancelChangePasswordForm()">Cancel</button>
                          <button type="submit" class="btn btn-primary btn-sm rounded-pill px-4 fw-bold" [disabled]="isChangingPassword">
                            <i class="fa-solid" [ngClass]="isChangingPassword ? 'fa-spinner fa-spin me-1' : 'fa-lock me-1'"></i>
                            {{ isChangingPassword ? 'Updating...' : 'Update Password' }}
                          </button>
                        </div>
                      </div>
                    </form>
                  </ng-container>
                </div>

                <!-- CARD 2: NOTIFICATIONS & NEWSLETTER (INSTANT APPLY) -->
                <div class="card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                    <span class="section-icon-pill bg-soft-amber text-warning-emphasis"><i class="fa-solid fa-bell"></i></span>
                    <div>
                      <h5 class="fw-bold text-navy mb-0">Notifications &amp; Communications</h5>
                      <small class="text-muted smaller">Changes are saved and applied automatically</small>
                    </div>
                  </div>

                  <div class="d-flex flex-column gap-3">
                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">Booking Confirmations &amp; E-Tickets (Email)</div>
                        <div class="text-muted smaller">Receive instant ticket PDFs, hotel vouchers, cancellation receipts, and refund updates by email.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="emailNotif"
                               [ngModel]="preferencesModel.emailNotifications"
                               (ngModelChange)="onInstantPreferenceChange({ emailNotifications: $event }, 'Email confirmations updated')"
                               name="emailNotifications">
                      </div>
                    </div>

                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">Urgent Trip &amp; Boarding Alerts (SMS)</div>
                        <div class="text-muted smaller">Receive bus boarding reminders, platform alerts, and schedule change alerts via SMS.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="smsNotif"
                               [ngModel]="preferencesModel.smsNotifications"
                               (ngModelChange)="onInstantPreferenceChange({ smsNotifications: $event }, 'SMS alerts updated')"
                               name="smsNotifications">
                      </div>
                    </div>

                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">Pre-Trip Departure &amp; Check-In Reminders</div>
                        <div class="text-muted smaller">Get timely reminders 24 hours before your upcoming bus journey or hotel check-in.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="tripRemindersToggle"
                               [ngModel]="preferencesModel.tripRemindersEnabled !== false"
                               (ngModelChange)="onInstantPreferenceChange({ tripRemindersEnabled: $event }, 'Pre-trip reminders updated')"
                               name="tripRemindersEnabled">
                      </div>
                    </div>

                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">In-App Notification Bell Alerts</div>
                        <div class="text-muted smaller">Show booking updates and payment confirmations inside the header notification bell.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="inAppNotifToggle"
                               [ngModel]="preferencesModel.inAppNotificationsEnabled !== false"
                               (ngModelChange)="onInstantPreferenceChange({ inAppNotificationsEnabled: $event }, 'In-app bell preference updated')"
                               name="inAppNotificationsEnabled">
                      </div>
                    </div>

                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">
                          Travel Deals &amp; Newsletter Updates
                          <span class="badge ms-1 rounded-pill"
                                [ngClass]="newsletterSubscribed ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'">
                            {{ newsletterSubscribed ? 'Subscribed' : 'Unsubscribed' }}
                          </span>
                        </div>
                        <div class="text-muted smaller">Synced with your account email ({{ currentUser.email }}) for seasonal routes &amp; stay deals.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="newsletterToggle"
                               [disabled]="isTogglingNewsletter"
                               [ngModel]="newsletterSubscribed"
                               (ngModelChange)="onToggleNewsletterSubscription($event)"
                               name="newsletterSubscribed">
                      </div>
                    </div>
                  </div>
                </div>

                <!-- CARD 3: DISPLAY & WORKSPACE EXPERIENCE (INSTANT APPLY) -->
                <div class="card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                    <div class="d-flex align-items-center gap-2">
                      <span class="section-icon-pill bg-soft-green text-success"><i class="fa-solid fa-desktop"></i></span>
                      <div>
                        <h5 class="fw-bold text-navy mb-0">Display &amp; Workspace Preferences</h5>
                        <small class="text-muted smaller">Customize time display and your default dashboard start view</small>
                      </div>
                    </div>
                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold" (click)="switchTab('profile')">
                      <i class="fa-solid fa-sliders me-1"></i>Bus &amp; Hotel Preferences in Profile
                    </button>
                  </div>

                  <div class="row g-4">
                    <div class="col-md-6">
                      <label class="form-label fw-semibold small d-block">Departure &amp; Arrival Time Format</label>
                      <div class="btn-group w-100" role="group" aria-label="Time format">
                        <button type="button"
                                class="btn btn-sm fw-semibold py-2"
                                [ngClass]="(preferencesModel.timeFormat || '12H') === '12H' ? 'btn-primary' : 'btn-outline-secondary'"
                                (click)="onInstantPreferenceChange({ timeFormat: '12H' }, '12-hour format enabled')">
                          12-Hour (02:30 PM)
                        </button>
                        <button type="button"
                                class="btn btn-sm fw-semibold py-2"
                                [ngClass]="preferencesModel.timeFormat === '24H' ? 'btn-primary' : 'btn-outline-secondary'"
                                (click)="onInstantPreferenceChange({ timeFormat: '24H' }, '24-hour format enabled')">
                          24-Hour (14:30)
                        </button>
                      </div>
                      <small class="text-muted smaller d-block mt-1">Applies live across Bus Search schedules.</small>
                    </div>

                    <div class="col-md-6">
                      <label class="form-label fw-semibold small" for="defaultDashboardTabSelect">Default Dashboard Landing View</label>
                      <select id="defaultDashboardTabSelect"
                              class="form-select rounded-3"
                              [ngModel]="preferencesModel.defaultDashboardTab || 'dashboard'"
                              (ngModelChange)="onInstantPreferenceChange({ defaultDashboardTab: $event }, 'Default landing view updated')"
                              name="defaultDashboardTab">
                        <option value="dashboard">Overview Dashboard (Recommended)</option>
                        <option value="bus">Book Buses Search</option>
                        <option value="hotel">Book Hotels Search</option>
                      </select>
                      <small class="text-muted smaller d-block mt-1">Used when opening the Customer Dashboard without a direct link.</small>
                    </div>
                  </div>
                </div>

                <!-- CARD 4: CHECKOUT, PRIVACY & DATA CONTROLS -->
                <div class="card bg-white rounded-4 border shadow-sm p-4">
                  <div class="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                    <span class="section-icon-pill bg-soft-blue text-primary"><i class="fa-solid fa-user-shield"></i></span>
                    <div>
                      <h5 class="fw-bold text-navy mb-0">Checkout, Privacy &amp; Data Controls</h5>
                      <small class="text-muted smaller">Manage express booking auto-fill, document masking, and personal data</small>
                    </div>
                  </div>

                  <div class="d-flex flex-column gap-3 mb-4">
                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">Express Checkout Auto-Fill</div>
                        <div class="text-muted smaller">Automatically populate Lead Passenger (Seat 1) and Room 1's first adult from your saved profile.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="autoFillCheckoutToggle"
                               [ngModel]="preferencesModel.autoFillCheckout !== false"
                               (ngModelChange)="onInstantPreferenceChange({ autoFillCheckout: $event }, 'Checkout auto-fill preference updated')"
                               name="autoFillCheckout">
                      </div>
                    </div>

                    <div class="d-flex justify-content-between align-items-center gap-3 p-3 rounded-3 bg-light border">
                      <div>
                        <div class="fw-bold text-navy small">Mask Government ID Proof Numbers by Default</div>
                        <div class="text-muted smaller">Hide full Aadhaar, PAN, Passport, DL, and Voter ID characters unless revealed with the eye toggle.</div>
                      </div>
                      <div class="form-check form-switch m-0">
                        <input class="form-check-input"
                               type="checkbox"
                               id="maskIdDefaultToggle"
                               [ngModel]="preferencesModel.maskIdProofsByDefault !== false"
                               (ngModelChange)="onInstantPreferenceChange({ maskIdProofsByDefault: $event }, 'ID Proof masking preference updated')"
                               name="maskIdProofsByDefault">
                      </div>
                    </div>
                  </div>

                  <div class="d-flex flex-wrap gap-2 pt-2 border-top">
                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold" (click)="exportTravellerDataJson()">
                      <i class="fa-solid fa-file-arrow-down me-1"></i>Download My TravelEasy Data (.json)
                    </button>
                    <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-semibold" (click)="clearLocalBookingDrafts()">
                      <i class="fa-solid fa-broom me-1"></i>Clear Temporary Booking Drafts
                    </button>
                  </div>
                </div>

                <!-- CARD 5: DANGER ZONE — ACCOUNT DEACTIVATION -->
                <div class="card bg-white rounded-4 border border-danger-subtle shadow-sm p-4">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom border-danger-subtle">
                    <div class="d-flex align-items-center gap-2">
                      <span class="section-icon-pill bg-soft-pink text-danger"><i class="fa-solid fa-triangle-exclamation"></i></span>
                      <div>
                        <h5 class="fw-bold text-danger mb-0">Danger Zone — Deactivate Account</h5>
                        <small class="text-muted smaller">Temporarily disable your TravelEasy account access</small>
                      </div>
                    </div>
                    <button *ngIf="!showDeactivateForm"
                            type="button"
                            class="btn btn-outline-danger btn-sm rounded-pill px-3 fw-semibold"
                            (click)="openDeactivateForm()">
                      <i class="fa-solid fa-user-slash me-1"></i>Deactivate Account
                    </button>
                  </div>

                  <div class="alert alert-danger border-0 rounded-4 mb-0" [class.mb-4]="showDeactivateForm">
                    <div class="fw-bold small mb-1"><i class="fa-solid fa-circle-exclamation me-1"></i>Please review these consequences before proceeding:</div>
                    <ul class="small mb-0 ps-3">
                      <li>You will be signed out immediately and cannot log back in while deactivated.</li>
                      <li>Your past &amp; upcoming booking history and receipts remain preserved in our records.</li>
                      <li>Cancel any unwanted upcoming Bus or Hotel trips before deactivating to avoid no-show penalties.</li>
                      <li>To reactivate your account later, you will need to contact TravelEasy Support (<strong>support&#64;traveleasy.com</strong>).</li>
                    </ul>
                  </div>

                  <ng-container *ngIf="showDeactivateForm">
                    <div *ngIf="deactivateError" class="alert alert-danger border-0 py-2 px-3 small rounded-3 mb-3">
                      <i class="fa-solid fa-circle-exclamation me-1"></i>{{ deactivateError }}
                    </div>

                    <form (ngSubmit)="submitAccountDeactivation()" class="row g-3 bg-light rounded-4 p-3 border border-danger-subtle">
                      <div class="col-md-6">
                        <label class="form-label fw-semibold small">Reason for Leaving <span class="text-muted fw-normal">(Optional)</span></label>
                        <select class="form-select rounded-3" [(ngModel)]="deactivateForm.reason" name="deactivateReason">
                          <option value="">Select a reason (optional)</option>
                          <option value="Taking a break from travel">Taking a break from travel</option>
                          <option value="Using another TravelEasy account">Using another TravelEasy account</option>
                          <option value="Privacy or notification preferences">Privacy or notification preferences</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div class="col-md-6">
                        <label class="form-label fw-semibold small">Confirm Current Account Password <span class="text-danger">*</span></label>
                        <div class="input-group">
                          <input [type]="showDeactivatePwd ? 'text' : 'password'"
                                 class="form-control"
                                 [(ngModel)]="deactivateForm.currentPassword"
                                 name="deactivateCurrentPassword"
                                 placeholder="Enter account password to confirm"
                                 required>
                          <button type="button" class="btn btn-outline-secondary bg-white" (click)="showDeactivatePwd = !showDeactivatePwd" aria-label="Toggle password visibility">
                            <i class="fa-regular" [ngClass]="showDeactivatePwd ? 'fa-eye-slash' : 'fa-eye'"></i>
                          </button>
                        </div>
                      </div>
                      <div class="col-12">
                        <div class="form-check">
                          <input class="form-check-input border-danger"
                                 type="checkbox"
                                 id="confirmDeactivateCheck"
                                 [(ngModel)]="deactivateForm.acknowledged"
                                 name="deactivateAcknowledged">
                          <label class="form-check-label small fw-semibold text-navy" for="confirmDeactivateCheck">
                            I understand the consequences and want to permanently deactivate sign-in access for {{ currentUser.email }}.
                          </label>
                        </div>
                      </div>
                      <div class="col-12 d-flex justify-content-end gap-2">
                        <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="cancelDeactivateForm()">Cancel</button>
                        <button type="submit"
                                class="btn btn-danger btn-sm rounded-pill px-4 fw-bold"
                                [disabled]="isDeactivatingAccount || !deactivateForm.acknowledged || !deactivateForm.currentPassword">
                          <i class="fa-solid" [ngClass]="isDeactivatingAccount ? 'fa-spinner fa-spin me-1' : 'fa-user-slash me-1'"></i>
                          {{ isDeactivatingAccount ? 'Deactivating...' : 'Confirm Account Deactivation' }}
                        </button>
                      </div>
                    </form>
                  </ng-container>
                </div>

              </div>
            </ng-container>
            <ng-template #guestSettingsTab>
              <ng-container *ngTemplateOutlet="guestSignInPrompt; context: {
                title: 'Sign in to Customize Settings',
                description: 'Manage your security, notifications, display preferences, privacy controls, and account status.',
                icon: 'fa-solid fa-gear'
              }"></ng-container>
            </ng-template>
          </div>

          <!-- #################### TAB 7: SUPPORT #################### -->
          <div *ngIf="activeTab === 'support'">
            <ng-container *ngIf="currentUser; else guestSupportTab">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 bg-white rounded-4 border shadow-sm p-3 p-md-4">
                <div>
                  <h4 class="fw-bold text-navy mb-1"><i class="fa-solid fa-headset text-primary me-2"></i>24/7 Traveller Support Desk</h4>
                  <p class="text-muted small mb-0">
                    Helpline: <strong class="text-navy">+91 9888333770</strong> • Email: <strong class="text-navy">support&#64;traveleasy.com</strong>
                  </p>
                </div>
                <div class="d-flex flex-wrap gap-2">
                  <a routerLink="/faqs" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold">
                    <i class="fa-regular fa-circle-question me-1"></i>FAQs
                  </a>
                  <a routerLink="/help-center" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold">
                    <i class="fa-regular fa-compass me-1"></i>Help Center
                  </a>
                  <a routerLink="/contact" class="btn btn-outline-secondary btn-sm rounded-pill px-3 fw-semibold">
                    <i class="fa-solid fa-phone me-1"></i>Contact Us
                  </a>
                </div>
              </div>

              <div class="row g-4">
                <div class="col-lg-5">
                  <div class="card bg-white rounded-4 border shadow-sm p-4 h-100">
                    <h5 class="fw-bold text-navy mb-3"><i class="fa-solid fa-envelope-open-text text-primary me-2"></i>Create Support Ticket</h5>
                    <form (ngSubmit)="createSupportTicket()">
                      <div class="mb-3">
                        <label class="form-label fw-semibold small">Category</label>
                        <select class="form-select rounded-3" [(ngModel)]="ticketModel.category" name="category" required>
                          <option value="BOOKING">Booking Assistance</option>
                          <option value="CANCELLATION">Cancellation &amp; Refund</option>
                          <option value="PAYMENT">Payment Issue</option>
                          <option value="REFUND">Refund Status</option>
                          <option value="GENERAL">General Inquiry</option>
                        </select>
                      </div>
                      <div class="mb-3">
                        <label class="form-label fw-semibold small">Booking Reference <span class="text-muted fw-normal">(Optional)</span></label>
                        <input type="text"
                               class="form-control rounded-3"
                               [(ngModel)]="ticketModel.bookingRef"
                               name="bookingRef"
                               list="supportBookingRefsList"
                               placeholder="e.g., BKG-1234 or Reservation Ref">
                        <datalist id="supportBookingRefsList">
                          <option *ngFor="let ref of supportBookingRefs" [value]="ref"></option>
                        </datalist>
                      </div>
                      <div class="mb-3">
                        <label class="form-label fw-semibold small">Subject <span class="text-danger">*</span></label>
                        <input type="text" class="form-control rounded-3" [(ngModel)]="ticketModel.subject" name="subject" maxlength="160" placeholder="Brief summary of your query" required>
                      </div>
                      <div class="mb-3">
                        <label class="form-label fw-semibold small">Message <span class="text-danger">*</span></label>
                        <textarea class="form-control rounded-3" rows="4" [(ngModel)]="ticketModel.message" name="message" maxlength="2000" placeholder="Provide full details..." required></textarea>
                      </div>
                      <button type="submit" class="btn btn-primary rounded-pill w-100 fw-bold" [disabled]="isCreatingTicket">
                        <i class="fa-solid" [ngClass]="isCreatingTicket ? 'fa-spinner fa-spin me-1' : 'fa-paper-plane me-1'"></i>
                        {{ isCreatingTicket ? 'Submitting...' : 'Submit Ticket' }}
                      </button>
                    </form>
                  </div>
                </div>

                <div class="col-lg-7">
                  <div class="card bg-white rounded-4 border shadow-sm p-4 h-100">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <h5 class="fw-bold text-navy mb-0">
                        <i class="fa-solid fa-list-check text-primary me-2"></i>Your Support Tickets
                        <span class="badge rounded-pill bg-light text-navy border ms-1 small">{{ supportTickets.length }}</span>
                      </h5>
                      <div class="d-flex flex-wrap gap-1">
                        <button *ngFor="let st of ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']"
                                type="button"
                                class="btn btn-xs rounded-pill px-2 py-1 smaller fw-semibold"
                                [ngClass]="supportStatusFilter === st ? 'btn-primary' : 'btn-outline-secondary'"
                                (click)="supportStatusFilter = st">
                          {{ st === 'IN_PROGRESS' ? 'In Progress' : (st | titlecase) }}
                        </button>
                      </div>
                    </div>

                    <div *ngIf="filteredSupportTickets.length === 0" class="text-center py-4 text-muted">
                      <i class="fa-solid fa-circle-question fs-1 mb-2 opacity-50 d-block"></i>
                      <p class="small mb-0">
                        {{ supportTickets.length === 0 ? 'No support tickets raised yet. Our team is available 24/7 if you need assistance!' : 'No tickets match the selected status filter.' }}
                      </p>
                    </div>

                    <div *ngFor="let t of filteredSupportTickets" class="card mb-3 p-3 border rounded-4 bg-light bg-opacity-50">
                      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
                        <div class="flex-grow-1">
                          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                            <span class="badge bg-secondary-subtle text-dark border smaller">{{ t.category }}</span>
                            <span *ngIf="t.bookingRef" class="badge bg-primary-subtle text-primary border smaller">
                              <i class="fa-solid fa-ticket me-1"></i>{{ t.bookingRef }}
                            </span>
                          </div>
                          <div class="fw-bold text-navy">{{ t.subject }}</div>
                          <small class="text-muted">Ticket Ref: {{ t.ticketRef }} • {{ t.createdAt | date:'medium' }}</small>
                          <p class="small text-secondary mb-0 mt-2">{{ t.message }}</p>
                        </div>

                        <div class="d-flex flex-column align-items-end gap-2">
                          <span class="badge rounded-pill px-3 py-1"
                                [ngClass]="{
                                  'bg-warning-subtle text-warning-emphasis': t.status === 'OPEN',
                                  'bg-info-subtle text-info-emphasis': t.status === 'IN_PROGRESS',
                                  'bg-success-subtle text-success': t.status === 'RESOLVED',
                                  'bg-secondary-subtle text-secondary': t.status === 'CLOSED'
                                }">
                            {{ t.status === 'IN_PROGRESS' ? 'IN PROGRESS' : t.status }}
                          </span>

                          <ng-container *ngIf="t.status !== 'CLOSED'">
                            <ng-container *ngIf="pendingCloseTicketId === t.id; else closeTicketTrigger">
                              <div class="d-flex align-items-center gap-1">
                                <span class="smaller text-muted fw-semibold">Close?</span>
                                <button type="button" class="btn btn-danger btn-xs rounded-pill px-2 py-0 smaller" (click)="confirmCloseSupportTicket(t.id)">Yes</button>
                                <button type="button" class="btn btn-outline-secondary btn-xs rounded-pill px-2 py-0 smaller" (click)="pendingCloseTicketId = null">No</button>
                              </div>
                            </ng-container>
                            <ng-template #closeTicketTrigger>
                              <button type="button" class="btn btn-outline-secondary btn-xs rounded-pill px-2 py-0 smaller fw-semibold" (click)="pendingCloseTicketId = t.id">
                                <i class="fa-regular fa-circle-check me-1"></i>Close Ticket
                              </button>
                            </ng-template>
                          </ng-container>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </ng-container>
            <ng-template #guestSupportTab>
              <ng-container *ngTemplateOutlet="guestSignInPrompt; context: {
                title: 'Sign in for Traveller Support',
                description: 'Create support tickets and track real-time responses from our 24/7 travel assistance team.',
                icon: 'fa-solid fa-headphones'
              }"></ng-container>
            </ng-template>
          </div>

        </main>
      </div>

      <!-- ==================== CHECKOUT MODAL (COORDINATED RESERVATION) ==================== -->
      <div *ngIf="showCheckoutModal" class="modal fade show d-block bg-dark bg-opacity-50" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content rounded-4 border-0 shadow">
            <div class="modal-header bg-primary text-white">
              <h5 class="modal-title fw-bold"><i class="fa-solid fa-credit-card me-2"></i>Confirm & Pay</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showCheckoutModal = false"></button>
            </div>
            <div class="modal-body p-4">
              <h6 class="fw-bold text-navy">{{ checkoutServiceTitle }}</h6>
              <p class="small text-muted">{{ checkoutDetails }}</p>
              <hr>
              <div class="d-flex justify-content-between mb-3 fw-bold">
                <span>Total Amount:</span>
                <span class="text-success fs-5">₹{{ checkoutAmount }}</span>
              </div>

              <div class="mb-3">
                <label class="form-label fw-bold small">Select Payment Method</label>
                <select class="form-select rounded-3" [(ngModel)]="paymentMethod">
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="NET_BANKING">Net Banking</option>
                </select>
              </div>

              <button class="btn btn-success w-100 py-2 fw-bold rounded-pill" [disabled]="isProcessingCheckout" (click)="submitPayment()">
                <span *ngIf="isProcessingCheckout" class="spinner-border spinner-border-sm me-2"></span>
                {{ isProcessingCheckout ? 'Reserving & Processing...' : 'Pay ₹' + checkoutAmount + ' & Confirm' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== REVIEW MODAL ==================== -->
      <div *ngIf="showReviewModal" class="modal fade show d-block bg-dark bg-opacity-50" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="reviewModalTitle">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content rounded-4 border-0 shadow">
            <div class="modal-header bg-primary text-white">
              <h5 id="reviewModalTitle" class="modal-title fw-bold">
                <i class="fa-solid fa-star me-2"></i>{{ reviewModalHeading }}
              </h5>
              <button type="button" class="btn-close btn-close-white" aria-label="Close review dialog" [disabled]="isSubmittingReview" (click)="closeReviewModal()"></button>
            </div>
            <div class="modal-body p-4">
              <h6 class="fw-bold text-navy mb-1">
                {{ reviewMode === 'PLATFORM' ? 'TravelEasy Application Feedback' : (reviewBooking?.serviceTitle || 'Trip Review') }}
              </h6>
              <p *ngIf="reviewMode === 'SERVICE' && reviewBooking?.bookingRef" class="text-muted smaller mb-3">Booking Ref: {{ reviewBooking.bookingRef }}</p>
              <p *ngIf="reviewMode === 'PLATFORM'" class="text-muted smaller mb-3">Tell us about your overall booking, payment, and support experience on TravelEasy.</p>

              <div *ngIf="reviewError" class="alert alert-danger py-2 px-3 small rounded-3 mb-3" role="alert">
                <i class="fa-solid fa-circle-exclamation me-2"></i>{{ reviewError }}
              </div>

              <div *ngIf="reviewMode === 'PLATFORM'" class="mb-3">
                <label for="reviewCategorySelect" class="form-label fw-bold small mb-1">Feedback Area</label>
                <select id="reviewCategorySelect" class="form-select rounded-3" [(ngModel)]="reviewExperienceCategory" [disabled]="isSubmittingReview">
                  <option *ngFor="let cat of platformExperienceCategories" [value]="cat.value">{{ cat.label }}</option>
                </select>
              </div>

              <div class="mb-3">
                <label class="form-label fw-bold small d-block mb-2">Your Rating</label>
                <div class="d-flex align-items-center gap-2" (mouseleave)="hoverReviewRating = 0">
                  <button
                    *ngFor="let star of [1, 2, 3, 4, 5]"
                    type="button"
                    class="btn btn-link p-1 border-0 text-decoration-none"
                    (mouseenter)="hoverReviewRating = star"
                    (click)="reviewRating = star; reviewError = ''"
                    [attr.aria-label]="'Rate ' + star + ' out of 5 stars'"
                    [attr.aria-pressed]="reviewRating === star"
                  >
                    <i
                      class="fs-4"
                      [class]="star <= (hoverReviewRating || reviewRating) ? 'fa-solid fa-star text-warning' : 'fa-regular fa-star text-muted'"
                    ></i>
                  </button>
                  <span class="small fw-semibold text-secondary ms-2">{{ getReviewRatingLabel(hoverReviewRating || reviewRating) }}</span>
                </div>
              </div>

              <div class="mb-3">
                <div class="d-flex justify-content-between align-items-center mb-1">
                  <label for="reviewCommentInput" class="form-label fw-bold small mb-0">Your Feedback</label>
                  <small class="text-muted">{{ (reviewComment || '').trim().length }}/1000</small>
                </div>
                <textarea
                  id="reviewCommentInput"
                  class="form-control rounded-3"
                  rows="3"
                  maxlength="1000"
                  [(ngModel)]="reviewComment"
                  (input)="reviewError = ''"
                  [placeholder]="reviewMode === 'PLATFORM' ? 'Share what worked well or what we can improve on TravelEasy...' : 'Share details of your journey or stay...'"
                ></textarea>
              </div>

              <button
                type="button"
                class="btn btn-primary w-100 rounded-pill fw-bold"
                [disabled]="isSubmittingReview"
                (click)="submitReview()"
              >
                <span *ngIf="isSubmittingReview" class="spinner-border spinner-border-sm me-2"></span>
                {{ isSubmittingReview ? (editingReviewId ? 'Updating Review...' : 'Submitting Review...') : (editingReviewId ? 'Save Changes' : 'Submit Review') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== BOOKING DETAILS & CANCEL MODALS ==================== -->
      <app-booking-details-modal
        [showDetailsModal]="showBookingDetailsModal"
        [booking]="selectedBookingDetails"
        [showCancelModal]="showCancelConfirmModal"
        [bookingToCancel]="bookingToCancel"
        [isCancelling]="isCancellingBooking"
        [isReviewed]="isBookingRefReviewed(selectedBookingDetails?.bookingRef)"
        (closeDetails)="closeBookingDetails()"
        (promptCancel)="promptCancelBooking($event)"
        (closeCancel)="closeCancelConfirmModal()"
        (confirmCancel)="confirmCancellation()"
        (rateReview)="closeBookingDetails(); openReviewModal($event)"
      ></app-booking-details-modal>

      <!-- ==================== DEDICATED HOTEL BOOKING DETAILS MODAL ==================== -->
      <app-hotel-booking-details-modal
        [showDetailsModal]="showHotelDetailsModal"
        [bookingCard]="selectedHotelBookingCard"
        [hotelDetails]="selectedHotelDetailsDto"
        [reservationDetails]="selectedHotelReservationDto"
        [paymentTransaction]="selectedHotelPaymentDto"
        [reviews]="selectedHotelReviews"
        [isLoadingDetails]="isLoadingHotelModalDetails"
        [detailsError]="hotelModalDetailsError"
        [isReviewed]="isBookingRefReviewed(selectedHotelBookingCard?.bookingRef)"
        (closeDetails)="closeHotelBookingDetails()"
        (rateReview)="closeHotelBookingDetails(); openReviewModal($event)"
      ></app-hotel-booking-details-modal>

      <!-- ==================== DEDICATED HOTEL CANCELLATION MODAL ==================== -->
      <app-hotel-cancellation-modal
        [showModal]="showHotelCancellationModal"
        [bookingCard]="selectedHotelCancellationCard"
        (closeModal)="closeHotelCancellationModal()"
        (bookingUpdated)="onHotelBookingCancellationUpdated($event)"
        (viewBookingAfterCancel)="onHotelCancellationCompletedViewBookings($event)"
        (refreshBookings)="loadMyBookings()"
      ></app-hotel-cancellation-modal>

      <!-- ==================== BUS PASSENGER REVIEWS MODAL ==================== -->
      <app-bus-reviews-modal
        [showModal]="showBusReviewsModal"
        [busTitle]="busReviewsModalTitle"
        [reviews]="selectedBusReviews"
        [isLoading]="isLoadingBusReviews"
        [errorMessage]="busReviewsError"
        (closeModal)="closeBusReviewsModal()"
        (retryLoad)="reloadSelectedBusReviews()"
      ></app-bus-reviews-modal>

    </div>
  `,
  styles: [`
    .btn-outline-teal {
      color: #0891B2;
      border-color: #0891B2;
    }
    .btn-outline-teal:hover {
      background-color: #0891B2;
      color: #FFFFFF;
    }

    :host {
      --primary-blue: #0875E1;
      --dark-navy: #102A56;
      --main-bg: #F5F9FE;
      --card-bg: #FFFFFF;
      --text-secondary: #64748B;
      --border-subtle: #E2EAF4;
      --active-pill: #DDEEFF;
      display: block;
      background-color: var(--main-bg);
      color: var(--dark-navy);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }

    .cursor-pointer { cursor: pointer; }
    .text-navy { color: var(--dark-navy) !important; }
    .smaller { font-size: 0.78rem; }
    .max-w-600 { max-width: 600px; }

    /* Greeting */
    .greeting-title {
      font-size: 1.85rem;
      letter-spacing: -0.5px;
    }
    .greeting-subtitle {
      font-size: 1rem;
      color: var(--text-secondary);
    }

    /* Hero Booking Cards */
    .hero-booking-card {
      height: 220px;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .hero-booking-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 25px rgba(8, 117, 225, 0.15);
    }
    .bus-hero-card {
      background: linear-gradient(90deg, rgba(16, 42, 86, 0.86) 0%, rgba(16, 42, 86, 0.48) 55%, rgba(0, 0, 0, 0.18) 100%),
                  url('/assets/images/bus-operator-card.png') center/cover no-repeat;
    }
    .hotel-hero-card {
      background: linear-gradient(90deg, rgba(16, 42, 86, 0.86) 0%, rgba(16, 42, 86, 0.48) 55%, rgba(0, 0, 0, 0.18) 100%),
                  url('/assets/images/hotel-partner-card.png') center/cover no-repeat;
    }
    .hero-icon-pill {
      width: 44px;
      height: 44px;
      border-radius: 12px;
    }
    .bus-icon-pill {
      background-color: var(--primary-blue);
    }
    .hotel-icon-pill {
      background-color: rgba(255, 255, 255, 0.25);
      backdrop-filter: blur(8px);
    }
    .hero-arrow-btn {
      width: 44px;
      height: 44px;
    }

    /* Popular Destinations */
    .destination-card {
      border-color: var(--border-subtle) !important;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .destination-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08) !important;
    }
    .dest-thumb {
      height: 115px;
    }
    .btn-fav-circle {
      width: 28px;
      height: 28px;
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(4px);
    }

    /* Bottom Panels */
    .icon-squircle {
      width: 42px;
      height: 42px;
      border-radius: 12px;
    }
    .bg-soft-blue { background-color: #EFF6FF; }
    .bg-soft-pink { background-color: #FFF1F2; }
    .booking-thumb {
      width: 80px;
      height: 56px;
    }
    .chevron-circle {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #F8FAFC;
    }
    .badge-bus {
      background-color: #EEF2FF;
      color: #4F46E5;
      font-size: 0.75rem;
    }
    .badge-hotel {
      background-color: #F5F3FF;
      color: #7C3AED;
      font-size: 0.75rem;
    }
    .badge-confirmed {
      background-color: #DCFCE7;
      color: #15803D;
      border-radius: 9999px;
      padding: 6px 12px;
      font-weight: 600;
    }
    .badge-upcoming {
      background-color: #FEF3C7;
      color: #B45309;
      border-radius: 9999px;
      padding: 6px 12px;
      font-weight: 600;
    }
    .badge-cancelled {
      background-color: #FEE2E2;
      color: #B91C1C;
      border-radius: 9999px;
      padding: 6px 12px;
      font-weight: 600;
    }

    .empty-state-card {
      border-color: var(--border-subtle) !important;
    }
    .empty-icon-wrap {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: #EFF6FF;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .kpi-summary-card {
      border-color: var(--border-subtle) !important;
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }
    .kpi-summary-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08) !important;
    }
    .kpi-icon-pill {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
    }
    .bg-soft-amber {
      background-color: #FEF3C7;
    }
    .bg-soft-green {
      background-color: #DCFCE7;
    }
    .overview-avatar-circle {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0875E1, #0056b3);
      color: #FFFFFF;
      font-weight: 700;
      font-size: 1.15rem;
      flex-shrink: 0;
    }
    .profile-hero-card {
      background: linear-gradient(135deg, #FFFFFF 0%, #F8FBFF 100%);
      border: 1px solid #E2E8F0 !important;
    }
    .profile-avatar-wrap {
      width: 96px;
      height: 96px;
    }
    .profile-avatar-lg {
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0875E1, #0056b3);
      border: 4px solid #FFFFFF;
    }
    .profile-section-card {
      border-color: #E2E8F0 !important;
    }
    .section-icon-pill {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      flex-shrink: 0;
    }
    .letter-spacing-1 {
      letter-spacing: 0.06em;
    }
    .co-traveller-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #E0ECFF;
      color: #0875E1;
      font-weight: 700;
      font-size: 0.82rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* Bounded Dashboard Feedback & My Reviews Panels */
    .reviews-overview-panel {
      max-height: 460px;
      overflow: hidden;
    }
    .pending-reviews-wrap {
      flex: 1 1 auto;
      min-height: 0;
    }
    .reviews-scroll-area {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding-right: 6px;
      scrollbar-width: thin;
      scrollbar-color: #CBD5E1 transparent;
    }
    .pending-reviews-scroll {
      max-height: 175px;
    }
    .my-reviews-scroll {
      max-height: 345px;
    }
    .reviews-scroll-area::-webkit-scrollbar {
      width: 6px;
    }
    .reviews-scroll-area::-webkit-scrollbar-thumb {
      background-color: #CBD5E1;
      border-radius: 999px;
    }
    .reviews-scroll-area::-webkit-scrollbar-track {
      background: transparent;
    }

    /* Saved Page (Option B Visual Card Grid) */
    .saved-filter-bar {
      scrollbar-width: none;
    }
    .saved-filter-bar::-webkit-scrollbar {
      display: none;
    }
    .saved-filter-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px solid #CBD5E1;
      background-color: #FFFFFF;
      color: #475569;
      font-weight: 600;
      font-size: 0.9rem;
      white-space: nowrap;
      transition: all 0.18s ease;
      cursor: pointer;
    }
    .saved-filter-tab:hover {
      border-color: #0891B2;
      color: #0891B2;
      background-color: #ECFEFF;
    }
    .saved-filter-tab.active {
      background-color: #0891B2;
      border-color: #0891B2;
      color: #FFFFFF;
      box-shadow: 0 4px 12px rgba(8, 145, 178, 0.22);
    }
    .saved-filter-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      padding: 0 7px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 700;
      background-color: #F1F5F9;
      color: #334155;
      transition: all 0.18s ease;
    }
    .saved-filter-tab.active .saved-filter-count {
      background-color: rgba(255, 255, 255, 0.22);
      color: #FFFFFF;
    }
    .saved-visual-card {
      border: 1px solid var(--border-subtle);
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
    }
    .saved-visual-card:hover {
      transform: translateY(-3px);
      border-color: #BAE6FD;
      box-shadow: 0 12px 28px rgba(8, 145, 178, 0.11);
    }
    .saved-skeleton-card:hover {
      transform: none;
      border-color: var(--border-subtle);
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
    }
    .saved-card-media {
      width: 100%;
      aspect-ratio: 16 / 10;
      background-color: #F1F5F9;
    }
    .saved-card-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.3s ease;
    }
    .saved-visual-card:hover .saved-card-img {
      transform: scale(1.03);
    }
    .saved-heart-btn {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid rgba(226, 234, 244, 0.9);
      background-color: rgba(255, 255, 255, 0.96);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
      cursor: pointer;
      transition: transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
    }
    .saved-heart-btn:hover:not(:disabled) {
      transform: scale(1.08);
      background-color: #FFFFFF;
      box-shadow: 0 6px 16px rgba(239, 68, 68, 0.22);
    }
    .saved-heart-btn:disabled {
      cursor: wait;
      opacity: 0.78;
    }
    .saved-category-label {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #0E7490;
      background-color: #ECFEFF;
      border: 1px solid #CFFAFE;
      border-radius: 999px;
      padding: 3px 10px;
    }
    .saved-card-title {
      font-size: 1.08rem;
      line-height: 1.32;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .saved-tag-chip {
      font-size: 0.75rem;
      font-weight: 600;
      color: #475569;
      background-color: #F1F5F9;
      border-radius: 999px;
      padding: 3px 9px;
    }
    .saved-card-desc,
    .saved-location-text {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      line-height: 1.45;
    }
    .saved-meta-icon {
      color: #0891B2;
      width: 15px;
      text-align: center;
      flex-shrink: 0;
    }
    .saved-primary-btn {
      background-color: #0891B2;
      border-color: #0891B2;
      color: #FFFFFF;
      padding: 10px 18px;
      font-size: 0.9rem;
      transition: background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .saved-primary-btn:hover,
    .saved-primary-btn:focus-visible {
      background-color: #0E7490;
      border-color: #0E7490;
      color: #FFFFFF;
      box-shadow: 0 4px 12px rgba(8, 145, 178, 0.24);
    }
    .saved-state-card {
      border-color: var(--border-subtle) !important;
    }
    .saved-state-icon {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .saved-state-icon-cyan {
      background-color: #ECFEFF;
      color: #0891B2;
    }
    .saved-state-icon-error {
      background-color: #FEF2F2;
      color: #DC2626;
    }
    .saved-skeleton-shimmer {
      background: linear-gradient(90deg, #EEF2F7 25%, #F8FAFC 50%, #EEF2F7 75%);
      background-size: 200% 100%;
      animation: savedSkeletonShimmer 1.4s ease-in-out infinite;
    }
    .saved-skeleton-pill {
      width: 82px;
      height: 22px;
      border-radius: 999px;
    }
    .saved-skeleton-title {
      width: 72%;
      height: 20px;
      border-radius: 6px;
    }
    .saved-skeleton-line {
      width: 90%;
      height: 14px;
      border-radius: 6px;
    }
    .saved-skeleton-line-short {
      width: 58%;
    }
    .saved-skeleton-btn {
      width: 100%;
      height: 40px;
      border-radius: 8px;
    }
    @keyframes savedSkeletonShimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `]
})
export class CustomerDashboardComponent implements OnInit, OnDestroy {
  Math = Math;
  currentUser: User | null = null;
  activeTab = 'dashboard';

  // Navigation Sidebar State (Collapsed rail by default on desktop)
  isSidebarCollapsed = true;
  isMobileSidebarOpen = false;

  // Global Header State
  searchQuery = '';
  showSearchSuggestions = false;
  showNotifications = false;
  showUserMenu = false;
  unreadNotificationsCount = 0;
  notificationList: FormattedNotification[] = [];
  private notificationSubs: Subscription[] = [];

  // Bus Search & Results State
  busOrigin = 'Bengaluru';
  busDestination = 'Hyderabad';
  busDate = this.getTodayLocalIso();
  busesSearched = false;
  isSearchingBuses = false;
  busSearchError: string | null = null;
  busResults: any[] = [];
  selectedSchedule: any = null;
  seatList: any[] = [];
  selectedSeatNumbers: string[] = [];
  isLoadingSeats = false;
  busViewMode: 'results' | 'seat-selection' = 'results';
  currentTripLayout: TripSeatLayout | null = null;
  selectedBoardingPoint = '';
  selectedDroppingPoint = '';
  resumeBusStage: 1 | 2 | null = null;
  resumeBusFromOrder: number | null = null;
  resumeBusToOrder: number | null = null;
  busFleetMap: Map<number, any> = new Map();

  // Bus Filters State
  filterBusTypeAC = false;
  filterBusTypeNonAC = false;
  filterSeatTypeSeater = false;
  filterSeatTypeSleeper = false;
  filterSeatTypeSeaterCumSleeper = false;
  selectedSeatLayouts: string[] = [];
  filterMinRating = 0;
  filterSingleSeatOnly = false;
  depBands: { [key: string]: boolean } = {
    before6am: false,
    from6to12: false,
    from12to18: false,
    after6pm: false
  };
  arrBands: { [key: string]: boolean } = {
    before6am: false,
    from6to12: false,
    from12to18: false,
    after6pm: false
  };
  selectedPickupPoints: string[] = [];
  pickupSearchQuery = '';
  showAllPickupPoints = false;
  selectedDroppingPoints: string[] = [];
  droppingSearchQuery = '';
  showAllDroppingPoints = false;
  selectedAmenities: string[] = [];
  defaultMinPrice = 500;
  defaultMaxPrice = 3000;
  filterMinPrice = 500;
  filterMaxPrice = 3000;

  // Bus Sorting & Pagination
  busSortBy = 'depEarliest';
  busCurrentPage = 1;
  busPageSize = 6;

  // Amenity Definitions
  amenityDefinitions = [
    { name: 'Wi-Fi', icon: 'fa-solid fa-wifi' },
    { name: 'Charging Point', icon: 'fa-solid fa-plug' },
    { name: 'Blanket', icon: 'fa-solid fa-bed' },
    { name: 'Water Bottle', icon: 'fa-solid fa-bottle-water' },
    { name: 'Reading Light', icon: 'fa-solid fa-lightbulb' },
    { name: 'GPS Tracking', icon: 'fa-solid fa-location-crosshairs' }
  ];

  // Collapsible Filter Categories
  filterSectionsOpen: { [key: string]: boolean } = {
    busType: true,
    seatType: true,
    singleSeat: true,
    depTime: true,
    arrTime: true,
    boarding: true,
    dropping: true,
    amenities: true,
    price: true
  };

  // Hotel Search State
  hotelCity = '';
  checkInDate = '';
  checkOutDate = '';
  hotelRoomsCount = 1;
  hotelAdultsCount = 1;
  hotelChildrenCount = 0;
  isSearchingHotels = false;
  hotelsSearched = false;
  hotelSearchError = '';
  private lastSearchedHotelKey = '';
  private hotelSearchRequestId = 0;
  hotelResults: HotelPublicDto[] = [];
  rawHotelResults: HotelPublicDto[] = [];
  filteredHotelResults: HotelPublicDto[] = [];
  selectedHotel: any = null;
  selectedHotelId: number | null = null;
  hotelBookingStage: 'search' | 'details' | 'guests' | 'review-entry' | 'payment-entry' = 'search';
  hotelPaymentInitiationToken = 0;
  guestAllocationSummary: HotelStaySummary | null = null;
  validatedGuestRooms: PhysicalRoomAllocation[] = [];
  validatedPrimaryGuest: PrimaryGuestDtoPayload | null = null;
  validatedReviewSummaryMetrics: ReservationReviewSummaryMetrics | null = null;
  hotelRoomTypes: any[] = [];
  hotelSortBy = 'price_asc';
  hotelCurrentPage = 1;
  hotelPageSize = 6;

  // Hotel Filters State
  hotelMinPriceLimit = 1000;
  hotelMaxPriceLimit = 10000;
  hotelMinPriceSelected = 1000;
  hotelMaxPriceSelected = 10000;
  hotelAvailablePropertyTypes: PropertyTypeOption[] = [];
  hotelSelectedPropertyTypes: string[] = [];
  hotelAvailableAmenities: AmenityOption[] = [];
  hotelSelectedAmenities: string[] = [];
  hotelFilterMinRating = 0;

  // Checkout State
  showCheckoutModal = false;
  isProcessingCheckout = false;
  checkoutServiceType = '';
  checkoutServiceId = 0;
  checkoutRoomId = 0;
  checkoutProviderId = 0;
  checkoutServiceTitle = '';
  checkoutDetails = '';
  checkoutAmount = 0;
  paymentMethod = 'CARD';

  // My Bookings Advanced State
  myBookings: any[] = [];
  bookingCategoryTab: 'ALL' | 'BUS' | 'HOTEL' = 'ALL';
  bookingSearchQuery = '';
  bookingFromDate = '';
  bookingToDate = '';
  isFromDateFocused = false;
  isToDateFocused = false;
  bookingStatusFilter = 'ALL';
  bookingCurrentPage = 1;
  bookingPageSize = 5;
  showNewBookingMenu = false;
  selectedBookingDetails: any = null;
  showBookingDetailsModal = false;
  showHotelDetailsModal = false;
  selectedHotelRawBooking: any = null;
  selectedHotelBookingCard: HotelBookingCardViewModel | null = null;
  selectedHotelDetailsDto: HotelDetailsResponseDto | null = null;
  selectedHotelReservationDto: HotelReservationDetailResponse | null = null;
  selectedHotelPaymentDto: PaymentTransactionDto | null = null;
  selectedHotelReviews: any[] | null = null;
  isLoadingHotelModalDetails = false;
  hotelModalDetailsError: string | null = null;
  hotelDetailsCache: Record<number, HotelDetailsResponseDto> = {};
  hotelReservationCache: Record<string, HotelReservationDetailResponse> = {};
  hotelReviewsCache: Record<number, any[]> = {};
  hotelPaymentCache: Record<string, PaymentTransactionDto | null> = {};
  showHotelCancellationModal = false;
  selectedHotelCancellationCard: HotelBookingCardViewModel | null = null;
  private hotelBookingsEnrichmentSub: Subscription | null = null;
  private hotelModalEnrichmentSub: Subscription | null = null;
  private hotelCancellationRefreshSub: Subscription | null = null;
  private savedMediaEnrichmentSub: Subscription | null = null;
  private savedBusScheduleImageCache: Record<number, string> = {};
  private attemptedSavedHotelIds = new Set<number>();
  private attemptedSavedScheduleIds = new Set<number>();
  private attemptedSavedBusIds = new Set<number>();
  bookingToCancel: any = null;
  showCancelConfirmModal = false;
  isCancellingBooking = false;
  isLoadingBookings = false;
  bookingsError: string | null = null;

  // Bus Passenger Reviews Modal State
  showBusReviewsModal = false;
  busReviewsModalTitle = '';
  selectedBusReviewsBusId: number | null = null;
  selectedBusReviews: PublicServiceReviewItem[] = [];
  isLoadingBusReviews = false;
  busReviewsError: string | null = null;
  private busReviewsSub: Subscription | null = null;

  // Review Modal State
  showReviewModal = false;
  reviewBooking: any = null;
  reviewMode: 'SERVICE' | 'PLATFORM' = 'SERVICE';
  editingReviewId: number | null = null;
  reviewExperienceCategory: PlatformExperienceCategory = 'OVERALL';
  platformExperienceCategories = PLATFORM_EXPERIENCE_CATEGORIES;
  reviewRating = 5;
  hoverReviewRating = 0;
  reviewComment = '';
  isSubmittingReview = false;
  reviewError = '';
  reviewedBookingRefs: string[] = [];
  myReviewsList: TravellerReviewRecord[] = [];
  pendingReviewBookings: any[] = [];
  isLoadingMyReviews = false;

  // Traveller Service State
  dashboardData: any = null;
  profileData: TravellerProfile | null = null;
  profileModel: TravellerProfile = {};
  profileMobileDigits = '';
  emergencyMobileDigits = '';
  todayIsoDate = new Date().toISOString().split('T')[0];
  idProofOptions = ID_PROOF_OPTIONS;
  isUploadingPhoto = false;
  photoUploadError = '';
  profileAvatarFailed = false;
  overviewAvatarFailed = false;
  isSavingProfile = false;
  profileValidationError = '';
  showProfileIdProofPlain = false;
  isEditingIdProof = false;

  preferencesModel: TravellerPreferences = {
    seatPreference: 'WINDOW',
    berthPreference: 'LOWER',
    busTypePreference: 'NO_PREFERENCE',
    busAcPreference: 'NO_PREFERENCE',
    hotelRoomTypePreference: 'NO_PREFERENCE',
    hotelBedPreference: 'NO_PREFERENCE',
    hotelMealPreference: 'NO_PREFERENCE',
    nonSmokingRoom: true,
    mealPreference: 'VEG',
    preferredCurrency: 'INR',
    emailNotifications: true,
    smsNotifications: true,
    tripRemindersEnabled: true,
    inAppNotificationsEnabled: true,
    promotionalEmailsEnabled: false,
    timeFormat: '12H',
    defaultDashboardTab: 'dashboard',
    autoFillCheckout: true,
    maskIdProofsByDefault: true
  };

  isSyncingPreference = false;
  settingsLastSavedLabel = '';
  private settingsSavedTimer: any = null;
  newsletterSubscribed = false;
  isTogglingNewsletter = false;
  private hasUserExplicitlyNavigated = false;
  private defaultTabAppliedForSession = false;

  showChangePasswordForm = false;
  passwordForm = {
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  };
  showCurrentPwd = false;
  showNewPwd = false;
  showConfirmPwd = false;
  isChangingPassword = false;
  passwordChangeError = '';
  passwordChangeSuccess = '';

  showDeactivateForm = false;
  deactivateForm = {
    currentPassword: '',
    reason: '',
    acknowledged: false
  };
  showDeactivatePwd = false;
  isDeactivatingAccount = false;
  deactivateError = '';

  coTravellersList: CoTraveller[] = [];
  showCoTravellerForm = false;
  editingCoTravellerId: number | null = null;
  coTravellerForm: CoTraveller = {
    fullName: '',
    dateOfBirth: null,
    age: 25,
    gender: 'MALE',
    relationship: '',
    idProofType: '',
    idProofNumber: ''
  };
  coTravellerError = '';
  isSavingCoTraveller = false;
  pendingDeleteCoTravellerId: number | null = null;
  revealedCoTravellerIds: Record<number, boolean> = {};
  favouritesList: any[] = [];
  favouriteFilter = '';
  isLoadingFavourites = false;
  favouritesLoadError: string | null = null;
  removingFavouriteIds = new Set<number>();
  readonly savedSkeletonPlaceholders = [1, 2, 3, 4, 5, 6];
  savedCategoryCounts: SavedCategoryCounts = { all: 0, destination: 0, bus: 0, hotel: 0 };
  private cachedSavedCards: SavedCardViewModel[] = [];
  private favouritesLoaded = false;
  private cachedSavedHotelIds: number[] = [];
  private cachedSavedBusIds: number[] = [];

  get filteredFavouritesList(): any[] {
    return filterFavouritesByCategory(this.favouritesList, this.favouriteFilter);
  }

  get filteredSavedCards(): SavedCardViewModel[] {
    if (!this.favouriteFilter) {
      return this.cachedSavedCards;
    }
    return this.cachedSavedCards.filter(card => card.categoryKey === this.favouriteFilter);
  }

  get savedEmptyStateConfig(): { icon: string; title: string; message: string; ctaLabel: string } {
    switch (this.favouriteFilter) {
      case 'DESTINATION':
        return {
          icon: 'fa-solid fa-compass',
          title: 'No saved destinations',
          message: 'Bookmark your favourite getaways and travel guides to revisit them anytime.',
          ctaLabel: 'Explore Destinations'
        };
      case 'BUS':
        return {
          icon: 'fa-solid fa-bus',
          title: 'No saved bus routes',
          message: 'Save preferred operators and frequent routes for faster repeat searches.',
          ctaLabel: 'Explore Buses'
        };
      case 'HOTEL':
        return {
          icon: 'fa-solid fa-hotel',
          title: 'No saved hotels',
          message: 'Tap the heart icon on hotels while browsing to keep track of stays you love.',
          ctaLabel: 'Explore Hotels'
        };
      default:
        return {
          icon: 'fa-regular fa-heart',
          title: 'No saved items yet',
          message: 'Bookmark destinations, buses, or hotels to find them all in one place.',
          ctaLabel: 'Explore Destinations'
        };
    }
  }

  get savedHotelIds(): number[] {
    return this.cachedSavedHotelIds;
  }
  supportTickets: any[] = [];
  ticketModel: any = { category: 'BOOKING', bookingRef: '', subject: '', message: '' };
  supportStatusFilter = 'ALL';
  pendingCloseTicketId: number | null = null;
  isCreatingTicket = false;

  // Destinations Catalog (Geographic Hub Exploration Guides)
  destinations: Destination[] = getDashboardFeaturedDestinations();
  allDestinations: Destination[] = DESTINATIONS_CATALOG;

  selectedDestination: Destination | null = null;
  selectedDestTab = 'Overview';

  // Real Display data for Dashboard preview widgets (initialized empty)
  displayBookings: any[] = [];
  displaySavedItems: any[] = [];
  guestPromptNotice: string | null = null;
  dashboardNotice: { type: 'success' | 'info' | 'danger'; message: string } | null = null;
  private dashboardNoticeTimer: any = null;

  constructor(
    private authService: AuthService,
    private busService: BusService,
    private hotelService: HotelService,
    private bookingService: BookingService,
    private travellerService: TravellerService,
    private newsletterService: NewsletterService,
    private route: ActivatedRoute,
    private router: Router,
    private notificationService: NotificationService
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.currentUserValue;
    if (this.currentUser) {
      this.loadFavourites();
    }
    this.notificationSubs.push(
      this.authService.currentUser$.subscribe(user => {
        const prevUserId = this.currentUser?.id ?? null;
        const nextUserId = user?.id ?? null;
        this.currentUser = user;
        if (!user) {
          this.favouritesLoaded = false;
          this.favouritesList = [];
          this.displaySavedItems = [];
          this.reviewedBookingRefs = [];
          this.myReviewsList = [];
          this.pendingReviewBookings = [];
          this.profileData = null;
          this.profileModel = {};
          this.coTravellersList = [];
          this.travellerService.clearSessionCache();
          this.rebuildFavouriteLookups();
        } else if (nextUserId !== prevUserId || !this.favouritesLoaded) {
          this.loadFavourites();
          if (user.role === 'ROLE_CUSTOMER') {
            this.loadProfile();
            this.loadPreferences();
            this.loadCoTravellers();
            this.loadReviewedBookingRefs();
          }
        }
      })
    );

    // Detect path from URL
    this.syncHotelAndTabFromUrl(this.router.url);

    this.notificationSubs.push(
      this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe(event => {
          this.syncHotelAndTabFromUrl(event.urlAfterRedirects || event.url);
        })
    );

    // Query parameters & fragments
    this.route.params.subscribe(params => {
      if (params['id']) {
        const hid = parseInt(params['id'], 10);
        if (!isNaN(hid) && hid > 0) {
          this.selectedHotelId = hid;
          this.activeTab = 'hotel';
        }
      }
    });

    this.route.queryParams.subscribe(params => {
      const hasBusSearchParams = !!(params['from'] || params['to'] || params['date']);
      if (params['tab']) {
        this.activeTab = params['tab'];
      }
      if (params['from']) {
        this.busOrigin = params['from'];
      }
      if (params['to']) {
        this.busDestination = params['to'];
      }
      if (params['date']) {
        this.busDate = params['date'];
      }
      if (params['city']) {
        this.hotelCity = params['city'];
      }
      if (params['checkIn']) {
        this.checkInDate = params['checkIn'];
      }
      if (params['checkOut']) {
        this.checkOutDate = params['checkOut'];
      }
      if (params['rooms']) {
        const r = parseInt(params['rooms'], 10);
        if (!isNaN(r) && r >= 1) this.hotelRoomsCount = r;
      }
      if (params['adults']) {
        const a = parseInt(params['adults'], 10);
        if (!isNaN(a) && a >= 1) this.hotelAdultsCount = a;
      }
      if (params['children'] !== undefined) {
        const c = parseInt(params['children'], 10);
        if (!isNaN(c) && c >= 0) this.hotelChildrenCount = c;
      }
      this.syncHotelAndTabFromUrl(this.router.url);

      if (this.activeTab === 'hotel' && this.hotelBookingStage === 'search') {
        if (this.hotelCity) {
          this.executeHotelSearchIfChanged();
        }
      } else if (this.activeTab === 'bus') {
        if (params['resumeBusBooking'] === '1' && this.currentUser) {
          this.resumeBusBookingSelection();
        } else if (hasBusSearchParams) {
          this.onSearchBuses();
        }
      } else if (this.activeTab === 'dashboard' && this.currentUser) {
        this.loadDashboardData();
        this.loadMyBookings();
        this.loadFavourites();
      }
    });

    this.route.fragment.subscribe(fragment => {
      if (fragment === 'hotels') {
        this.activeTab = 'hotel';
        if (this.hotelCity && !this.hotelsSearched) this.executeHotelSearchIfChanged();
      } else if (fragment === 'buses') {
        this.activeTab = 'bus';
      }
    });

    // Cache bus fleet amenities & exterior images from BUS microservice
    this.busService.getAllBuses().subscribe({
      next: (buses) => {
        if (Array.isArray(buses)) {
          buses.forEach(b => this.busFleetMap.set(b.id, b));
          if (this.favouritesList.length > 0) {
            this.syncSavedStateFromList();
          }
        }
      },
      error: () => {}
    });

    // Load initial tab data
    this.loadTabData(this.activeTab);

    this.notificationSubs.push(
      this.notificationService.notifications$.subscribe(notifs => {
        this.notificationList = notifs;
      })
    );
    this.notificationSubs.push(
      this.notificationService.unreadCount$.subscribe(count => {
        this.unreadNotificationsCount = count;
      })
    );
  }

  ngOnDestroy(): void {
    if (this.dashboardNoticeTimer) {
      clearTimeout(this.dashboardNoticeTimer);
      this.dashboardNoticeTimer = null;
    }
    this.notificationSubs.forEach(s => s.unsubscribe());
    this.hotelBookingsEnrichmentSub?.unsubscribe();
    this.hotelModalEnrichmentSub?.unsubscribe();
    this.hotelCancellationRefreshSub?.unsubscribe();
    this.savedMediaEnrichmentSub?.unsubscribe();
  }

  showDashboardNotice(type: 'success' | 'info' | 'danger', message: string, durationMs: number = 5000) {
    this.dashboardNotice = { type, message };
    if (this.dashboardNoticeTimer) {
      clearTimeout(this.dashboardNoticeTimer);
    }
    if (durationMs > 0) {
      this.dashboardNoticeTimer = setTimeout(() => {
        this.dashboardNotice = null;
        this.dashboardNoticeTimer = null;
      }, durationMs);
    }
  }

  getFirstName(): string {
    if (!this.currentUser || !this.currentUser.fullName) return 'Traveller';
    return this.currentUser.fullName.split(' ')[0];
  }

  getUserInitials(): string {
    if (!this.currentUser || !this.currentUser.fullName) return 'TR';
    const parts = this.currentUser.fullName.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  onImageError(event: any, fallbackSrc: string) {
    if (event.target && fallbackSrc) {
      event.target.src = fallbackSrc;
    }
  }

  // --- TAB NAVIGATION ---
  toggleMobileSidebar() {
    this.isMobileSidebarOpen = !this.isMobileSidebarOpen;
  }

  switchTab(tab: string) {
    this.hasUserExplicitlyNavigated = true;
    this.isMobileSidebarOpen = false;
    this.activeTab = tab;
    if (tab === 'hotel') {
      this.hotelBookingStage = 'search';
      this.selectedHotelId = null;
    }
    let targetPath = '/customer';
    if (tab === 'bus') targetPath = '/customer/buses';
    else if (tab === 'hotel') targetPath = '/customer/hotels';
    else if (tab === 'my-bookings') targetPath = '/customer/bookings';
    else if (tab === 'favourites') targetPath = '/customer/favourites';
    else if (tab === 'profile') targetPath = '/customer/profile';
    else if (tab === 'settings') targetPath = '/customer/settings';
    else if (tab === 'support') targetPath = '/customer/support';

    this.router.navigate([targetPath]);
    this.loadTabData(tab);
  }

  loadTabData(tab: string) {
    if (this.currentUser && !this.favouritesLoaded && tab !== 'favourites' && tab !== 'dashboard') {
      this.loadFavourites();
    }

    if (tab === 'hotel' && !this.hotelsSearched && this.hotelCity) {
      this.executeHotelSearchIfChanged();
      return;
    }

    if (!this.currentUser) {
      return;
    }

    if (tab === 'dashboard') {
      this.loadDashboardData();
      this.loadMyBookings();
      this.loadFavourites(!this.favouritesLoaded);
    } else if (tab === 'my-bookings') {
      this.loadMyBookings();
    } else if (tab === 'favourites') {
      this.loadFavourites(!this.favouritesLoaded || !!this.favouritesLoadError);
    } else if (tab === 'profile') {
      this.loadProfile();
      this.loadPreferences();
      this.loadCoTravellers();
    } else if (tab === 'settings') {
      this.loadPreferences();
      this.loadNewsletterStatus();
    } else if (tab === 'support') {
      this.loadSupportTickets();
      if (this.myBookings.length === 0) {
        this.loadMyBookings();
      }
    }
  }

  // --- HEADER SEARCH & SUGGESTIONS ---
  get filteredSuggestions(): any[] {
    if (!this.searchQuery || this.searchQuery.trim().length === 0) return [];
    const q = this.searchQuery.trim().toLowerCase();
    const suggestions: any[] = [];

    // Match destinations from catalog
    for (const d of this.allDestinations) {
      if (d.name.toLowerCase().includes(q) || d.tags.toLowerCase().includes(q)) {
        suggestions.push({
          type: 'DESTINATION',
          title: d.name,
          subtitle: d.tags,
          icon: 'fa-solid fa-location-dot',
          dest: d
        });
      }
    }

    // Dynamic actions for current user query
    suggestions.push({
      type: 'BUS',
      title: `Search buses to "${this.searchQuery.trim()}"`,
      subtitle: `Find active bus schedules`,
      icon: 'fa-solid fa-bus',
      to: this.searchQuery.trim()
    });

    suggestions.push({
      type: 'HOTEL',
      title: `Search hotels in "${this.searchQuery.trim()}"`,
      subtitle: `Find available hotel stays`,
      icon: 'fa-solid fa-hotel',
      city: this.searchQuery.trim()
    });

    return suggestions;
  }

  onSearchInput() {
    this.showSearchSuggestions = this.searchQuery.trim().length > 0;
  }

  clearSearch() {
    this.searchQuery = '';
    this.showSearchSuggestions = false;
  }

  selectSuggestion(item: any) {
    this.showSearchSuggestions = false;
    this.searchQuery = item.title;

    if (item.type === 'DESTINATION') {
      this.viewDestinationDetails(item.dest);
    } else if (item.type === 'BUS') {
      this.busDestination = item.to;
      this.switchTab('bus');
      this.onSearchBuses();
    } else if (item.type === 'HOTEL') {
      this.hotelCity = item.city;
      this.switchTab('hotel');
      this.onSearchHotels();
    }
  }

  executeGlobalSearch() {
    this.showSearchSuggestions = false;
    const raw = this.searchQuery.trim();
    if (!raw) return;
    const q = raw.toLowerCase();

    // Check if query matches a destination
    const match = this.allDestinations.find(d => d.name.toLowerCase() === q || d.id === q);
    if (match) {
      this.viewDestinationDetails(match);
      return;
    }

    // Respect current context: search hotels if user is on hotel tab or has no origin entered for buses
    if (this.activeTab === 'hotel' || !(this.busOrigin || '').trim()) {
      this.hotelCity = raw;
      this.switchTab('hotel');
      this.onSearchHotels();
      return;
    }

    // Otherwise run Bus search with entered origin + query destination
    this.busDestination = raw;
    this.hotelCity = raw;
    this.switchTab('bus');
    this.onSearchBuses();
  }

  toggleNotifications() {
    this.showNotifications = !this.showNotifications;
    this.showUserMenu = false;
    if (this.showNotifications) {
      this.notificationService.fetchNotifications().subscribe();
    }
  }

  markNotificationsRead() {
    this.notificationService.markAllAsRead().subscribe();
  }

  handleNotificationClick(n: FormattedNotification) {
    this.notificationService.markAsRead(n.id).subscribe();
    this.showNotifications = false;
    if (n.actionUrl) {
      const url = n.actionUrl.trim();
      if (url.includes('booking') || url === '/my-bookings' || url === '/customer?tab=my-bookings') {
        this.switchTab('my-bookings');
      } else if (this.notificationService.isSafeActionUrl(url)) {
        this.router.navigateByUrl(url);
      }
    }
  }

  toggleUserMenu() {
    this.showUserMenu = !this.showUserMenu;
    this.showNotifications = false;
  }

  goHome() {
    this.router.navigate(['/home']);
  }

  goToLogin() {
    this.guestPromptNotice = null;
    this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
  }

  goToRegister() {
    this.guestPromptNotice = null;
    this.router.navigate(['/register']);
  }

  promptGuestSignIn(message: string) {
    this.guestPromptNotice = message;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home']);
  }

  // --- DESTINATION DETAILS WORKFLOW ---
  viewDestinationDetails(dest: Destination) {
    this.selectedDestination = dest;
    this.selectedDestTab = 'Overview';
    this.activeTab = 'destination-details';
    this.router.navigate(['/customer/destinations', dest.id]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  selectDestinationBySlug(slug: string) {
    const dest = getDestinationBySlug(slug);
    if (dest) {
      this.selectedDestination = dest;
      this.selectedDestTab = 'Overview';
      this.activeTab = 'destination-details';
    } else {
      this.activeTab = 'dashboard';
    }
  }

  private resolveDestinationBusOrigin(destination: string, profileCity?: string | null): string {
    const destLower = (destination || '').trim().toLowerCase();
    const cleanedProfileCity = (profileCity || '').trim();
    if (cleanedProfileCity && cleanedProfileCity.toLowerCase() !== destLower) {
      return cleanedProfileCity;
    }
    const existingOrigin = (this.busOrigin || '').trim();
    if (existingOrigin && existingOrigin.toLowerCase() !== destLower) {
      return existingOrigin;
    }
    return destLower === 'bengaluru' ? 'Hyderabad' : 'Bengaluru';
  }

  private navigateToBusSearchForDestination(origin: string, destination: string, journeyDate: string) {
    this.busOrigin = origin;
    this.busDestination = destination;
    this.busDate = journeyDate;
    this.activeTab = 'bus';
    this.busViewMode = 'results';
    this.router.navigate(['/customer/buses'], {
      queryParams: {
        from: origin,
        to: destination,
        date: journeyDate
      }
    });
  }

  findBusesToDestination(destName: string) {
    const destination = (destName || '').trim() || this.selectedDestination?.name || 'Hyderabad';
    const tomorrowIso = this.addDaysIso(this.getTodayLocalIso(), 1);
    const cachedProfile = this.profileData || this.travellerService.getCachedProfile();
    const knownCity = (cachedProfile?.city || this.profileModel?.city || '').trim();

    if (knownCity || !this.currentUser || this.currentUser.role !== 'ROLE_CUSTOMER' || cachedProfile) {
      const origin = this.resolveDestinationBusOrigin(destination, knownCity);
      this.navigateToBusSearchForDestination(origin, destination, tomorrowIso);
      return;
    }

    this.travellerService.getProfile().pipe(
      take(1),
      catchError(() => of(null))
    ).subscribe(profile => {
      if (profile) {
        this.profileData = profile;
      }
      const origin = this.resolveDestinationBusOrigin(destination, profile?.city || this.profileModel?.city);
      this.navigateToBusSearchForDestination(origin, destination, tomorrowIso);
    });
  }

  findHotelsInDestination(destName: string) {
    const destination = (destName || '').trim() || this.selectedDestination?.name || 'Hyderabad';
    const checkIn = this.addDaysIso(this.getTodayLocalIso(), 1);
    const checkOut = this.addDaysIso(checkIn, 1);
    const rooms = this.hotelRoomsCount >= 1 ? this.hotelRoomsCount : 1;
    const adults = this.hotelAdultsCount >= 1 ? this.hotelAdultsCount : 2;
    const children = this.hotelChildrenCount >= 0 ? this.hotelChildrenCount : 0;

    this.hotelCity = destination;
    this.checkInDate = checkIn;
    this.checkOutDate = checkOut;
    this.activeTab = 'hotel';
    this.hotelBookingStage = 'search';

    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        city: destination,
        checkIn,
        checkOut,
        rooms,
        adults,
        children
      }
    });
  }

  scrollOrFocusDestinations() {
    this.router.navigate(['/destinations']);
  }

  isDestinationFavourited(name: string): boolean {
    const target = (name || '').trim().toLowerCase();
    if (!target) return false;
    return this.favouritesList.some(f => {
      if ((f.itemType || '').toUpperCase() !== 'DESTINATION') return false;
      const savedTitle = (f.title || '').trim().toLowerCase();
      if (savedTitle === target) return true;
      const meta = this.parseFavouriteMetadata(f);
      const savedSlug = typeof meta['slug'] === 'string' ? meta['slug'].trim().toLowerCase() : '';
      return savedSlug !== '' && savedSlug === target;
    });
  }

  toggleDestinationFavourite(event: any, dest: Destination) {
    if (event && typeof event.stopPropagation === 'function') {
      event.stopPropagation();
    }
    if (!this.currentUser) {
      this.promptGuestSignIn(`Sign in to save ${dest.name} to your favourites.`);
      return;
    }
    const targetName = dest.name.trim().toLowerCase();
    const existing = this.favouritesList.find(f => {
      if ((f.itemType || '').toUpperCase() !== 'DESTINATION') return false;
      const savedTitle = (f.title || '').trim().toLowerCase();
      const meta = this.parseFavouriteMetadata(f);
      const savedSlug = typeof meta['slug'] === 'string' ? meta['slug'].trim().toLowerCase() : '';
      return savedTitle === targetName || savedSlug === dest.id.toLowerCase();
    });
    if (existing) {
      this.removeFavourite(existing.id, `Removed ${dest.name} from saved destinations.`);
    } else {
      this.travellerService.addFavourite({
        itemType: 'DESTINATION',
        itemId: 0,
        title: dest.name,
        subtitle: dest.tags,
        metadataJson: JSON.stringify({ slug: dest.id, description: dest.description, image: dest.image })
      }).subscribe({
        next: () => {
          this.showDashboardNotice('success', `${dest.name} added to Saved Trips.`);
          this.loadFavourites();
          this.loadDashboardData();
        },
        error: () => {
          this.showDashboardNotice('danger', `Could not save ${dest.name}. Please try again.`);
        }
      });
    }
  }

  private getTodayLocalIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private addDaysIso(baseIso: string, days: number): string {
    const parts = baseIso.split('-').map(n => parseInt(n, 10));
    const date = (parts.length === 3 && !parts.some(isNaN))
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
    date.setDate(date.getDate() + days);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private getDefaultSavedHotelDates(): { checkIn: string; checkOut: string } {
    const now = new Date();
    const todayIso = this.getTodayLocalIso();
    // Before 12:00 PM check-in defaults to today; from 12:00 PM onwards it defaults to tomorrow
    const checkIn = now.getHours() < 12 ? todayIso : this.addDaysIso(todayIso, 1);
    const checkOut = this.addDaysIso(checkIn, 1);
    return { checkIn, checkOut };
  }

  private parseFavouriteMetadata(fav: any): Record<string, any> {
    if (!fav?.metadataJson) return {};
    try {
      const parsed = JSON.parse(fav.metadataJson);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private extractBusRouteFromFavourite(fav: any, meta: Record<string, any>): { origin: string; destination: string } {
    const metaOrigin = (meta['origin'] || '').trim();
    const metaDest = (meta['destination'] || '').trim();
    if (metaOrigin && metaDest) {
      return { origin: metaOrigin, destination: metaDest };
    }
    const text = `${fav?.subtitle || ''} ${fav?.title || ''}`;
    const match = text.match(/([A-Za-z0-9\s.-]+?)\s+(?:to|->|→)\s+([A-Za-z0-9\s.-]+?)(?:\s*\(|$)/i);
    if (match) {
      return { origin: match[1].trim(), destination: match[2].trim() };
    }
    return { origin: '', destination: '' };
  }

  private extractHotelCityFromFavourite(fav: any, meta: Record<string, any>): string {
    if (typeof meta['city'] === 'string' && meta['city'].trim()) {
      return meta['city'].trim();
    }
    const subtitle = (fav?.subtitle || '').trim();
    if (!subtitle) return '';
    const segments = subtitle.split(',').map((s: string) => s.trim()).filter(Boolean);
    return segments.length > 0 ? segments[segments.length - 1] : '';
  }

  openSavedDestination(destName: string) {
    const dest = this.allDestinations.find(d => d.name.toLowerCase() === destName.toLowerCase());
    if (dest) {
      this.viewDestinationDetails(dest);
    } else {
      this.switchTab('dashboard');
    }
  }

  openSavedItem(item: any) {
    const fav = item?.raw || item;
    if (!fav) return;
    const itemType = (fav.itemType || '').toUpperCase();
    const meta = this.parseFavouriteMetadata(fav);

    if (itemType === 'DESTINATION') {
      this.openSavedDestination(fav.title || '');
      return;
    }

    if (itemType === 'BUS' || itemType === 'ROUTE') {
      const route = this.extractBusRouteFromFavourite(fav, meta);
      const todayIso = this.getTodayLocalIso();
      const rawDate = typeof meta['travelDate'] === 'string' ? meta['travelDate'].trim().slice(0, 10) : '';
      const validIsoPattern = /^\d{4}-\d{2}-\d{2}$/;
      const targetDate = (validIsoPattern.test(rawDate) && rawDate >= todayIso) ? rawDate : todayIso;

      if (route.origin && route.destination) {
        this.busOrigin = route.origin;
        this.busDestination = route.destination;
        this.busDate = targetDate;
        this.activeTab = 'bus';
        this.busViewMode = 'results';
        this.router.navigate(['/customer/buses'], {
          queryParams: {
            from: route.origin,
            to: route.destination,
            date: targetDate
          }
        });
      } else {
        this.busDate = targetDate;
        this.switchTab('bus');
      }
      return;
    }

    if (itemType === 'HOTEL') {
      const { checkIn, checkOut } = this.getDefaultSavedHotelDates();
      const hotelId = Number(meta['hotelId'] ?? fav.itemId ?? 0);
      const city = this.extractHotelCityFromFavourite(fav, meta);

      this.checkInDate = checkIn;
      this.checkOutDate = checkOut;
      if (city) {
        this.hotelCity = city;
      }

      const rooms = this.hotelRoomsCount >= 1 ? this.hotelRoomsCount : 1;
      const adults = this.hotelAdultsCount >= 1 ? this.hotelAdultsCount : 2;
      const children = this.hotelChildrenCount >= 0 ? this.hotelChildrenCount : 0;

      if (hotelId > 0) {
        this.activeTab = 'hotel';
        this.hotelBookingStage = 'details';
        this.selectedHotelId = hotelId;
        this.router.navigate(['/customer/hotels', hotelId], {
          queryParams: {
            ...(city ? { city } : {}),
            checkIn,
            checkOut,
            rooms,
            adults,
            children
          }
        });
      } else {
        this.activeTab = 'hotel';
        this.hotelBookingStage = 'search';
        this.router.navigate(['/customer/hotels'], {
          queryParams: {
            city: city || 'Hyderabad',
            checkIn,
            checkOut,
            rooms,
            adults,
            children
          }
        });
      }
    }
  }

  removeSavedItemFromPanel(event: Event, item: any) {
    event.stopPropagation();
    if (item.raw && item.raw.id) {
      this.removeFavourite(item.raw.id);
    } else {
      const idx = this.displaySavedItems.indexOf(item);
      if (idx >= 0) this.displaySavedItems.splice(idx, 1);
    }
  }

  // --- NAVIGATION RAIL TOGGLE ---
  toggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  toggleFilterSection(section: string) {
    this.filterSectionsOpen[section] = !this.filterSectionsOpen[section];
  }

  // --- BUS WORKFLOWS ---
  onBannerImgError(event: any) {
    if (event.target) {
      event.target.style.display = 'none';
    }
  }

  onBusImgError(event: any) {
    if (event.target) {
      event.target.src = 'assets/images/bus-operator-card.png';
    }
  }

  onUpcomingThumbError(event: any, serviceType: string) {
    if (event?.target) {
      event.target.src = serviceType === 'BUS'
        ? 'assets/images/bus-operator-card.png'
        : 'assets/images/hotel-placeholder.svg';
    }
  }

  get formattedBusDate(): string {
    if (!this.busDate) return '';
    try {
      const d = new Date(this.busDate);
      return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return this.busDate;
    }
  }

  swapBusCities() {
    const temp = this.busOrigin;
    this.busOrigin = this.busDestination;
    this.busDestination = temp;
  }

  clearBusOrigin() {
    this.busOrigin = '';
  }

  clearBusDestination() {
    this.busDestination = '';
  }

  searchQuickRoute(origin: string, dest: string) {
    this.busOrigin = origin;
    this.busDestination = dest;
    const todayIso = this.getTodayLocalIso();
    if (!this.busDate || this.busDate < todayIso) {
      this.busDate = todayIso;
    }
    this.onSearchBuses();
  }

  onSearchBuses() {
    this.busSearchError = null;
    if (!this.busOrigin || !this.busOrigin.trim()) {
      this.busSearchError = 'Please enter an origin city.';
      return;
    }
    if (!this.busDestination || !this.busDestination.trim()) {
      this.busSearchError = 'Please enter a destination city.';
      return;
    }
    if (this.busOrigin.trim().toLowerCase() === this.busDestination.trim().toLowerCase()) {
      this.busSearchError = 'Origin and destination cities cannot be the same.';
      return;
    }
    const todayIso = this.getTodayLocalIso();
    if (!this.busDate) {
      this.busSearchError = 'Please select a valid journey date.';
      return;
    }
    if (this.busDate < todayIso) {
      this.busSearchError = 'Journey date cannot be in the past. Please choose today or a future date.';
      return;
    }

    this.isSearchingBuses = true;
    this.busViewMode = 'results';
    this.selectedSchedule = null;
    this.selectedSeatNumbers = [];

    this.busService.searchBuses(this.busOrigin.trim(), this.busDestination.trim(), this.busDate).subscribe({
      next: (res) => {
        this.busResults = (res || []).map((b: any) => ({
          ...b,
          rating: b?.rating ?? null,
          reviewCount: Number(b?.reviewCount || 0)
        }));
        this.busesSearched = true;
        this.isSearchingBuses = false;
        this.rebuildFavouriteLookups();
        this.initPriceRange();
        this.busCurrentPage = 1;
      },
      error: () => {
        this.busResults = [];
        this.busesSearched = true;
        this.isSearchingBuses = false;
      }
    });
  }

  initPriceRange() {
    if (this.busResults.length > 0) {
      const fares = this.busResults.map(b => b.fare || 0);
      this.defaultMinPrice = Math.min(...fares);
      this.defaultMaxPrice = Math.max(...fares);
    } else {
      this.defaultMinPrice = 500;
      this.defaultMaxPrice = 3000;
    }
    this.filterMinPrice = this.defaultMinPrice;
    this.filterMaxPrice = this.defaultMaxPrice;
  }

  applyFilters() {
    this.busCurrentPage = 1;
  }

  clearAllBusFilters() {
    this.filterBusTypeAC = false;
    this.filterBusTypeNonAC = false;
    this.filterSeatTypeSeater = false;
    this.filterSeatTypeSleeper = false;
    this.filterSeatTypeSeaterCumSleeper = false;
    this.selectedSeatLayouts = [];
    this.filterMinRating = 0;
    this.filterSingleSeatOnly = false;
    this.depBands = { before6am: false, from6to12: false, from12to18: false, after6pm: false };
    this.arrBands = { before6am: false, from6to12: false, from12to18: false, after6pm: false };
    this.selectedPickupPoints = [];
    this.selectedDroppingPoints = [];
    this.selectedAmenities = [];
    this.pickupSearchQuery = '';
    this.droppingSearchQuery = '';
    this.filterMinPrice = this.defaultMinPrice;
    this.filterMaxPrice = this.defaultMaxPrice;
    this.busCurrentPage = 1;
  }

  togglePickupPoint(point: string) {
    const idx = this.selectedPickupPoints.indexOf(point);
    if (idx >= 0) {
      this.selectedPickupPoints.splice(idx, 1);
    } else {
      this.selectedPickupPoints.push(point);
    }
    this.applyFilters();
  }

  toggleDroppingPoint(point: string) {
    const idx = this.selectedDroppingPoints.indexOf(point);
    if (idx >= 0) {
      this.selectedDroppingPoints.splice(idx, 1);
    } else {
      this.selectedDroppingPoints.push(point);
    }
    this.applyFilters();
  }

  toggleAmenity(amenity: string) {
    const idx = this.selectedAmenities.indexOf(amenity);
    if (idx >= 0) {
      this.selectedAmenities.splice(idx, 1);
    } else {
      this.selectedAmenities.push(amenity);
    }
    this.applyFilters();
  }

  toggleSeatLayout(layout: string) {
    const idx = this.selectedSeatLayouts.indexOf(layout);
    if (idx >= 0) {
      this.selectedSeatLayouts.splice(idx, 1);
    } else {
      this.selectedSeatLayouts.push(layout);
    }
    this.applyFilters();
  }

  onRatingFilterChanged(minRating: number) {
    this.filterMinRating = minRating;
    this.applyFilters();
  }

  getBusSeatLayoutName(b: any): string {
    const tid = b.bus?.templateId || b.templateId;
    if (tid) {
      const map: Record<string, string> = {
        '1+1 SEATER': '1 + 1 Seater',
        '2+1 HYBRID_SLEEPER-1': '2 + 1 Hybrid Sleeper-1',
        '2+1 HYBRID_SLEEPER-2': '2 + 1 Hybrid Sleeper-2',
        '2+1 SEATER': '2 + 1 Seater',
        '2+1 SEATER_CUM_SLEEPER': '2 + 1 Seater Cum Sleeper',
        '2+1 SLEEPER': '2 + 1 Sleeper',
        '2+2 SEATER': '2 + 2 Seater',
      };
      const upper = tid.toUpperCase().trim();
      if (map[upper]) return map[upper];
      return tid.replace(/_/g, ' ');
    }
    return b.busType || 'Standard Layout';
  }

  isBusAC(b: any): boolean {
    const fac = (b.bus?.facilityType || b.facilityType || '').toUpperCase();
    if (fac === 'AC') return true;
    if (fac === 'NON_AC') return false;
    if (b.hasAc !== undefined) return !!b.hasAc;
    if (b.bus?.hasAc !== undefined) return !!b.bus.hasAc;
    return /AC/i.test(b.busType || '') && !/Non-AC/i.test(b.busType || '');
  }

  isBusNonAC(b: any): boolean {
    const fac = (b.bus?.facilityType || b.facilityType || '').toUpperCase();
    if (fac === 'NON_AC') return true;
    if (fac === 'AC') return false;
    if (b.hasAc !== undefined) return !b.hasAc;
    if (b.bus?.hasAc !== undefined) return !b.bus.hasAc;
    return /Non-AC/i.test(b.busType || '');
  }

  isBusSeater(b: any): boolean {
    const type = b.busType || b.bus?.busType || '';
    return /Seater/i.test(type) && !/Sleeper/i.test(type);
  }

  isBusSleeper(b: any): boolean {
    const type = b.busType || b.bus?.busType || '';
    return /Sleeper/i.test(type) && !/Seater/i.test(type);
  }

  isBusSeaterCumSleeper(b: any): boolean {
    const type = b.busType || b.bus?.busType || '';
    const template = b.bus?.templateId || b.templateId || '';
    return /Seater.*Sleeper/i.test(type) || /Hybrid/i.test(type) || /Hybrid/i.test(template) || /SEATER_CUM_SLEEPER/i.test(template);
  }

  getBusAmenities(b: any): string[] {
    const raw = b.bus?.amenities || b.amenities;
    if (Array.isArray(raw)) {
      return raw.map((s: any) => String(s).trim()).filter(Boolean);
    }
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return raw.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    const fleet = this.busFleetMap.get(b.busId);
    if (fleet && fleet.amenities) {
      return fleet.amenities.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    return [];
  }

  getAmenityIcon(amenityName: string): string {
    const found = this.amenityDefinitions.find(a => a.name.toLowerCase() === amenityName.toLowerCase());
    return found ? found.icon : 'fa-solid fa-circle-check';
  }

  getAmenityCount(amenityName: string): number {
    return this.busResults.filter(b => this.getBusAmenities(b).includes(amenityName)).length;
  }

  getBusThumbnail(b: any): string {
    if (b.thumbnail) return b.thumbnail;
    const busPhotos = [
      'assets/images/bus-operator-card.png',
      'assets/images/travel-easy-bus.png',
      'assets/images/volvo9600sx.jpg'
    ];
    return busPhotos[(b.id || 0) % busPhotos.length];
  }

  getBusRating(b: any): { rating: number; reviews: number } {
    const base = 4.2 + ((b.id * 7) % 7) * 0.1;
    const rating = Math.min(4.9, Math.round(base * 10) / 10);
    const reviews = 45 + ((b.id * 19) % 210);
    return { rating, reviews };
  }

  timeToMinutes(timeStr: string): number {
    if (!timeStr) return 0;
    const parts = timeStr.trim().split(':');
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    return h * 60 + m;
  }

  getJourneyDuration(b: any): { durationText: string; isNextDay: boolean } {
    if (!b.departureTime || !b.arrivalTime) {
      return { durationText: 'Direct', isNextDay: false };
    }
    const depMins = this.timeToMinutes(b.departureTime);
    const arrMins = this.timeToMinutes(b.arrivalTime);
    let diff = arrMins - depMins;
    let isNextDay = false;
    if (diff < 0) {
      diff += 24 * 60;
      isNextDay = true;
    }
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    const durationText = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    return { durationText, isNextDay };
  }

  getDurationMinutes(b: any): number {
    if (!b.departureTime || !b.arrivalTime) return 0;
    const depMins = this.timeToMinutes(b.departureTime);
    const arrMins = this.timeToMinutes(b.arrivalTime);
    let diff = arrMins - depMins;
    if (diff < 0) diff += 24 * 60;
    return diff;
  }

  formatTime12(timeStr: string): string {
    if (!timeStr) return '';
    const parts = timeStr.trim().split(':');
    let h = parseInt(parts[0], 10) || 0;
    const m = parts[1] || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    const hStr = h < 10 ? '0' + h : '' + h;
    return `${hStr}:${m} ${ampm}`;
  }

  extractPointNames(pointsStr: string): string[] {
    if (!pointsStr) return [];
    return pointsStr.split(',').map(s => s.replace(/\s*\([^)]*\)/g, '').trim()).filter(Boolean);
  }

  getFirstPoint(pointsStr: string): { first: string; countRemaining: number } {
    const pts = this.extractPointNames(pointsStr);
    if (pts.length === 0) return { first: 'City Center', countRemaining: 0 };
    return {
      first: pts[0],
      countRemaining: Math.max(0, pts.length - 1)
    };
  }

  private findSavedHotelFavourite(hotelId: number): any {
    const numericId = Number(hotelId);
    if (!Number.isFinite(numericId) || numericId <= 0) return null;
    return this.favouritesList.find(f => {
      if ((f.itemType || '').toUpperCase() !== 'HOTEL') return false;
      if (Number(f.itemId) === numericId) return true;
      const meta = this.parseFavouriteMetadata(f);
      return Number(meta['hotelId']) === numericId;
    }) || null;
  }

  private findSavedBusFavourite(schedule: any): any {
    if (!schedule) return null;
    const schedId = Number(schedule.id);
    const busId = Number(schedule.busId);
    const schedOrigin = (schedule.origin || '').trim().toLowerCase();
    const schedDest = (schedule.destination || '').trim().toLowerCase();
    const schedOperator = (schedule.businessName || schedule.operatorName || '').trim().toLowerCase();

    return this.favouritesList.find(f => {
      const type = (f.itemType || '').toUpperCase();
      if (type !== 'BUS' && type !== 'ROUTE') return false;

      const meta = this.parseFavouriteMetadata(f);
      const favSchedId = Number(f.itemId || meta['scheduleId']);
      if (Number.isFinite(schedId) && schedId > 0 && favSchedId === schedId) {
        return true;
      }

      const route = this.extractBusRouteFromFavourite(f, meta);
      const favOrigin = route.origin.trim().toLowerCase();
      const favDest = route.destination.trim().toLowerCase();
      if (!schedOrigin || !schedDest || favOrigin !== schedOrigin || favDest !== schedDest) {
        return false;
      }

      const favBusId = Number(meta['busId']);
      if (Number.isFinite(busId) && busId > 0 && Number.isFinite(favBusId) && favBusId > 0) {
        return favBusId === busId;
      }

      const favOperator = (meta['operatorName'] || f.title || '').trim().toLowerCase();
      return !!schedOperator && favOperator === schedOperator;
    }) || null;
  }

  private rebuildFavouriteLookups() {
    const hotelSet = new Set<number>();
    const busSet = new Set<number>();

    for (const f of this.favouritesList || []) {
      const type = (f?.itemType || '').toUpperCase();
      const meta = this.parseFavouriteMetadata(f);
      if (type === 'HOTEL') {
        const id = Number(f.itemId || meta['hotelId']);
        if (Number.isFinite(id) && id > 0) {
          hotelSet.add(id);
        }
      } else if (type === 'BUS' || type === 'ROUTE') {
        const id = Number(f.itemId || meta['scheduleId']);
        if (Number.isFinite(id) && id > 0) {
          busSet.add(id);
        }
      }
    }

    for (const b of this.busResults || []) {
      const scheduleId = Number(b?.id);
      if (Number.isFinite(scheduleId) && scheduleId > 0 && this.findSavedBusFavourite(b)) {
        busSet.add(scheduleId);
      }
    }

    this.cachedSavedHotelIds = Array.from(hotelSet);
    this.cachedSavedBusIds = Array.from(busSet);
  }

  isBusSaved(scheduleId: number): boolean {
    return this.cachedSavedBusIds.includes(Number(scheduleId));
  }

  isHotelSaved(id: number): boolean {
    return this.cachedSavedHotelIds.includes(Number(id));
  }

  get savedBusIds(): number[] {
    return this.cachedSavedBusIds;
  }

  onFilterStateChanged(state: any) {
    if (state.filterBusTypeAC !== undefined) this.filterBusTypeAC = state.filterBusTypeAC;
    if (state.filterBusTypeNonAC !== undefined) this.filterBusTypeNonAC = state.filterBusTypeNonAC;
    if (state.filterSeatTypeSeater !== undefined) this.filterSeatTypeSeater = state.filterSeatTypeSeater;
    if (state.filterSeatTypeSleeper !== undefined) this.filterSeatTypeSleeper = state.filterSeatTypeSleeper;
    if (state.filterSeatTypeSeaterCumSleeper !== undefined) this.filterSeatTypeSeaterCumSleeper = state.filterSeatTypeSeaterCumSleeper;
    if (state.filterSingleSeatOnly !== undefined) this.filterSingleSeatOnly = state.filterSingleSeatOnly;
    if (state.depBands) this.depBands = state.depBands;
    if (state.arrBands) this.arrBands = state.arrBands;
    if (state.pickupSearchQuery !== undefined) this.pickupSearchQuery = state.pickupSearchQuery;
    if (state.droppingSearchQuery !== undefined) this.droppingSearchQuery = state.droppingSearchQuery;
    this.applyFilters();
  }

  onFilterPriceChanged(maxPrice: number) {
    this.filterMaxPrice = maxPrice;
    this.applyFilters();
  }

  toggleSeatByNumber(seatNumber: string) {
    const idx = this.selectedSeatNumbers.indexOf(seatNumber);
    if (idx >= 0) {
      this.selectedSeatNumbers.splice(idx, 1);
    } else {
      this.selectedSeatNumbers.push(seatNumber);
    }
  }

  removeSeatByNumber(seatNumber: string) {
    this.selectedSeatNumbers = this.selectedSeatNumbers.filter(s => s !== seatNumber);
  }

  resetSelectedSeats() {
    this.selectedSeatNumbers = [];
  }

  get amenityCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const b of this.busResults) {
      if (Array.isArray(b.amenities)) {
        for (const a of b.amenities) counts[a] = (counts[a] || 0) + 1;
      }
    }
    return counts;
  }

  get availablePickupPoints(): { name: string; count: number }[] {
    const map = new Map<string, number>();
    for (const b of this.busResults) {
      const pts = this.extractPointNames(b.boardingPoints);
      for (const p of pts) {
        map.set(p, (map.get(p) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  get displayedPickupPoints(): { name: string; count: number }[] {
    let list = this.availablePickupPoints;
    if (this.pickupSearchQuery.trim()) {
      const q = this.pickupSearchQuery.trim().toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q));
    }
    return this.showAllPickupPoints ? list : list.slice(0, 5);
  }

  get availableDroppingPoints(): { name: string; count: number }[] {
    const map = new Map<string, number>();
    for (const b of this.busResults) {
      const pts = this.extractPointNames(b.droppingPoints);
      for (const p of pts) {
        map.set(p, (map.get(p) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  get displayedDroppingPoints(): { name: string; count: number }[] {
    let list = this.availableDroppingPoints;
    if (this.droppingSearchQuery.trim()) {
      const q = this.droppingSearchQuery.trim().toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q));
    }
    return this.showAllDroppingPoints ? list : list.slice(0, 5);
  }

  get countBusTypeAC(): number {
    return this.busResults.filter(b => this.isBusAC(b)).length;
  }

  get countBusTypeNonAC(): number {
    return this.busResults.filter(b => this.isBusNonAC(b)).length;
  }

  get countSeatTypeSeater(): number {
    return this.busResults.filter(b => this.isBusSeater(b)).length;
  }

  get countSeatTypeSleeper(): number {
    return this.busResults.filter(b => this.isBusSleeper(b)).length;
  }

  get countSeatTypeSeaterCumSleeper(): number {
    return this.busResults.filter(b => this.isBusSeaterCumSleeper(b)).length;
  }

  get layoutCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const b of this.busResults) {
      const layout = this.getBusSeatLayoutName(b);
      counts[layout] = (counts[layout] || 0) + 1;
    }
    return counts;
  }

  get countRating45(): number {
    return this.busResults.filter(b => Number(b.reviewCount || 0) > 0 && Number(b.rating || 0) >= 4.5).length;
  }

  get countRating40(): number {
    return this.busResults.filter(b => Number(b.reviewCount || 0) > 0 && Number(b.rating || 0) >= 4.0).length;
  }

  get countRating35(): number {
    return this.busResults.filter(b => Number(b.reviewCount || 0) > 0 && Number(b.rating || 0) >= 3.5).length;
  }

  get countDepBefore6am(): number {
    return this.busResults.filter(b => this.timeToMinutes(b.departureTime) < 360).length;
  }

  get countDep6to12(): number {
    return this.busResults.filter(b => {
      const m = this.timeToMinutes(b.departureTime);
      return m >= 360 && m < 720;
    }).length;
  }

  get countDep12to18(): number {
    return this.busResults.filter(b => {
      const m = this.timeToMinutes(b.departureTime);
      return m >= 720 && m < 1080;
    }).length;
  }

  get countDepAfter6pm(): number {
    return this.busResults.filter(b => this.timeToMinutes(b.departureTime) >= 1080).length;
  }

  get countArrBefore6am(): number {
    return this.busResults.filter(b => this.timeToMinutes(b.arrivalTime) < 360).length;
  }

  get countArr6to12(): number {
    return this.busResults.filter(b => {
      const m = this.timeToMinutes(b.arrivalTime);
      return m >= 360 && m < 720;
    }).length;
  }

  get countArr12to18(): number {
    return this.busResults.filter(b => {
      const m = this.timeToMinutes(b.arrivalTime);
      return m >= 720 && m < 1080;
    }).length;
  }

  get countArrAfter6pm(): number {
    return this.busResults.filter(b => this.timeToMinutes(b.arrivalTime) >= 1080).length;
  }

  get hasActiveBusFilters(): boolean {
    return this.filterBusTypeAC ||
      this.filterBusTypeNonAC ||
      this.filterSeatTypeSeater ||
      this.filterSeatTypeSleeper ||
      this.filterSeatTypeSeaterCumSleeper ||
      this.selectedSeatLayouts.length > 0 ||
      this.filterMinRating > 0 ||
      this.filterSingleSeatOnly ||
      Object.values(this.depBands).some(v => v) ||
      Object.values(this.arrBands).some(v => v) ||
      this.selectedPickupPoints.length > 0 ||
      this.selectedDroppingPoints.length > 0 ||
      this.selectedAmenities.length > 0 ||
      this.filterMinPrice > this.defaultMinPrice ||
      this.filterMaxPrice < this.defaultMaxPrice;
  }

  get filteredBusList(): any[] {
    if (!this.busResults || this.busResults.length === 0) return [];

    let list = this.busResults.filter(b => {
      // 1. Bus AC / Non-AC Type
      if (this.filterBusTypeAC && !this.filterBusTypeNonAC) {
        if (!this.isBusAC(b)) return false;
      } else if (this.filterBusTypeNonAC && !this.filterBusTypeAC) {
        if (!this.isBusNonAC(b)) return false;
      }

      // 2. Bus / Seat Type (Seater, Sleeper, Seater Cum Sleeper)
      const hasBusTypeFilter = this.filterSeatTypeSeater || this.filterSeatTypeSleeper || this.filterSeatTypeSeaterCumSleeper;
      if (hasBusTypeFilter) {
        const matches =
          (this.filterSeatTypeSeater && this.isBusSeater(b)) ||
          (this.filterSeatTypeSleeper && this.isBusSleeper(b)) ||
          (this.filterSeatTypeSeaterCumSleeper && this.isBusSeaterCumSleeper(b));
        if (!matches) return false;
      }

      // 3. Seat Layout filter
      if (this.selectedSeatLayouts.length > 0) {
        const layoutName = this.getBusSeatLayoutName(b);
        if (!this.selectedSeatLayouts.includes(layoutName)) return false;
      }

      // 4. Single Seat Only
      if (this.filterSingleSeatOnly) {
        const isSingle = (b.busType && (b.busType.includes('2+1') || b.busType.includes('Single'))) || (b.availableSeats && b.availableSeats > 0);
        if (!isSingle) return false;
      }

      // 5. Rating filter (unrated buses are excluded when a minimum star filter is selected)
      if (this.filterMinRating > 0) {
        if (Number(b.reviewCount || 0) <= 0 || Number(b.rating || 0) < this.filterMinRating) return false;
      }

      // 6. Departure Time
      const anyDepSelected = Object.values(this.depBands).some(v => v);
      if (anyDepSelected) {
        const depMins = this.timeToMinutes(b.departureTime);
        const matches = 
          (this.depBands.before6am && depMins < 360) ||
          (this.depBands.from6to12 && depMins >= 360 && depMins < 720) ||
          (this.depBands.from12to18 && depMins >= 720 && depMins < 1080) ||
          (this.depBands.after6pm && depMins >= 1080);
        if (!matches) return false;
      }

      // 7. Arrival Time
      const anyArrSelected = Object.values(this.arrBands).some(v => v);
      if (anyArrSelected) {
        const arrMins = this.timeToMinutes(b.arrivalTime);
        const matches = 
          (this.arrBands.before6am && arrMins < 360) ||
          (this.arrBands.from6to12 && arrMins >= 360 && arrMins < 720) ||
          (this.arrBands.from12to18 && arrMins >= 720 && arrMins < 1080) ||
          (this.arrBands.after6pm && arrMins >= 1080);
        if (!matches) return false;
      }

      // 8. Pickup Points
      if (this.selectedPickupPoints.length > 0) {
        const busPoints = this.extractPointNames(b.boardingPoints);
        const hasPoint = this.selectedPickupPoints.some(p => busPoints.includes(p));
        if (!hasPoint) return false;
      }

      // 9. Dropping Points
      if (this.selectedDroppingPoints.length > 0) {
        const busPoints = this.extractPointNames(b.droppingPoints);
        const hasPoint = this.selectedDroppingPoints.some(p => busPoints.includes(p));
        if (!hasPoint) return false;
      }

      // 10. Amenities
      if (this.selectedAmenities.length > 0) {
        const busAmen = this.getBusAmenities(b);
        const hasAll = this.selectedAmenities.every(a => busAmen.includes(a));
        if (!hasAll) return false;
      }

      // 11. Price Range
      if (b.fare < this.filterMinPrice || b.fare > this.filterMaxPrice) {
        return false;
      }

      return true;
    });

    // 8 Sorting criteria
    list = [...list].sort((a, b) => {
      if (this.busSortBy === 'depLatest') {
        return (b.departureTime || '').localeCompare(a.departureTime || '');
      } else if (this.busSortBy === 'fareLow') {
        return (a.fare || 0) - (b.fare || 0);
      } else if (this.busSortBy === 'fareHigh') {
        return (b.fare || 0) - (a.fare || 0);
      } else if (this.busSortBy === 'durationShort') {
        return this.getDurationMinutes(a) - this.getDurationMinutes(b);
      } else if (this.busSortBy === 'durationLong') {
        return this.getDurationMinutes(b) - this.getDurationMinutes(a);
      } else if (this.busSortBy === 'ratingHigh') {
        const hasA = Number(a.reviewCount || 0) > 0 && Number(a.rating || 0) > 0;
        const hasB = Number(b.reviewCount || 0) > 0 && Number(b.rating || 0) > 0;
        if (hasA !== hasB) return hasB ? 1 : -1;
        return Number(b.rating || 0) - Number(a.rating || 0);
      } else if (this.busSortBy === 'ratingLow') {
        const hasA = Number(a.reviewCount || 0) > 0 && Number(a.rating || 0) > 0;
        const hasB = Number(b.reviewCount || 0) > 0 && Number(b.rating || 0) > 0;
        if (hasA !== hasB) return hasA ? -1 : 1;
        return Number(a.rating || 0) - Number(b.rating || 0);
      } else {
        // depEarliest
        return (a.departureTime || '').localeCompare(b.departureTime || '');
      }
    });

    return list;
  }

  get totalFilteredBuses(): number {
    return this.filteredBusList.length;
  }

  get totalBusPages(): number {
    return Math.ceil(this.totalFilteredBuses / this.busPageSize) || 1;
  }

  openBusReviewsModal(bus: any) {
    const busId = Number(bus?.busId || bus?.bus?.id || 0);
    const opName = bus?.businessName || bus?.bus?.operatorName || bus?.operatorName || 'Bus Operator';
    const routeText = bus?.origin && bus?.destination ? ` • ${bus.origin} → ${bus.destination}` : '';
    this.busReviewsModalTitle = `${opName}${routeText}`;
    this.selectedBusReviewsBusId = busId > 0 ? busId : null;
    this.selectedBusReviews = [];
    this.busReviewsError = null;
    this.showBusReviewsModal = true;
    this.reloadSelectedBusReviews();
  }

  reloadSelectedBusReviews() {
    if (!this.selectedBusReviewsBusId) {
      this.isLoadingBusReviews = false;
      this.selectedBusReviews = [];
      return;
    }
    this.busReviewsSub?.unsubscribe();
    this.isLoadingBusReviews = true;
    this.busReviewsError = null;

    this.busReviewsSub = this.busService.getBusReviews(this.selectedBusReviewsBusId).subscribe({
      next: (items) => {
        this.isLoadingBusReviews = false;
        this.selectedBusReviews = Array.isArray(items) ? items : [];
      },
      error: () => {
        this.isLoadingBusReviews = false;
        this.selectedBusReviews = [];
        this.busReviewsError = 'Unable to load passenger reviews right now. Please try again.';
      }
    });
  }

  closeBusReviewsModal() {
    this.busReviewsSub?.unsubscribe();
    this.showBusReviewsModal = false;
    this.selectedBusReviewsBusId = null;
    this.selectedBusReviews = [];
    this.busReviewsError = null;
  }

  get pagedBusList(): any[] {
    const start = (this.busCurrentPage - 1) * this.busPageSize;
    return this.filteredBusList.slice(start, start + this.busPageSize);
  }

  getPaginationPages(): number[] {
    const pages: number[] = [];
    for (let i = 1; i <= this.totalBusPages; i++) {
      pages.push(i);
    }
    return pages;
  }

  setBusPage(page: number) {
    if (page >= 1 && page <= this.totalBusPages) {
      this.busCurrentPage = page;
    }
  }

  sortBuses() {
    this.applyFilters();
  }

  returnToBusResults() {
    this.busViewMode = 'results';
    this.selectedSchedule = null;
    this.selectedSeatNumbers = [];
    this.currentTripLayout = null;
    this.clearBusResumeInputs();
  }

  clearBusResumeInputs() {
    this.resumeBusStage = null;
    this.resumeBusFromOrder = null;
    this.resumeBusToOrder = null;
  }

  onBusGuestAuthRequested(event: {
    mode: 'login' | 'register';
    fromOrder: number | null;
    toOrder: number | null;
    boardingPoint: string;
    droppingPoint: string;
  }) {
    if (!this.selectedSchedule) return;

    saveBusBookingResumeState({
      origin: this.busOrigin,
      destination: this.busDestination,
      travelDate: this.busDate,
      scheduleId: this.selectedSchedule.id,
      schedule: this.selectedSchedule,
      selectedSeats: this.selectedSeatNumbers,
      boardingPoint: event.boardingPoint || this.selectedBoardingPoint,
      droppingPoint: event.droppingPoint || this.selectedDroppingPoint,
      fromOrder: event.fromOrder,
      toOrder: event.toOrder,
      targetStage: 2
    });

    const targetPath = event.mode === 'register' ? '/register/traveller' : '/login';
    this.router.navigate([targetPath], {
      queryParams: { returnUrl: '/customer/buses?resumeBusBooking=1' }
    });
  }

  private resumeBusBookingSelection() {
    const resume = loadBusBookingResumeState();
    clearBusBookingResumeState();

    // Clean resume query param from URL without losing active view state
    this.router.navigate(['/customer/buses'], { replaceUrl: true });

    if (!resume || !resume.schedule) {
      return;
    }

    this.activeTab = 'bus';
    this.busOrigin = resume.origin || this.busOrigin;
    this.busDestination = resume.destination || this.busDestination;
    this.busDate = resume.travelDate || this.busDate;
    this.selectedSchedule = resume.schedule;
    this.selectedSeatNumbers = [...resume.selectedSeats];
    this.selectedBoardingPoint = resume.boardingPoint || '';
    this.selectedDroppingPoint = resume.droppingPoint || '';
    this.resumeBusStage = resume.targetStage || 2;
    this.resumeBusFromOrder = resume.fromOrder ?? null;
    this.resumeBusToOrder = resume.toOrder ?? null;
    this.isLoadingSeats = true;
    this.busViewMode = 'seat-selection';

    this.busService.getScheduleLayout(resume.scheduleId, resume.fromOrder, resume.toOrder).subscribe({
      next: (layout) => {
        this.currentTripLayout = layout;
        this.isLoadingSeats = false;
      },
      error: () => {
        this.currentTripLayout = null;
        this.isLoadingSeats = false;
      }
    });

    if (this.busOrigin && this.busDestination && this.busDate) {
      this.busService.searchBuses(this.busOrigin.trim(), this.busDestination.trim(), this.busDate).subscribe({
        next: (res) => {
          this.busResults = res || [];
          this.busesSearched = true;
          this.initPriceRange();
        },
        error: () => {}
      });
    }
  }

  openBusSeatMap(schedule: any) {
    console.log('[DEBUG-SEAT] openBusSeatMap called for schedule:', schedule?.id, schedule?.operatorName);
    this.selectedSchedule = schedule;
    this.selectedSeatNumbers = [];
    this.isLoadingSeats = true;
    this.busViewMode = 'seat-selection';
    this.busService.getScheduleLayout(schedule.id).subscribe({
      next: (layout) => {
        console.log('[DEBUG-SEAT] layout loaded successfully:', layout?.templateName, layout?.decks?.length);
        this.currentTripLayout = layout;
        this.isLoadingSeats = false;
        if (layout?.boardingPoints) {
          const bPoints = layout.boardingPoints.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
          if (bPoints.length > 0) this.selectedBoardingPoint = bPoints[0];
        }
        if (layout?.droppingPoints) {
          const dPoints = layout.droppingPoints.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
          if (dPoints.length > 0) this.selectedDroppingPoint = dPoints[0];
        }
      },
      error: (err) => {
        console.error('[DEBUG-SEAT] layout load error:', err);
        this.currentTripLayout = null;
        this.isLoadingSeats = false;
      }
    });
  }

  onSeatPickerBookingConfirmed(event: any) {
    this.loadMyBookings();
  }

  onSeatPickerProceedToPayment(payload: any) {
    if (!this.currentUser) {
      this.promptGuestSignIn('Please sign in to complete your bus booking and payment.');
      return;
    }
    this.checkoutServiceType = 'BUS';
    this.checkoutServiceId = payload.schedule.id;
    this.checkoutProviderId = payload.schedule.operatorId || payload.schedule.busId || 1;
    const opName = payload.schedule.businessName || payload.schedule.operatorName || 'TravelEasy Partner';
    this.checkoutServiceTitle = `${opName} (${payload.schedule.origin || this.busOrigin} to ${payload.schedule.destination || this.busDestination})`;

    const passList = (payload.passengers || []).map((p: any) => `${p.name} (Seat ${p.seatNumber}, Age: ${p.age}, ${p.gender})`).join('; ');
    this.checkoutDetails = `Seats: ${payload.selectedSeats.join(', ')} | Boarding: ${payload.boardingPoint} | Dropping: ${payload.droppingPoint} | Passengers: ${passList} | Date: ${payload.schedule.travelDate || this.busDate}`;

    this.checkoutAmount = payload.totalAmount;
    this.showCheckoutModal = true;
  }

  toggleSeat(seat: any) {
    if (seat.status !== 'AVAILABLE') return;
    const idx = this.selectedSeatNumbers.indexOf(seat.seatNumber);
    if (idx >= 0) {
      this.selectedSeatNumbers.splice(idx, 1);
    } else {
      this.selectedSeatNumbers.push(seat.seatNumber);
    }
  }

  proceedToBusCheckout(schedule: any) {
    if (!this.currentUser) {
      this.promptGuestSignIn('Please sign in to proceed with bus seat booking checkout.');
      return;
    }
    this.checkoutServiceType = 'BUS';
    this.checkoutServiceId = schedule.id;
    this.checkoutProviderId = schedule.operatorId || schedule.busId || 1;
    const opName2 = schedule.businessName || schedule.operatorName || 'TravelEasy Partner';
    this.checkoutServiceTitle = `${opName2} (${schedule.origin} to ${schedule.destination})`;
    this.checkoutDetails = `Seats: ${this.selectedSeatNumbers.join(', ')} | Journey Date: ${schedule.travelDate || this.busDate}`;
    this.checkoutAmount = this.selectedSeatNumbers.length * schedule.fare;
    this.showCheckoutModal = true;
  }

  get hotelStayNights(): number {
    if (!this.checkInDate || !this.checkOutDate) return 1;
    try {
      const d1 = new Date(this.checkInDate);
      const d2 = new Date(this.checkOutDate);
      const diffMs = d2.getTime() - d1.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 1;
    } catch {
      return 1;
    }
  }

  // --- HOTEL WORKFLOWS ---
  searchQuickHotelCity(city: string) {
    this.hotelCity = city;
    this.onSearchHotels();
  }

  private getNormalizedHotelSearchKey(criteria?: HotelSearchCriteria): string {
    const city = (criteria?.city ?? this.hotelCity ?? '').trim().toLowerCase();
    const checkIn = (criteria?.checkIn ?? this.checkInDate ?? '').trim();
    const checkOut = (criteria?.checkOut ?? this.checkOutDate ?? '').trim();
    const rooms = criteria?.rooms ?? this.hotelRoomsCount ?? 1;
    const adults = criteria?.adults ?? this.hotelAdultsCount ?? 1;
    const children = criteria?.children ?? this.hotelChildrenCount ?? 0;
    return `${city}|${checkIn}|${checkOut}|${rooms}|${adults}|${children}`;
  }

  executeHotelSearchIfChanged(criteria?: HotelSearchCriteria): void {
    const key = this.getNormalizedHotelSearchKey(criteria);
    if (this.isSearchingHotels || (this.hotelsSearched && this.lastSearchedHotelKey === key)) {
      return;
    }
    this.onSearchHotels(criteria);
  }

  onSearchHotels(criteria?: HotelSearchCriteria) {
    if (criteria) {
      this.hotelCity = criteria.city;
      this.checkInDate = criteria.checkIn;
      this.checkOutDate = criteria.checkOut;
      this.hotelRoomsCount = criteria.rooms || 1;
      this.hotelAdultsCount = criteria.adults || 1;
      this.hotelChildrenCount = criteria.children || 0;
    }

    const cityTrimmed = (this.hotelCity || '').trim();
    if (!cityTrimmed) return;

    const currentKey = this.getNormalizedHotelSearchKey();
    this.lastSearchedHotelKey = currentKey;
    const currentRequestId = ++this.hotelSearchRequestId;

    this.isSearchingHotels = true;
    this.hotelSearchError = '';
    this.selectedHotel = null;

    console.debug('[Hotel Search] Initiating search for:', cityTrimmed, this.checkInDate, this.checkOutDate, 'rooms:', this.hotelRoomsCount, 'adults:', this.hotelAdultsCount, 'children:', this.hotelChildrenCount, 'requestId:', currentRequestId);

    const totalGuests = this.hotelAdultsCount + this.hotelChildrenCount;

    this.hotelService.searchHotels(
      cityTrimmed,
      this.checkInDate,
      this.checkOutDate,
      this.hotelRoomsCount,
      totalGuests
    ).pipe(
      timeout(30000),
      finalize(() => {
        if (this.hotelSearchRequestId === currentRequestId) {
          this.isSearchingHotels = false;
        }
      })
    ).subscribe({
      next: (res: HotelPublicDto[]) => {
        if (this.hotelSearchRequestId !== currentRequestId) {
          console.debug('[Hotel Search] Ignoring stale response for requestId:', currentRequestId);
          return;
        }
        console.debug('[Hotel Search] Received response for requestId:', currentRequestId, 'count:', res?.length);
        this.rawHotelResults = res || [];
        this.hotelsSearched = true;
        this.hotelCurrentPage = 1;
        this.initHotelFilters(this.rawHotelResults);
        this.applyHotelFiltersAndSorting();
      },
      error: (err: any) => {
        if (this.hotelSearchRequestId !== currentRequestId) {
          return;
        }
        console.error('[Hotel Search] Search error for requestId:', currentRequestId, err);
        this.rawHotelResults = [];
        this.filteredHotelResults = [];
        this.hotelsSearched = true;
        if (err?.name === 'TimeoutError') {
          this.hotelSearchError = 'The hotel search is taking longer than expected. Please try again.';
        } else {
          this.hotelSearchError = 'Failed to load hotels for ' + cityTrimmed + '. Please try again.';
        }
      }
    });
  }

  initHotelFilters(hotels: HotelPublicDto[]) {
    const validPrices = hotels
      .map(h => h.minPrice)
      .filter((p): p is number => typeof p === 'number' && p > 0);

    if (validPrices.length > 0) {
      const minP = Math.floor(Math.min(...validPrices) / 500) * 500;
      const maxP = Math.ceil(Math.max(...validPrices) / 1000) * 1000;
      this.hotelMinPriceLimit = minP > 0 ? minP : 1000;
      this.hotelMaxPriceLimit = maxP > this.hotelMinPriceLimit ? maxP : (this.hotelMinPriceLimit + 5000);
    } else {
      this.hotelMinPriceLimit = 1000;
      this.hotelMaxPriceLimit = 10000;
    }
    this.hotelMinPriceSelected = this.hotelMinPriceLimit;
    this.hotelMaxPriceSelected = this.hotelMaxPriceLimit;

    // Derive property types with counts
    const propertyTypeCounts = new Map<string, number>();
    const standardTypes = ['Hotel', 'Resort', 'Guest House', 'Apartment / Serviced Stay'];
    standardTypes.forEach(t => propertyTypeCounts.set(t, 0));

    hotels.forEach(h => {
      const pType = h.propertyType ? this.normalizePropertyType(h.propertyType) : 'Hotel';
      propertyTypeCounts.set(pType, (propertyTypeCounts.get(pType) || 0) + 1);
    });

    this.hotelAvailablePropertyTypes = Array.from(propertyTypeCounts.entries())
      .map(([type, count]) => ({ type, label: type, count }))
      .filter(item => item.count > 0 || standardTypes.includes(item.type));

    // Derive amenities with counts
    const standardAmenities: { key: string; label: string }[] = [
      { key: 'Free Wi-Fi', label: 'Free Wi-Fi' },
      { key: 'Breakfast Included', label: 'Breakfast Included' },
      { key: 'Swimming Pool', label: 'Swimming Pool' },
      { key: 'Parking', label: 'Parking' },
      { key: 'Restaurant', label: 'Restaurant' },
      { key: 'Spa', label: 'Spa' },
      { key: 'Gym', label: 'Gym' }
    ];

    const amenityCounts = new Map<string, number>();
    standardAmenities.forEach(a => amenityCounts.set(a.key, 0));

    hotels.forEach(h => {
      const amString = (h.amenities || '').toLowerCase();
      standardAmenities.forEach(a => {
        const searchWord = a.key.toLowerCase().replace('free ', '').replace(' included', '');
        if (amString.includes(searchWord) || (a.key === 'Free Wi-Fi' && (amString.includes('wifi') || amString.includes('wi-fi')))) {
          amenityCounts.set(a.key, (amenityCounts.get(a.key) || 0) + 1);
        }
      });
    });

    this.hotelAvailableAmenities = standardAmenities.map(a => ({
      key: a.key,
      label: a.label,
      count: amenityCounts.get(a.key) || 0
    }));

    this.hotelSelectedPropertyTypes = [];
    this.hotelSelectedAmenities = [];
    this.hotelFilterMinRating = 0;
  }

  get hotelCountRating45(): number {
    return this.rawHotelResults.filter(h => Number(h.reviewCount || 0) > 0 && Number(h.guestRating || 0) >= 4.5).length;
  }

  get hotelCountRating40(): number {
    return this.rawHotelResults.filter(h => Number(h.reviewCount || 0) > 0 && Number(h.guestRating || 0) >= 4.0).length;
  }

  get hotelCountRating35(): number {
    return this.rawHotelResults.filter(h => Number(h.reviewCount || 0) > 0 && Number(h.guestRating || 0) >= 3.5).length;
  }

  normalizePropertyType(raw: string): string {
    const r = (raw || '').trim().toUpperCase();
    if (r === 'HOTEL') return 'Hotel';
    if (r === 'RESORT') return 'Resort';
    if (r === 'GUEST_HOUSE' || r === 'GUESTHOUSE') return 'Guest House';
    if (r === 'APARTMENT' || r === 'SERVICED_APARTMENT' || r.includes('APARTMENT')) return 'Apartment / Serviced Stay';
    if (r === 'VILLA') return 'Resort';
    return (raw || '').charAt(0).toUpperCase() + (raw || '').slice(1).toLowerCase();
  }

  applyHotelFiltersAndSorting() {
    let list = [...this.rawHotelResults];

    // Filter by price (only filter out hotels with known price exceeding the maximum)
    list = list.filter(h => {
      if (typeof h.minPrice === 'number' && h.minPrice > 0) {
        return h.minPrice <= this.hotelMaxPriceSelected && h.minPrice >= this.hotelMinPriceSelected;
      }
      return true; // Keep hotels with unavailable price visible
    });

    // Filter by property types (if any selected)
    if (this.hotelSelectedPropertyTypes.length > 0) {
      list = list.filter(h => {
        const pType = h.propertyType ? this.normalizePropertyType(h.propertyType) : 'Hotel';
        return this.hotelSelectedPropertyTypes.includes(pType);
      });
    }

    // Filter by amenities (AND condition: hotel must contain all selected amenities)
    if (this.hotelSelectedAmenities.length > 0) {
      list = list.filter(h => {
        const amString = (h.amenities || '').toLowerCase();
        return this.hotelSelectedAmenities.every(a => {
          const searchWord = a.toLowerCase().replace('free ', '').replace(' included', '');
          return amString.includes(searchWord) || (a === 'Free Wi-Fi' && (amString.includes('wifi') || amString.includes('wi-fi')));
        });
      });
    }

    // Filter by minimum verified guest rating
    if (this.hotelFilterMinRating > 0) {
      list = list.filter(h => Number(h.reviewCount || 0) > 0 && Number(h.guestRating || 0) >= this.hotelFilterMinRating);
    }

    // Sorting
    if (this.hotelSortBy === 'price_asc' || this.hotelSortBy === 'priceLow') {
      list.sort((a, b) => {
        const pA = typeof a.minPrice === 'number' && a.minPrice > 0 ? a.minPrice : Number.MAX_SAFE_INTEGER;
        const pB = typeof b.minPrice === 'number' && b.minPrice > 0 ? b.minPrice : Number.MAX_SAFE_INTEGER;
        return pA - pB;
      });
    } else if (this.hotelSortBy === 'price_desc' || this.hotelSortBy === 'priceHigh') {
      list.sort((a, b) => {
        const pA = typeof a.minPrice === 'number' && a.minPrice > 0 ? a.minPrice : -1;
        const pB = typeof b.minPrice === 'number' && b.minPrice > 0 ? b.minPrice : -1;
        return pB - pA;
      });
    } else if (this.hotelSortBy === 'rating_desc') {
      list.sort((a, b) => {
        const hasA = Number(a.reviewCount || 0) > 0 && Number(a.guestRating || 0) > 0;
        const hasB = Number(b.reviewCount || 0) > 0 && Number(b.guestRating || 0) > 0;
        if (hasA !== hasB) return hasB ? 1 : -1;
        const diff = Number(b.guestRating || 0) - Number(a.guestRating || 0);
        if (diff !== 0) return diff;
        return (typeof a.minPrice === 'number' ? a.minPrice : Number.MAX_SAFE_INTEGER)
          - (typeof b.minPrice === 'number' ? b.minPrice : Number.MAX_SAFE_INTEGER);
      });
    } else if (this.hotelSortBy === 'rating_asc') {
      list.sort((a, b) => {
        const hasA = Number(a.reviewCount || 0) > 0 && Number(a.guestRating || 0) > 0;
        const hasB = Number(b.reviewCount || 0) > 0 && Number(b.guestRating || 0) > 0;
        if (hasA !== hasB) return hasA ? -1 : 1;
        const diff = Number(a.guestRating || 0) - Number(b.guestRating || 0);
        if (diff !== 0) return diff;
        return (typeof a.minPrice === 'number' ? a.minPrice : Number.MAX_SAFE_INTEGER)
          - (typeof b.minPrice === 'number' ? b.minPrice : Number.MAX_SAFE_INTEGER);
      });
    } else if (this.hotelSortBy === 'name_asc') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (this.hotelSortBy === 'name_desc') {
      list.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }

    this.filteredHotelResults = list;
    this.hotelResults = list;
  }

  onHotelPriceChange(range: { min: number; max: number }) {
    this.hotelMinPriceSelected = range.min;
    this.hotelMaxPriceSelected = range.max;
    this.hotelCurrentPage = 1;
    this.applyHotelFiltersAndSorting();
  }

  onHotelPropertyTypeChange(types: string[]) {
    this.hotelSelectedPropertyTypes = types;
    this.hotelCurrentPage = 1;
    this.applyHotelFiltersAndSorting();
  }

  onHotelAmenityChange(amenities: string[]) {
    this.hotelSelectedAmenities = amenities;
    this.hotelCurrentPage = 1;
    this.applyHotelFiltersAndSorting();
  }

  onHotelRatingChange(minRating: number) {
    this.hotelFilterMinRating = minRating;
    this.hotelCurrentPage = 1;
    this.applyHotelFiltersAndSorting();
  }

  onHotelClearAllFilters() {
    this.hotelMinPriceSelected = this.hotelMinPriceLimit;
    this.hotelMaxPriceSelected = this.hotelMaxPriceLimit;
    this.hotelSelectedPropertyTypes = [];
    this.hotelSelectedAmenities = [];
    this.hotelFilterMinRating = 0;
    this.hotelCurrentPage = 1;
    this.applyHotelFiltersAndSorting();
  }

  onHotelSortChange(newSort: string) {
    this.hotelSortBy = newSort;
    this.hotelCurrentPage = 1;
    this.applyHotelFiltersAndSorting();
  }

  toggleHotelFavourite(hotel: HotelPublicDto) {
    if (!hotel) return;
    const existing = this.findSavedHotelFavourite(hotel.id);
    if (existing?.id) {
      this.removeFavourite(existing.id, `Removed ${hotel.name || 'hotel'} from saved items.`);
    } else {
      this.saveHotelToFavourites(hotel);
    }
  }

  onViewHotelRooms(hotel: HotelPublicDto) {
    this.selectedHotel = hotel;
    this.selectedHotelId = hotel.id;
    this.hotelBookingStage = 'details';
    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        hotelId: hotel.id,
        city: this.hotelCity,
        checkIn: this.checkInDate,
        checkOut: this.checkOutDate,
        rooms: this.hotelRoomsCount,
        adults: this.hotelAdultsCount,
        children: this.hotelChildrenCount
      },
      queryParamsHandling: 'merge'
    });
  }

  clearSelectedHotel() {
    this.selectedHotelId = null;
    this.selectedHotel = null;
    this.hotelBookingStage = 'search';
    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        hotelId: null,
        city: this.hotelCity,
        checkIn: this.checkInDate,
        checkOut: this.checkOutDate,
        rooms: this.hotelRoomsCount,
        adults: this.hotelAdultsCount,
        children: this.hotelChildrenCount
      },
      queryParamsHandling: 'merge'
    });
  }

  onHotelDetailsSearchModified(criteria: HotelSearchCriteria) {
    if (criteria.city) this.hotelCity = criteria.city;
    if (criteria.checkIn) this.checkInDate = criteria.checkIn;
    if (criteria.checkOut) this.checkOutDate = criteria.checkOut;
    if (criteria.rooms) this.hotelRoomsCount = criteria.rooms;
    if (criteria.adults) this.hotelAdultsCount = criteria.adults;
    if (criteria.children !== undefined) this.hotelChildrenCount = criteria.children;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        city: this.hotelCity,
        checkIn: this.checkInDate,
        checkOut: this.checkOutDate,
        rooms: this.hotelRoomsCount,
        adults: this.hotelAdultsCount,
        children: this.hotelChildrenCount
      },
      queryParamsHandling: 'merge'
    });
  }

  onProceedToGuestAllocation(summary: HotelStaySummary) {
    this.guestAllocationSummary = summary;
    this.selectedHotelId = summary.hotelId;
    this.hotelBookingStage = 'guests';
    saveStaySummaryToSession(summary);

    this.router.navigate(['/customer/hotels', summary.hotelId, 'guest-allocation'], {
      queryParams: {
        city: summary.city || this.hotelCity,
        checkIn: summary.checkIn || this.checkInDate,
        checkOut: summary.checkOut || this.checkOutDate,
        rooms: summary.requestedRooms || this.hotelRoomsCount,
        adults: summary.adults || this.hotelAdultsCount,
        children: summary.children ?? this.hotelChildrenCount
      }
    });
  }

  onBackFromGuestAllocation() {
    const summary = this.guestAllocationSummary || loadStaySummaryFromSession();
    const targetHotelId = summary?.hotelId || this.selectedHotelId;
    if (!targetHotelId) {
      this.hotelBookingStage = 'search';
      this.router.navigate(['/customer/hotels']);
      return;
    }

    this.selectedHotelId = targetHotelId;
    this.hotelBookingStage = 'details';
    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        hotelId: targetHotelId,
        city: summary?.city || this.hotelCity,
        checkIn: summary?.checkIn || this.checkInDate,
        checkOut: summary?.checkOut || this.checkOutDate,
        rooms: summary?.requestedRooms || this.hotelRoomsCount,
        adults: summary?.adults || this.hotelAdultsCount,
        children: summary?.children ?? this.hotelChildrenCount
      }
    });
  }

  onProceedToReservationReview(event: { staySummary: HotelStaySummary; rooms: PhysicalRoomAllocation[] }) {
    this.guestAllocationSummary = event.staySummary;
    this.validatedGuestRooms = event.rooms;
    this.selectedHotelId = event.staySummary.hotelId;
    this.hotelBookingStage = 'review-entry';

    this.router.navigate(['/customer/hotels', event.staySummary.hotelId, 'reservation-review'], {
      queryParams: {
        city: event.staySummary.city || this.hotelCity,
        checkIn: event.staySummary.checkIn || this.checkInDate,
        checkOut: event.staySummary.checkOut || this.checkOutDate,
        rooms: event.staySummary.requestedRooms || this.hotelRoomsCount,
        adults: event.staySummary.adults || this.hotelAdultsCount,
        children: event.staySummary.children ?? this.hotelChildrenCount
      }
    });
  }

  onBackFromReviewEntry() {
    const summary = this.guestAllocationSummary || loadStaySummaryFromSession();
    const targetHotelId = summary?.hotelId || this.selectedHotelId;
    if (!targetHotelId) {
      this.hotelBookingStage = 'search';
      this.router.navigate(['/customer/hotels']);
      return;
    }

    // If no stay/room selection exists at all (e.g., direct navigation without Stage 2 summary),
    // recover directly back to hotel details room selection instead of chaining through an empty Stage 3 screen.
    if (!summary || !Array.isArray(summary.selectedItems) || summary.selectedItems.length === 0) {
      this.selectedHotelId = targetHotelId;
      this.hotelBookingStage = 'details';
      this.router.navigate(['/customer/hotels'], {
        queryParams: {
          hotelId: targetHotelId,
          city: this.hotelCity,
          checkIn: this.checkInDate,
          checkOut: this.checkOutDate,
          rooms: this.hotelRoomsCount,
          adults: this.hotelAdultsCount,
          children: this.hotelChildrenCount
        }
      });
      return;
    }

    this.selectedHotelId = targetHotelId;
    this.hotelBookingStage = 'guests';
    this.router.navigate(['/customer/hotels', targetHotelId, 'guest-allocation'], {
      queryParams: {
        city: summary.city || this.hotelCity,
        checkIn: summary.checkIn || this.checkInDate,
        checkOut: summary.checkOut || this.checkOutDate,
        rooms: summary.requestedRooms || this.hotelRoomsCount,
        adults: summary.adults || this.hotelAdultsCount,
        children: summary.children ?? this.hotelChildrenCount
      }
    });
  }

  onProceedToHotelPayment(event: {
    staySummary: HotelStaySummary;
    rooms: PhysicalRoomAllocation[];
    primaryGuest: PrimaryGuestDtoPayload;
    summaryMetrics: ReservationReviewSummaryMetrics;
  }) {
    this.guestAllocationSummary = event.staySummary;
    this.validatedGuestRooms = event.rooms;
    this.validatedPrimaryGuest = event.primaryGuest;
    this.validatedReviewSummaryMetrics = event.summaryMetrics;
    this.selectedHotelId = event.staySummary.hotelId;
    this.hotelPaymentInitiationToken += 1;
    this.hotelBookingStage = 'payment-entry';

    this.router.navigate(['/customer/hotels', event.staySummary.hotelId, 'payment'], {
      queryParams: {
        city: event.staySummary.city || this.hotelCity,
        checkIn: event.staySummary.checkIn || this.checkInDate,
        checkOut: event.staySummary.checkOut || this.checkOutDate,
        rooms: event.staySummary.requestedRooms || this.hotelRoomsCount,
        adults: event.staySummary.adults || this.hotelAdultsCount,
        children: event.staySummary.children ?? this.hotelChildrenCount
      }
    });
  }

  onHotelReservationConfirmed() {
    this.loadMyBookings();
    this.loadDashboardData();
  }

  onHotelPaymentViewMyBookings() {
    this.loadMyBookings();
    this.switchTab('my-bookings');
  }

  onHotelPaymentBackToSearch() {
    const summary = this.guestAllocationSummary || loadStaySummaryFromSession();
    this.selectedHotelId = null;
    this.hotelBookingStage = 'search';
    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        city: summary?.city || this.hotelCity,
        checkIn: summary?.checkIn || this.checkInDate,
        checkOut: summary?.checkOut || this.checkOutDate,
        rooms: summary?.requestedRooms || this.hotelRoomsCount,
        adults: summary?.adults || this.hotelAdultsCount,
        children: summary?.children ?? this.hotelChildrenCount
      }
    });
  }

  onHotelPaymentBackToDetails(hotelId: number) {
    const summary = this.guestAllocationSummary || loadStaySummaryFromSession();
    this.selectedHotelId = hotelId;
    this.hotelBookingStage = 'details';
    this.router.navigate(['/customer/hotels'], {
      queryParams: {
        hotelId,
        city: summary?.city || this.hotelCity,
        checkIn: summary?.checkIn || this.checkInDate,
        checkOut: summary?.checkOut || this.checkOutDate,
        rooms: summary?.requestedRooms || this.hotelRoomsCount,
        adults: summary?.adults || this.hotelAdultsCount,
        children: summary?.children ?? this.hotelChildrenCount
      }
    });
  }

  onBackFromPaymentEntry() {
    const summary = this.guestAllocationSummary || loadStaySummaryFromSession();
    const targetHotelId = summary?.hotelId || this.selectedHotelId;
    if (!targetHotelId) {
      this.hotelBookingStage = 'search';
      this.router.navigate(['/customer/hotels']);
      return;
    }

    this.selectedHotelId = targetHotelId;
    this.hotelBookingStage = 'review-entry';
    this.router.navigate(['/customer/hotels', targetHotelId, 'reservation-review'], {
      queryParams: {
        city: summary?.city || this.hotelCity,
        checkIn: summary?.checkIn || this.checkInDate,
        checkOut: summary?.checkOut || this.checkOutDate,
        rooms: summary?.requestedRooms || this.hotelRoomsCount,
        adults: summary?.adults || this.hotelAdultsCount,
        children: summary?.children ?? this.hotelChildrenCount
      }
    });
  }

  formatGuestGender(gender: any): string {
    return formatGenderLabel(gender);
  }

  private syncHotelAndTabFromUrl(rawUrl: string): void {
    const [pathPart, queryPart] = rawUrl.split('#')[0].split('?');
    const searchParams = new URLSearchParams(queryPart || '');

    if (pathPart.includes('/destinations/')) {
      const slug = pathPart.split('/destinations/')[1];
      this.selectDestinationBySlug(slug);
      return;
    }

    if (pathPart.endsWith('/buses')) {
      this.activeTab = 'bus';
      return;
    }
    if (pathPart.endsWith('/bookings')) {
      this.activeTab = 'my-bookings';
      return;
    }
    if (pathPart.endsWith('/favourites')) {
      this.activeTab = 'favourites';
      return;
    }
    if (pathPart.endsWith('/profile')) {
      this.activeTab = 'profile';
      return;
    }
    if (pathPart.endsWith('/settings')) {
      this.activeTab = 'settings';
      return;
    }
    if (pathPart.endsWith('/support')) {
      this.activeTab = 'support';
      return;
    }

    const tabParam = searchParams.get('tab');
    if (!pathPart.includes('/hotels')) {
      if (tabParam === 'bus') {
        this.activeTab = 'bus';
        return;
      }
      if (tabParam === 'hotel') {
        this.activeTab = 'hotel';
        this.selectedHotelId = null;
        this.hotelBookingStage = 'search';
        return;
      }
      if (tabParam === 'support' || tabParam === 'my-bookings' || tabParam === 'favourites' || tabParam === 'profile' || tabParam === 'settings') {
        this.activeTab = tabParam;
        return;
      }
      this.activeTab = 'dashboard';
      return;
    }

    this.activeTab = 'hotel';
    const guestRouteMatch = pathPart.match(/\/hotels\/(\d+)\/guest-allocation\/?$/);
    const reviewRouteMatch = pathPart.match(/\/hotels\/(\d+)\/reservation-review\/?$/);
    const paymentRouteMatch = pathPart.match(/\/hotels\/(\d+)\/payment\/?$/);
    const detailsPathMatch = pathPart.match(/\/hotels\/(\d+)\/?$/);

    if (guestRouteMatch || pathPart.endsWith('/hotels/guest-allocation')) {
      this.hotelBookingStage = 'guests';
      const routeId = guestRouteMatch ? parseInt(guestRouteMatch[1], 10) : NaN;
      if (!isNaN(routeId) && routeId > 0) {
        this.selectedHotelId = routeId;
      }
      const storedSummary = loadStaySummaryFromSession();
      if (!this.guestAllocationSummary || (!isNaN(routeId) && this.guestAllocationSummary.hotelId !== routeId)) {
        this.guestAllocationSummary = storedSummary;
      }
      return;
    }

    if (paymentRouteMatch) {
      this.hotelBookingStage = 'payment-entry';
      const routeId = parseInt(paymentRouteMatch[1], 10);
      if (!isNaN(routeId) && routeId > 0) {
        this.selectedHotelId = routeId;
      }
      const savedReview = loadReservationReviewState(this.guestAllocationSummary, undefined, this.currentUser?.id ?? null);
      const savedAlloc = loadGuestAllocationState();
      const resolvedSummary = savedReview?.staySummary || savedAlloc?.staySummary || this.guestAllocationSummary || null;
      if (resolvedSummary && (!routeId || resolvedSummary.hotelId === routeId)) {
        this.guestAllocationSummary = resolvedSummary;
        const roomStates = savedReview?.rooms || savedAlloc?.rooms || null;
        if (roomStates) {
          this.validatedGuestRooms = buildPhysicalRoomsFromStaySummary(
            resolvedSummary,
            roomStates,
            savedAlloc?.activeExpandedRoomKey ?? null
          );
        }
      }
      if (savedReview?.primaryGuestPayload) {
        this.validatedPrimaryGuest = savedReview.primaryGuestPayload;
      }
      if (savedReview?.summaryMetrics) {
        this.validatedReviewSummaryMetrics = savedReview.summaryMetrics;
      }
      return;
    }

    if (reviewRouteMatch || pathPart.endsWith('/hotels/reservation-review')) {
      this.hotelBookingStage = 'review-entry';
      const routeId = reviewRouteMatch ? parseInt(reviewRouteMatch[1], 10) : NaN;
      if (!isNaN(routeId) && routeId > 0) {
        this.selectedHotelId = routeId;
      }
      const saved = loadGuestAllocationState();
      if (saved && (isNaN(routeId) || saved.staySummary.hotelId === routeId)) {
        this.guestAllocationSummary = saved.staySummary;
        this.validatedGuestRooms = buildPhysicalRoomsFromStaySummary(saved.staySummary, saved.rooms, saved.activeExpandedRoomKey);
      }
      return;
    }

    const qHotelId = searchParams.get('hotelId');
    const parsedQueryHotelId = qHotelId ? parseInt(qHotelId, 10) : NaN;
    const parsedPathHotelId = detailsPathMatch ? parseInt(detailsPathMatch[1], 10) : NaN;
    const resolvedHotelId = !isNaN(parsedQueryHotelId) && parsedQueryHotelId > 0
      ? parsedQueryHotelId
      : (!isNaN(parsedPathHotelId) && parsedPathHotelId > 0 ? parsedPathHotelId : null);

    if (resolvedHotelId) {
      this.selectedHotelId = resolvedHotelId;
      this.hotelBookingStage = 'details';
    } else {
      this.selectedHotelId = null;
      this.hotelBookingStage = 'search';
    }
  }

  sortHotels() {
    this.applyHotelFiltersAndSorting();
  }

  getAmenityPills(amenities: string): string[] {
    if (!amenities) return ['WiFi', 'AC'];
    return amenities.split(',').map(s => s.trim());
  }

  viewHotelRooms(hotel: any) {
    this.selectedHotel = hotel;
    this.hotelService.getHotelDetails(hotel.id).subscribe({
      next: (res) => {
        this.hotelRoomTypes = res?.rooms || [];
      },
      error: () => {
        this.hotelRoomTypes = [];
      }
    });
  }

  proceedToHotelCheckout(hotel: any, room: any) {
    if (!this.currentUser) {
      this.promptGuestSignIn('Please sign in to proceed with hotel booking checkout.');
      return;
    }
    this.checkoutServiceType = 'HOTEL';
    this.checkoutServiceId = hotel.id;
    this.checkoutRoomId = room.id;
    this.checkoutProviderId = hotel.managerId || 3;
    this.checkoutServiceTitle = `${hotel.name} (${room.roomTypeName})`;
    this.checkoutDetails = `Check-in: ${this.checkInDate} | Check-out: ${this.checkOutDate}`;
    this.checkoutAmount = room.pricePerNight;
    this.showCheckoutModal = true;
  }

  // --- COORDINATED CHECKOUT WITH RESERVATION & SAGA RECOVERY ---
  submitPayment() {
    if (!this.currentUser) return;
    this.isProcessingCheckout = true;

    if (this.checkoutServiceType === 'BUS') {
      // Step 1: Pre-booking inventory hold in BUS
      this.busService.bookSeats(this.checkoutServiceId, this.selectedSeatNumbers).subscribe({
        next: () => {
          this.executeBookingAndPayment();
        },
        error: (err) => {
          this.isProcessingCheckout = false;
          this.showDashboardNotice('danger', err?.error?.message || 'Selected seat(s) could not be reserved or are no longer available. Please select another seat.', 10000);
          this.openBusSeatMap(this.selectedSchedule);
          this.showCheckoutModal = false;
        }
      });
    } else if (this.checkoutServiceType === 'HOTEL') {
      // Step 1: Pre-booking room inventory hold in HTL
      this.hotelService.reserveRooms(this.checkoutRoomId, 1).subscribe({
        next: () => {
          this.executeBookingAndPayment();
        },
        error: (err) => {
          this.isProcessingCheckout = false;
          this.showDashboardNotice('danger', err?.error?.message || 'Selected room type could not be reserved or is no longer available. Please select another room.', 10000);
          this.showCheckoutModal = false;
        }
      });
    } else {
      this.executeBookingAndPayment();
    }
  }

  private executeBookingAndPayment() {
    const bookingPayload = {
      customerId: this.currentUser?.id,
      customerName: this.currentUser?.fullName,
      customerEmail: this.currentUser?.email,
      serviceType: this.checkoutServiceType,
      serviceId: this.checkoutServiceId,
      providerId: this.checkoutProviderId,
      serviceTitle: this.checkoutServiceTitle,
      totalAmount: this.checkoutAmount,
      detailsJson: this.checkoutDetails
    };

    // Step 2: Create Booking record in BKG
    this.bookingService.createBooking(bookingPayload).subscribe({
      next: (booking) => {
        // Step 3: Process Payment in PAY
        this.bookingService.processPayment({
          bookingRef: booking.bookingRef,
          customerId: this.currentUser?.id,
          amount: this.checkoutAmount,
          paymentMethod: this.paymentMethod
        }).subscribe({
          next: () => {
            // Step 4: Confirm Booking in BKG
            this.bookingService.confirmBooking(booking.id).subscribe({
              next: () => {
                this.isProcessingCheckout = false;
                this.showDashboardNotice('success', `Booking confirmed! Reference: ${booking.bookingRef}`, 10000);
                this.showCheckoutModal = false;
                this.loadDashboardData();
                this.switchTab('my-bookings');
              },
              error: () => {
                this.compensateFailedCheckout(booking.id);
              }
            });
          },
          error: () => {
            this.compensateFailedCheckout(booking.id);
          }
        });
      },
      error: () => {
        this.compensateInventoryHoldOnly();
      }
    });
  }

  private compensateFailedCheckout(bookingId: number) {
    this.isProcessingCheckout = false;
    if (this.checkoutServiceType === 'BUS') {
      this.busService.releaseSeats(this.checkoutServiceId, this.selectedSeatNumbers).subscribe();
    } else if (this.checkoutServiceType === 'HOTEL') {
      this.hotelService.releaseRooms(this.checkoutRoomId, 1).subscribe();
    }
    this.bookingService.cancelBooking(bookingId).subscribe();
    this.showDashboardNotice('danger', 'Payment processing failed. Your reserved seats/rooms have been released.', 10000);
    this.showCheckoutModal = false;
  }

  private compensateInventoryHoldOnly() {
    this.isProcessingCheckout = false;
    if (this.checkoutServiceType === 'BUS') {
      this.busService.releaseSeats(this.checkoutServiceId, this.selectedSeatNumbers).subscribe();
    } else if (this.checkoutServiceType === 'HOTEL') {
      this.hotelService.releaseRooms(this.checkoutRoomId, 1).subscribe();
    }
    this.showDashboardNotice('danger', 'Failed to initiate booking reservation. Inventory hold was released.', 10000);
    this.showCheckoutModal = false;
  }

  // --- MY BOOKINGS ---
  private isVisibleBookingRecord(b: any): boolean {
    if (!b) return false;
    if (b.serviceType === 'HOTEL') {
      return (
        b.status === 'CONFIRMED' ||
        b.status === 'CANCELLED' ||
        b.status === 'COMPLETED' ||
        b.status === 'CHECKED_IN' ||
        b.status === 'CHECKED_OUT' ||
        b.status === 'NO_SHOW'
      );
    }
    return b.status === 'CONFIRMED' || b.status === 'CANCELLED' || b.status === 'COMPLETED';
  }

  private parseLocalIsoDateParts(iso?: string | null): [number, number, number] | null {
    if (!iso) return null;
    const match = String(iso).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return [parseInt(match[1], 10), parseInt(match[2], 10), parseInt(match[3], 10)];
  }

  private extractBusTravelDateIso(b: any): string | null {
    const directCandidates = [b?.travelDate, b?.departureDate, b?.journeyDate, b?.schedule?.travelDate];
    for (const candidate of directCandidates) {
      const parts = this.parseLocalIsoDateParts(candidate);
      if (parts) {
        return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
      }
    }
    const details = typeof b?.detailsJson === 'string' ? b.detailsJson : '';
    if (details) {
      const match = details.match(/(?:Journey\s+Date|Travel\s+Date|(?:^|\|)\s*Date)\s*:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/i);
      if (match) {
        return match[1];
      }
      try {
        const parsedJson = JSON.parse(details);
        const jsonDate = parsedJson?.travelDate || parsedJson?.journeyDate || parsedJson?.date;
        const parts = this.parseLocalIsoDateParts(jsonDate);
        if (parts) {
          return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
        }
      } catch {
        // Ignore non-JSON details string
      }
    }
    return null;
  }

  private extractHotelCheckInDateTime(b: any): Date | null {
    const cachedCheckIn = b?.bookingRef ? this.hotelReservationCache[b.bookingRef]?.checkInDate : null;
    const details = typeof b?.detailsJson === 'string' ? b.detailsJson : '';
    let checkInIso: string | null = null;

    for (const candidate of [cachedCheckIn, b?.checkInDate]) {
      const parts = this.parseLocalIsoDateParts(candidate);
      if (parts) {
        checkInIso = `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
        break;
      }
    }

    if (!checkInIso && details) {
      const detailMatch = details.match(/Check-?in:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/i);
      if (detailMatch) {
        checkInIso = detailMatch[1];
      }
    }

    const dateParts = this.parseLocalIsoDateParts(checkInIso);
    if (!dateParts) return null;

    // Default standard hotel check-in time is 14:00 (2:00 PM) unless explicit check-in time is present
    let hour = 14;
    let minute = 0;
    const explicitTime = b?.checkInTime || (b?.bookingRef ? (this.hotelReservationCache[b.bookingRef] as any)?.checkInTime : null);
    if (typeof explicitTime === 'string') {
      const tMatch = explicitTime.trim().match(/^(\d{1,2}):(\d{2})/);
      if (tMatch) {
        hour = parseInt(tMatch[1], 10);
        minute = parseInt(tMatch[2], 10);
      }
    }

    return new Date(dateParts[0], dateParts[1] - 1, dateParts[2], hour, minute, 0, 0);
  }

  private isUpcomingConfirmedBooking(b: any, now: Date, todayIso: string): boolean {
    if (!b || (b.status || '').toUpperCase() !== 'CONFIRMED') {
      return false;
    }

    const type = (b.serviceType || '').toUpperCase();
    if (type === 'BUS') {
      const travelIso = this.extractBusTravelDateIso(b);
      return travelIso !== null && travelIso >= todayIso;
    }

    if (type === 'HOTEL') {
      const checkInDateTime = this.extractHotelCheckInDateTime(b);
      return checkInDateTime !== null && checkInDateTime.getTime() >= now.getTime();
    }

    return false;
  }

  private getUpcomingBookingSortMs(b: any): number {
    const type = (b?.serviceType || '').toUpperCase();
    if (type === 'BUS') {
      const travelIso = this.extractBusTravelDateIso(b);
      const parts = this.parseLocalIsoDateParts(travelIso);
      return parts ? new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0).getTime() : Number.MAX_SAFE_INTEGER;
    }
    if (type === 'HOTEL') {
      const checkIn = this.extractHotelCheckInDateTime(b);
      return checkIn ? checkIn.getTime() : Number.MAX_SAFE_INTEGER;
    }
    return Number.MAX_SAFE_INTEGER;
  }

  private rebuildOverviewDisplayBookings() {
    const now = new Date();
    const todayIso = this.getTodayLocalIso();
    const activeUpcoming = this.myBookings
      .filter((b: any) => this.isUpcomingConfirmedBooking(b, now, todayIso))
      .sort((a: any, b: any) => this.getUpcomingBookingSortMs(a) - this.getUpcomingBookingSortMs(b));

    if (activeUpcoming.length > 0) {
      this.displayBookings = activeUpcoming.slice(0, 3).map((b: any) => {
        const parsed = this.parseBooking(b);
        const hotelCardTitle = b.serviceType === 'HOTEL'
          ? (this.hotelDetailsCache[b.serviceId]?.hotel?.name || parsed?.displayTitle || b.serviceTitle)
          : (parsed?.displayTitle || b.serviceTitle);
        const formattedDate = parsed?.dateText || (b.bookingDate
          ? new Date(b.bookingDate).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
          : '');
        const summaryParts = [parsed?.displaySubtitle];
        if (parsed?.capacityText) {
          summaryParts.push(parsed.capacityText);
        }
        return {
          serviceType: parsed?.serviceType || b.serviceType,
          title: hotelCardTitle,
          dateString: formattedDate,
          metaString: summaryParts.filter(Boolean).join(' • '),
          status: b.status,
          thumbnail: (parsed?.serviceType || b.serviceType) === 'BUS'
            ? this.resolveBusImageUrl(b.exteriorImageUrl)
            : resolveHotelCoverImageUrl(this.hotelDetailsCache[b.serviceId] || null),
          parsed
        };
      });
    } else {
      this.displayBookings = [];
    }
  }

  openUpcomingBooking(item: any) {
    if (item?.parsed) {
      this.openBookingDetails(item.parsed);
      return;
    }
    this.switchTab('my-bookings');
  }

  private enrichHotelBookings(bookings: any[]) {
    this.hotelBookingsEnrichmentSub?.unsubscribe();
    const hotelBookings = (bookings || []).filter((b: any) => b?.serviceType === 'HOTEL');
    if (hotelBookings.length === 0) {
      return;
    }

    const distinctHotelIds = Array.from(
      new Set(
        hotelBookings
          .map((b: any) => Number(b.serviceId))
          .filter((id: number) => Number.isFinite(id) && id > 0 && !this.hotelDetailsCache[id])
      )
    );

    const distinctBookingRefs = Array.from(
      new Set(
        hotelBookings
          .map((b: any) => (b.bookingRef || '').trim())
          .filter((ref: string) => ref.length > 0 && !this.hotelReservationCache[ref])
      )
    );

    if (distinctHotelIds.length === 0 && distinctBookingRefs.length === 0) {
      return;
    }

    const hotelRequests$ = distinctHotelIds.map(id =>
      this.hotelService.getHotelDetails(id).pipe(
        catchError(() => of(null))
      )
    );
    const reservationRequests$ = distinctBookingRefs.map(ref =>
      this.bookingService.getHotelReservationDetails(ref).pipe(
        catchError(() => of(null))
      )
    );

    this.hotelBookingsEnrichmentSub = forkJoin({
      hotels: hotelRequests$.length > 0 ? forkJoin(hotelRequests$) : of([]),
      reservations: reservationRequests$.length > 0 ? forkJoin(reservationRequests$) : of([])
    }).subscribe(({ hotels, reservations }) => {
      const nextHotelsCache = { ...this.hotelDetailsCache };
      distinctHotelIds.forEach((id, idx) => {
        const dto = hotels[idx];
        if (dto) {
          nextHotelsCache[id] = dto;
        }
      });
      this.hotelDetailsCache = nextHotelsCache;

      const nextResCache = { ...this.hotelReservationCache };
      distinctBookingRefs.forEach((ref, idx) => {
        const dto = reservations[idx];
        if (dto) {
          nextResCache[ref] = dto;
        }
      });
      this.hotelReservationCache = nextResCache;

      this.rebuildOverviewDisplayBookings();

      if (this.showHotelDetailsModal && this.selectedHotelRawBooking) {
        this.syncSelectedHotelModalBindings(this.selectedHotelRawBooking);
      }
    });
  }

  loadMyBookings() {
    if (!this.currentUser) return;
    this.isLoadingBookings = true;
    this.bookingsError = null;
    this.hotelDetailsCache = {};
    this.hotelReservationCache = {};
    this.hotelReviewsCache = {};
    this.hotelPaymentCache = {};

    this.bookingService.getCustomerBookings(this.currentUser.id).subscribe({
      next: (res) => {
        this.isLoadingBookings = false;
        // Authoritative filter: Only confirmed, completed, or cancelled bookings (and active stay lifecycle states for HOTEL).
        // Temporary seat holds and incomplete payment attempts are never presented as bookings.
        this.myBookings = (res || []).filter((b: any) => this.isVisibleBookingRecord(b));
        this.rebuildOverviewDisplayBookings();
        this.rebuildPendingReviewBookings();
        this.enrichHotelBookings(this.myBookings);
        this.loadReviewedBookingRefs();
      },
      error: () => {
        this.isLoadingBookings = false;
        this.bookingsError = 'Unable to fetch your bookings. Please check your connection and try again.';
        this.myBookings = [];
        this.displayBookings = [];
        this.pendingReviewBookings = [];
      }
    });
  }

  get allBookingsCount(): number {
    return this.myBookings.filter(b => this.isVisibleBookingRecord(b)).length;
  }

  get busBookingsCount(): number {
    return this.myBookings.filter(b => b.serviceType === 'BUS' && this.isVisibleBookingRecord(b)).length;
  }

  get hotelBookingsCount(): number {
    return this.myBookings.filter(b => b.serviceType === 'HOTEL' && this.isVisibleBookingRecord(b)).length;
  }

  setBookingCategoryTab(tab: 'ALL' | 'BUS' | 'HOTEL') {
    this.bookingCategoryTab = tab;
    this.bookingCurrentPage = 1;
  }

  toggleNewBookingMenu() {
    this.showNewBookingMenu = !this.showNewBookingMenu;
  }

  openDatePicker(input: HTMLInputElement) {
    if (!input) return;
    input.focus();
    if (typeof (input as any).showPicker === 'function') {
      try {
        (input as any).showPicker();
      } catch {
        // Fallback silently if browser restrictions apply
      }
    }
  }

  onFromDateChange() {
    if (this.bookingToDate && this.bookingFromDate > this.bookingToDate) {
      this.bookingToDate = this.bookingFromDate;
    }
    this.bookingCurrentPage = 1;
  }

  onToDateChange() {
    if (this.bookingFromDate && this.bookingToDate < this.bookingFromDate) {
      this.bookingFromDate = this.bookingToDate;
    }
    this.bookingCurrentPage = 1;
  }

  clearBookingFilters() {
    this.bookingSearchQuery = '';
    this.bookingFromDate = '';
    this.bookingToDate = '';
    this.bookingStatusFilter = 'ALL';
    this.bookingCurrentPage = 1;
  }

  hasActiveBookingFilters(): boolean {
    return (
      this.bookingSearchQuery.trim().length > 0 ||
      this.bookingFromDate.length > 0 ||
      this.bookingToDate.length > 0 ||
      this.bookingStatusFilter !== 'ALL'
    );
  }

  resolveBusImageUrl(img: string | undefined | null): string {
    return resolveImageUrl(img, 'assets/images/travel-easy-bus.png');
  }

  parseBooking(b: any) {
    if (!b) return null;
    if (b.serviceType === 'HOTEL') {
      const hotelDetails = b.serviceId ? this.hotelDetailsCache[b.serviceId] || null : null;
      const reservationDetails = b.bookingRef ? this.hotelReservationCache[b.bookingRef] || null : null;
      return buildHotelBookingCardViewModel(b, hotelDetails, reservationDetails);
    }

    const isBus = b.serviceType === 'BUS';
    let displayTitle = b.serviceTitle || (isBus ? 'Bus Booking' : 'Hotel Booking');
    let displaySubtitle = '';
    let parsedSeatsOrGuests = '';
    let parsedDate = '';
    let parsedTime = '';

    if (isBus) {
      const match = displayTitle.match(/^(.*?)\s*\((.*?)\s+to\s+(.*?)\)$/i);
      let operator = b.operatorBusinessName || '';
      let origin = '';
      let dest = '';
      if (match) {
        if (!operator) operator = match[1].trim();
        origin = match[2].trim();
        dest = match[3].trim();
        displayTitle = `${origin} → ${dest}`;
      } else if (displayTitle.toLowerCase().includes(' to ')) {
        displayTitle = displayTitle.replace(/\s+to\s+/i, ' → ');
      }
      if (!operator) operator = 'TravelEasy Partner';

      // Correction B: Dedicated AC / Non-AC classification from registered Bus
      let acClassification = 'AC';
      const facility = (b.facilityType || b.bus?.facilityType || '').toUpperCase();
      if (facility.includes('NON')) {
        acClassification = 'Non-AC';
      } else if (facility === 'AC') {
        acClassification = 'AC';
      } else if (b.hasAc !== undefined) {
        acClassification = b.hasAc ? 'AC' : 'Non-AC';
      }

      // Correction C: Registered Bus Type (Seater, Sleeper, Seater Cum Sleeper)
      let busType = b.busType || b.bus?.busType || 'Sleeper';
      const upperType = busType.toUpperCase();
      if (upperType.includes('SEATER CUM SLEEPER') || upperType.includes('SEATER / SLEEPER') || upperType.includes('HYBRID')) {
        busType = 'Seater Cum Sleeper';
      } else if (upperType.includes('SEATER')) {
        busType = 'Seater';
      } else if (upperType.includes('SLEEPER')) {
        busType = 'Sleeper';
      }

      displaySubtitle = `${operator} • ${acClassification} ${busType}`;
    } else {
      const match = displayTitle.match(/^(.*?)\s*\((.*?)\)$/);
      if (match) {
        const hotelName = match[1].trim();
        const roomType = match[2].trim();
        displayTitle = hotelName;
        displaySubtitle = `${roomType} • 1 Room`;
      } else {
        displaySubtitle = 'Deluxe Room • 1 Room';
      }
    }

    const busLifecycle = isBus ? evaluateBusBookingLifecycle(b) : null;

    if (b.detailsJson) {
      if (isBus) {
        const seatMatch = b.detailsJson.match(/Seats:\s*([^|]+)/i);
        if (seatMatch) {
          const seats = seatMatch[1].trim().split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
          parsedSeatsOrGuests = seats.length > 1 ? `${seats.length} Seats` : `${seats.length || 1} Seat`;
        }
        const busDateIso = busLifecycle?.travelDateIso;
        if (busDateIso) {
          const parts = this.parseLocalIsoDateParts(busDateIso);
          if (parts) {
            const d = new Date(parts[0], parts[1] - 1, parts[2]);
            parsedDate = d.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
          }
        }
        parsedTime = busLifecycle?.departureTimeDisplay || '';
      } else {
        const checkInMatch = b.detailsJson.match(/Check-in:\s*([^|]+)/i);
        const checkOutMatch = b.detailsJson.match(/Check-out:\s*([^|]+)/i);
        if (checkInMatch && checkOutMatch) {
          try {
            const inDate = new Date(checkInMatch[1].trim());
            const outDate = new Date(checkOutMatch[1].trim());
            if (!isNaN(inDate.getTime()) && !isNaN(outDate.getTime())) {
              const inStr = inDate.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
              const outStr = outDate.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
              parsedDate = `${inStr} — ${outStr}`;
            } else {
              parsedDate = `${checkInMatch[1].trim()} — ${checkOutMatch[1].trim()}`;
            }
          } catch {
            parsedDate = `${checkInMatch[1].trim()} — ${checkOutMatch[1].trim()}`;
          }
        }
        parsedSeatsOrGuests = '2 Guests';
      }
    }

    if (isBus && !parsedDate && busLifecycle?.travelDateIso) {
      const parts = this.parseLocalIsoDateParts(busLifecycle.travelDateIso);
      if (parts) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        parsedDate = d.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
      }
      if (!parsedTime) {
        parsedTime = busLifecycle.departureTimeDisplay || '';
      }
    }

    if (!parsedDate && b.bookingDate) {
      const d = new Date(b.bookingDate);
      parsedDate = !isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '';
    }

    const hotelThumbnails = [
      'assets/images/5-starHotel.jpg',
      'assets/images/gsr_premier.jpg'
    ];
    const extImg = b.exteriorImageUrl || b.bus?.exteriorImageUrl || '';
    const thumb = isBus ? this.resolveBusImageUrl(extImg) : hotelThumbnails[b.id % hotelThumbnails.length];

    const effectiveBusStatus = busLifecycle ? busLifecycle.effectiveStatus : (b.status || 'CONFIRMED').toUpperCase();
    let statusClass = 'badge-status-confirmed';
    let statusDisplay = 'Confirmed';
    if (effectiveBusStatus === 'COMPLETED') {
      statusClass = 'badge-status-completed';
      statusDisplay = 'Completed';
    } else if (effectiveBusStatus === 'CANCELLED') {
      statusClass = 'badge-status-cancelled';
      statusDisplay = 'Cancelled';
    } else if (effectiveBusStatus === 'EXPIRED') {
      statusClass = 'badge-status-expired';
      statusDisplay = 'Expired';
    }

    return {
      raw: b,
      id: b.id,
      bookingRef: b.bookingRef || `TEB${b.id}`,
      serviceType: b.serviceType,
      serviceTitle: b.serviceTitle,
      displayTitle,
      displaySubtitle,
      dateText: parsedDate,
      timeText: parsedTime,
      capacityText: parsedSeatsOrGuests || (isBus ? '1 Seat' : '1 Room'),
      thumbnail: thumb,
      totalAmount: b.totalAmount,
      status: effectiveBusStatus,
      statusBadgeClass: statusClass,
      statusDisplay,
      timeBadge: busLifecycle ? busLifecycle.timeBadge : null,
      isCancellable: busLifecycle ? busLifecycle.isCancellable : false,
      isUpcoming: busLifecycle ? busLifecycle.isUpcoming : false,
      isOngoing: busLifecycle ? busLifecycle.isOngoing : false,
      isCompleted: busLifecycle ? busLifecycle.isCompleted : false,
      isConfirmed: effectiveBusStatus === 'CONFIRMED',
      refundStatus: b.refundStatus,
      refundId: b.refundId,
      refundAmount: b.refundAmount,
      rawBookingDate: b.bookingDate,
      detailsJson: b.detailsJson
    };
  }

  private extractBookingDate(b: any): string | null {
    if (b?.serviceType === 'HOTEL') {
      const cachedCheckIn = b.bookingRef ? this.hotelReservationCache[b.bookingRef]?.checkInDate : null;
      if (cachedCheckIn) return cachedCheckIn.split('T')[0];
      if (b.checkInDate) return String(b.checkInDate).split('T')[0];
    }
    if (b?.serviceType === 'BUS') {
      const busTravelIso = extractBusTravelDateIsoFromBooking(b);
      if (busTravelIso) return busTravelIso;
    }
    if (b.detailsJson) {
      const jMatch = b.detailsJson.match(/(?:Journey\s+Date|Travel\s+Date|(?:^|\|)\s*Date)\s*:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/i);
      if (jMatch) return jMatch[1];
      const cMatch = b.detailsJson.match(/Check-in:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/i);
      if (cMatch) return cMatch[1];
    }
    if (b.bookingDate) {
      return b.bookingDate.split('T')[0];
    }
    return null;
  }

  get filteredBookings(): any[] {
    let list = this.myBookings.filter(b => this.isVisibleBookingRecord(b));

    if (this.bookingCategoryTab === 'BUS') {
      list = list.filter(b => b.serviceType === 'BUS');
    } else if (this.bookingCategoryTab === 'HOTEL') {
      list = list.filter(b => b.serviceType === 'HOTEL');
    }

    if (this.bookingSearchQuery.trim()) {
      const q = this.bookingSearchQuery.trim().toLowerCase();
      list = list.filter(b => {
        const ref = (b.bookingRef || '').toLowerCase();
        const title = (b.serviceTitle || '').toLowerCase();
        const details = (b.detailsJson || '').toLowerCase();
        if (ref.includes(q) || title.includes(q) || details.includes(q)) {
          return true;
        }
        if (b.serviceType === 'HOTEL') {
          const cachedHotel = b.serviceId ? this.hotelDetailsCache[b.serviceId]?.hotel : null;
          const cachedRes = b.bookingRef ? this.hotelReservationCache[b.bookingRef] : null;
          const hName = (cachedHotel?.name || '').toLowerCase();
          const hCity = (cachedHotel?.city || '').toLowerCase();
          const hAddr = (cachedHotel?.address || '').toLowerCase();
          const roomNames = (cachedRes?.allocations || [])
            .map(a => (a?.roomTypeName || '').toLowerCase())
            .join(' ');
          return hName.includes(q) || hCity.includes(q) || hAddr.includes(q) || roomNames.includes(q);
        }
        return false;
      });
    }

    if (this.bookingFromDate) {
      list = list.filter(b => {
        const d = this.extractBookingDate(b);
        return d ? d >= this.bookingFromDate : true;
      });
    }
    if (this.bookingToDate) {
      list = list.filter(b => {
        const d = this.extractBookingDate(b);
        return d ? d <= this.bookingToDate : true;
      });
    }

    let parsedList = list.map(b => this.parseBooking(b));

    if (this.bookingStatusFilter !== 'ALL') {
      if (this.bookingStatusFilter === 'UPCOMING') {
        parsedList = parsedList.filter(p => !!p?.isUpcoming);
      } else if (this.bookingStatusFilter === 'COMPLETED') {
        parsedList = parsedList.filter(p => !!p?.isCompleted);
      } else if (this.bookingStatusFilter === 'CONFIRMED') {
        parsedList = parsedList.filter(p => p?.status === 'CONFIRMED' || p?.status === 'CHECKED_IN');
      } else {
        parsedList = parsedList.filter(p => p?.status === this.bookingStatusFilter);
      }
    }

    return parsedList;
  }

  get totalBookingPages(): number {
    return Math.max(1, Math.ceil(this.filteredBookings.length / this.bookingPageSize));
  }

  get pagedBookings(): any[] {
    const start = (this.bookingCurrentPage - 1) * this.bookingPageSize;
    return this.filteredBookings.slice(start, start + this.bookingPageSize);
  }

  get paginationStartItem(): number {
    if (this.filteredBookings.length === 0) return 0;
    return (this.bookingCurrentPage - 1) * this.bookingPageSize + 1;
  }

  get paginationEndItem(): number {
    return Math.min(this.bookingCurrentPage * this.bookingPageSize, this.filteredBookings.length);
  }

  get paginationPagesList(): number[] {
    const total = this.totalBookingPages;
    const pages: number[] = [];
    for (let i = 1; i <= total; i++) {
      pages.push(i);
    }
    return pages;
  }

  setBookingPage(page: number) {
    if (page >= 1 && page <= this.totalBookingPages) {
      this.bookingCurrentPage = page;
    }
  }

  prevBookingPage() {
    if (this.bookingCurrentPage > 1) {
      this.bookingCurrentPage--;
    }
  }

  nextBookingPage() {
    if (this.bookingCurrentPage < this.totalBookingPages) {
      this.bookingCurrentPage++;
    }
  }

  openBookingDetails(b: any) {
    if (b?.serviceType === 'HOTEL') {
      this.openHotelBookingDetails(b);
      return;
    }
    this.showHotelDetailsModal = false;
    this.selectedBookingDetails = b;
    this.showBookingDetailsModal = true;
  }

  closeBookingDetails() {
    this.showBookingDetailsModal = false;
    this.selectedBookingDetails = null;
  }

  openHotelBookingDetails(cardOrRaw: any) {
    this.hotelModalEnrichmentSub?.unsubscribe();
    const raw = cardOrRaw?.raw || cardOrRaw;
    if (!raw) return;

    this.showBookingDetailsModal = false;
    this.selectedBookingDetails = null;
    this.selectedHotelRawBooking = raw;
    this.hotelModalDetailsError = null;
    this.showHotelDetailsModal = true;
    this.syncSelectedHotelModalBindings(raw);

    const bookingRef = (raw.bookingRef || cardOrRaw?.bookingRef || '').trim();
    const hotelId = Number(raw.serviceId || cardOrRaw?.serviceId || 0);

    const needHotel = hotelId > 0 && !this.hotelDetailsCache[hotelId];
    const needReservation = bookingRef.length > 0 && !this.hotelReservationCache[bookingRef];
    const needPayment = bookingRef.length > 0 && !(bookingRef in this.hotelPaymentCache);
    const needReviews = hotelId > 0 && !(hotelId in this.hotelReviewsCache);

    if (!needHotel && !needReservation && !needPayment && !needReviews) {
      this.isLoadingHotelModalDetails = false;
      return;
    }

    this.isLoadingHotelModalDetails = true;
    let reservationFetchFailed = false;

    this.hotelModalEnrichmentSub = forkJoin({
      hotel: needHotel
        ? this.hotelService.getHotelDetails(hotelId).pipe(catchError(() => of(null)))
        : of(this.hotelDetailsCache[hotelId] || null),
      reservation: needReservation
        ? this.bookingService.getHotelReservationDetails(bookingRef).pipe(
            catchError(() => {
              reservationFetchFailed = true;
              return of(null);
            })
          )
        : of(this.hotelReservationCache[bookingRef] || null),
      payment: needPayment
        ? this.bookingService.getPaymentByBookingRef(bookingRef).pipe(catchError(() => of(null)))
        : of(this.hotelPaymentCache[bookingRef] ?? null),
      reviews: needReviews
        ? this.bookingService.getReviews('HOTEL', hotelId).pipe(catchError(() => of([])))
        : of(this.hotelReviewsCache[hotelId] || [])
    }).subscribe(({ hotel, reservation, payment, reviews }) => {
      if (hotel && hotelId > 0) {
        this.hotelDetailsCache = { ...this.hotelDetailsCache, [hotelId]: hotel };
      }
      if (reservation && bookingRef) {
        this.hotelReservationCache = { ...this.hotelReservationCache, [bookingRef]: reservation };
      }
      if (bookingRef && needPayment) {
        this.hotelPaymentCache = { ...this.hotelPaymentCache, [bookingRef]: payment || null };
      }
      if (hotelId > 0 && needReviews) {
        this.hotelReviewsCache = { ...this.hotelReviewsCache, [hotelId]: Array.isArray(reviews) ? reviews : [] };
      }

      const activeRef = (this.selectedHotelRawBooking?.bookingRef || cardOrRaw?.bookingRef || '').trim();
      if (this.showHotelDetailsModal && activeRef === bookingRef) {
        this.isLoadingHotelModalDetails = false;
        this.hotelModalDetailsError = reservationFetchFailed
          ? 'Detailed room and guest snapshot could not be loaded completely. Showing available reservation summary.'
          : null;
        this.syncSelectedHotelModalBindings(this.selectedHotelRawBooking);
      }
    });
  }

  private syncSelectedHotelModalBindings(raw: any) {
    if (!raw) return;
    const hotelId = Number(raw.serviceId || 0);
    const bookingRef = (raw.bookingRef || '').trim();
    const hotelDetails = hotelId > 0 ? this.hotelDetailsCache[hotelId] || null : null;
    const reservationDetails = bookingRef ? this.hotelReservationCache[bookingRef] || null : null;
    const paymentTx = bookingRef ? this.hotelPaymentCache[bookingRef] ?? null : null;
    const reviews = hotelId > 0 ? this.hotelReviewsCache[hotelId] ?? null : null;

    this.selectedHotelDetailsDto = hotelDetails;
    this.selectedHotelReservationDto = reservationDetails;
    this.selectedHotelPaymentDto = paymentTx;
    this.selectedHotelReviews = reviews;
    this.selectedHotelBookingCard = buildHotelBookingCardViewModel(raw, hotelDetails, reservationDetails);
  }

  closeHotelBookingDetails() {
    this.hotelModalEnrichmentSub?.unsubscribe();
    this.showHotelDetailsModal = false;
    this.isLoadingHotelModalDetails = false;
    this.hotelModalDetailsError = null;
    this.selectedHotelRawBooking = null;
    this.selectedHotelBookingCard = null;
  }

  promptCancelBooking(booking: any) {
    if (booking && booking.isCancellable === false) {
      this.showDashboardNotice('info', 'This booking can no longer be cancelled because its effective travel or check-in window has passed.', 7000);
      return;
    }
    if ((booking?.serviceType || '').toUpperCase() === 'HOTEL') {
      this.openHotelCancellationWorkflow(booking);
      return;
    }
    this.bookingToCancel = booking;
    this.showCancelConfirmModal = true;
  }

  openHotelCancellationWorkflow(booking: any) {
    if (!booking) return;
    const hotelId = Number(booking.serviceId || 0);
    const bookingRef = (booking.bookingRef || '').trim();
    const hotelDetails = hotelId > 0 ? this.hotelDetailsCache[hotelId] || null : null;
    const reservationDetails = bookingRef ? this.hotelReservationCache[bookingRef] || null : null;
    this.selectedHotelCancellationCard = buildHotelBookingCardViewModel(
      booking,
      hotelDetails,
      reservationDetails
    );
    this.showHotelCancellationModal = true;
  }

  closeHotelCancellationModal() {
    this.showHotelCancellationModal = false;
    this.selectedHotelCancellationCard = null;
  }

  onHotelBookingCancellationUpdated(result: HotelCancellationResultViewModel) {
    if (!result) return;
    const targetRef = (result.bookingRef || '').trim();
    const targetId = Number(result.bookingId || 0);

    this.myBookings = (this.myBookings || []).map(entry => {
      const matchesRef = targetRef && (entry?.bookingRef || '').trim() === targetRef;
      const matchesId = targetId > 0 && Number(entry?.id) === targetId;
      if (!matchesRef && !matchesId) {
        return entry;
      }
      return {
        ...entry,
        status: result.bookingStatus,
        refundStatus: result.refund.normalizedStatus,
        refundAmount: result.refundAmount,
        refundId: result.refundId ?? entry.refundId,
        cancellationFee: result.cancellationFee ?? entry.cancellationFee,
        cancellationPolicyTier: result.policyTier?.rawTier ?? entry.cancellationPolicyTier,
        cancellationReason: result.cancellationReason ?? entry.cancellationReason,
        inventoryReleaseStatus: result.inventory.normalizedStatus
      };
    });

    if (this.showHotelDetailsModal && this.selectedHotelRawBooking) {
      const openRef = (this.selectedHotelRawBooking.bookingRef || '').trim();
      if (targetRef && openRef === targetRef) {
        const updatedOpen = this.myBookings.find(b => (b?.bookingRef || '').trim() === targetRef);
        if (updatedOpen) {
          this.selectedHotelRawBooking = updatedOpen;
          this.syncSelectedHotelModalBindings(updatedOpen);
        }
      }
    }

    if (targetRef) {
      this.hotelCancellationRefreshSub?.unsubscribe();
      this.hotelCancellationRefreshSub = forkJoin({
        reservation: this.bookingService
          .getHotelReservationDetails(targetRef)
          .pipe(catchError(() => of(null))),
        payment: this.bookingService
          .getPaymentByBookingRef(targetRef)
          .pipe(catchError(() => of(null)))
      }).subscribe(({ reservation, payment }) => {
        if (reservation) {
          this.hotelReservationCache[targetRef] = reservation;
        }
        if (payment !== undefined) {
          this.hotelPaymentCache[targetRef] = payment;
        }
        if (
          this.showHotelDetailsModal &&
          (this.selectedHotelRawBooking?.bookingRef || '').trim() === targetRef
        ) {
          this.syncSelectedHotelModalBindings(this.selectedHotelRawBooking);
        }
      });
    }
  }

  onHotelCancellationCompletedViewBookings(_result: HotelCancellationResultViewModel | null) {
    this.closeHotelCancellationModal();
    this.loadMyBookings();
  }

  closeCancelConfirmModal() {
    if (this.isCancellingBooking) return;
    this.showCancelConfirmModal = false;
    this.bookingToCancel = null;
  }

  confirmCancellation() {
    if (!this.bookingToCancel) return;
    this.isCancellingBooking = true;
    const bookingId = this.bookingToCancel.id;
    this.bookingService.cancelBooking(bookingId).subscribe({
      next: (res: any) => {
        this.isCancellingBooking = false;
        this.showCancelConfirmModal = false;
        if (this.showBookingDetailsModal && this.selectedBookingDetails?.id === bookingId) {
          this.showBookingDetailsModal = false;
        }
        this.bookingToCancel = null;
        const refundInfo = res?.refund;
        let msg = 'Booking cancelled successfully! Reserved seats have been released.';
        if (refundInfo && (refundInfo.refundId || refundInfo.id)) {
          const rfdId = refundInfo.refundId || refundInfo.id;
          const amt = refundInfo.refundAmount || res?.booking?.totalAmount;
          msg += ` Refund of ₹${amt} processed via Razorpay (Refund ID: ${rfdId}).`;
        } else if (res?.booking?.refundStatus === 'FAILED_RETRYABLE') {
          msg += ' Note: Payment was verified, but gateway refund is temporarily queued and will retry automatically.';
        }
        this.showDashboardNotice('success', msg, 10000);
        this.loadMyBookings();
        this.loadDashboardData();
      },
      error: (err: any) => {
        this.isCancellingBooking = false;
        const errMsg = err?.error?.message || 'Failed to cancel booking. Please try again or contact support.';
        this.showDashboardNotice('danger', errMsg, 10000);
      }
    });
  }

  cancelMyBooking(bookingId: number) {
    const found = this.myBookings.find(b => b.id === bookingId);
    if (found) {
      this.promptCancelBooking(this.parseBooking(found));
    } else {
      this.bookingService.cancelBooking(bookingId).subscribe({
        next: (res: any) => {
          const refundInfo = res?.refund;
          let msg = 'Booking cancelled successfully! Reserved seats have been released.';
          if (refundInfo && (refundInfo.refundId || refundInfo.id)) {
            const rfdId = refundInfo.refundId || refundInfo.id;
            const amt = refundInfo.refundAmount || res?.booking?.totalAmount;
            msg += ` Refund of ₹${amt} processed via Razorpay (Refund ID: ${rfdId}).`;
          }
          this.showDashboardNotice('success', msg, 10000);
          this.loadMyBookings();
          this.loadDashboardData();
        },
        error: (err: any) => {
          const errMsg = err?.error?.message || 'Failed to cancel booking.';
          this.showDashboardNotice('danger', errMsg, 10000);
        }
      });
    }
  }

  get reviewModalHeading(): string {
    if (this.reviewMode === 'PLATFORM') {
      return this.editingReviewId ? 'Edit TravelEasy Feedback' : 'Rate TravelEasy Platform';
    }
    return this.editingReviewId ? 'Edit Your Review' : 'Rate & Review';
  }

  get platformFeedbackReview(): TravellerReviewRecord | null {
    return this.myReviewsList.find(r => (r?.serviceType || '').toUpperCase() === 'PLATFORM') || null;
  }

  getExperienceCategoryLabel(category?: string | null): string {
    const upper = (category || 'OVERALL').toUpperCase();
    const match = this.platformExperienceCategories.find(c => c.value === upper);
    return match ? match.label : 'Overall TravelEasy Experience';
  }

  isBookingRefReviewed(bookingRef?: string | null): boolean {
    const normalized = (bookingRef || '').trim().toUpperCase();
    return !!normalized && this.reviewedBookingRefs.includes(normalized);
  }

  private rebuildPendingReviewBookings() {
    this.pendingReviewBookings = (this.myBookings || [])
      .map(b => this.parseBooking(b))
      .filter(p => !!p && !!p.isCompleted && !this.isBookingRefReviewed(p.bookingRef));
  }

  getReviewRatingLabel(rating: number): string {
    switch (Number(rating)) {
      case 5: return 'Excellent (5/5)';
      case 4: return 'Very Good (4/5)';
      case 3: return 'Good (3/5)';
      case 2: return 'Fair (2/5)';
      case 1: return 'Poor (1/5)';
      default: return '';
    }
  }

  private loadReviewedBookingRefs() {
    if (!this.currentUser?.id) {
      this.reviewedBookingRefs = [];
      this.myReviewsList = [];
      this.rebuildPendingReviewBookings();
      return;
    }
    this.isLoadingMyReviews = true;
    this.bookingService.getMyReviews().pipe(
      catchError(() => of([]))
    ).subscribe((reviews) => {
      this.isLoadingMyReviews = false;
      this.myReviewsList = Array.isArray(reviews) ? reviews : [];
      const refs = new Set<string>();
      for (const r of this.myReviewsList) {
        const ref = (r?.bookingRef || '').trim().toUpperCase();
        if (ref) refs.add(ref);
      }
      this.reviewedBookingRefs = Array.from(refs);
      this.rebuildPendingReviewBookings();
    });
  }

  openPlatformReviewModal() {
    if (!this.currentUser) {
      this.goToLogin();
      return;
    }
    const existing = this.platformFeedbackReview;
    if (existing) {
      this.openEditReviewModal(existing);
      return;
    }
    this.reviewMode = 'PLATFORM';
    this.editingReviewId = null;
    this.reviewBooking = null;
    this.reviewExperienceCategory = 'OVERALL';
    this.reviewRating = 5;
    this.hoverReviewRating = 0;
    this.reviewComment = '';
    this.reviewError = '';
    this.isSubmittingReview = false;
    this.showReviewModal = true;
  }

  openEditReviewModal(review: TravellerReviewRecord) {
    if (!review) return;
    const isPlatform = (review.serviceType || '').toUpperCase() === 'PLATFORM';
    this.reviewMode = isPlatform ? 'PLATFORM' : 'SERVICE';
    this.editingReviewId = review.id;
    this.reviewBooking = isPlatform
      ? null
      : {
          bookingRef: review.bookingRef,
          serviceType: review.serviceType,
          serviceId: review.serviceId,
          serviceTitle: review.serviceTitle || `${review.serviceType} #${review.serviceId}`
        };
    const cat = (review.experienceCategory || 'OVERALL').toUpperCase() as PlatformExperienceCategory;
    this.reviewExperienceCategory = this.platformExperienceCategories.some(c => c.value === cat) ? cat : 'OVERALL';
    this.reviewRating = review.rating || 5;
    this.hoverReviewRating = 0;
    this.reviewComment = review.comment || '';
    this.reviewError = '';
    this.isSubmittingReview = false;
    this.showReviewModal = true;
  }

  openReviewModal(booking: any) {
    const normalizedRef = (booking?.bookingRef || '').trim().toUpperCase();
    if (normalizedRef) {
      const existing = this.myReviewsList.find(r => (r?.bookingRef || '').trim().toUpperCase() === normalizedRef);
      if (existing) {
        this.openEditReviewModal(existing);
        return;
      }
      if (this.reviewedBookingRefs.includes(normalizedRef)) {
        this.showDashboardNotice('info', `You have already submitted a review for booking ${booking.bookingRef}.`, 5000);
        return;
      }
    }
    this.reviewMode = 'SERVICE';
    this.editingReviewId = null;
    this.reviewBooking = booking;
    this.reviewRating = 5;
    this.hoverReviewRating = 0;
    this.reviewComment = '';
    this.reviewError = '';
    this.isSubmittingReview = false;
    this.showReviewModal = true;
  }

  closeReviewModal() {
    if (this.isSubmittingReview) return;
    this.showReviewModal = false;
    this.reviewBooking = null;
    this.editingReviewId = null;
    this.reviewError = '';
  }

  submitReview() {
    if (!this.currentUser || this.isSubmittingReview) return;
    if (this.reviewMode === 'SERVICE' && !this.reviewBooking && !this.editingReviewId) return;

    const trimmedComment = (this.reviewComment || '').trim();
    if (this.reviewRating < 1 || this.reviewRating > 5) {
      this.reviewError = 'Please select a star rating between 1 and 5.';
      return;
    }
    if (!trimmedComment) {
      this.reviewError = 'Please share a brief comment before submitting.';
      return;
    }
    if (trimmedComment.length > 1000) {
      this.reviewError = 'Review feedback must be 1,000 characters or fewer.';
      return;
    }

    this.isSubmittingReview = true;
    this.reviewError = '';

    if (this.editingReviewId != null) {
      const updatePayload: any = {
        rating: this.reviewRating,
        comment: trimmedComment
      };
      if (this.reviewMode === 'PLATFORM') {
        updatePayload.experienceCategory = this.reviewExperienceCategory;
      }
      this.bookingService.updateReview(this.editingReviewId, updatePayload).subscribe({
        next: (updated: TravellerReviewRecord) => {
          this.isSubmittingReview = false;
          if (updated && updated.id) {
            this.myReviewsList = this.myReviewsList.map(r => (r.id === updated.id ? updated : r));
          } else {
            this.loadReviewedBookingRefs();
          }
          this.showReviewModal = false;
          this.reviewBooking = null;
          this.editingReviewId = null;
          this.showDashboardNotice('success', 'Your feedback has been updated.', 5000);
        },
        error: (err) => {
          this.isSubmittingReview = false;
          this.reviewError = err?.error?.message || 'Unable to update your review right now. Please try again.';
        }
      });
      return;
    }

    const reviewPayload = this.reviewMode === 'PLATFORM'
      ? {
          serviceType: 'PLATFORM',
          experienceCategory: this.reviewExperienceCategory,
          rating: this.reviewRating,
          comment: trimmedComment
        }
      : {
          bookingRef: this.reviewBooking.bookingRef,
          serviceType: this.reviewBooking.serviceType,
          serviceId: this.reviewBooking.serviceId,
          serviceTitle: this.reviewBooking.serviceTitle,
          rating: this.reviewRating,
          comment: trimmedComment
        };

    this.bookingService.submitReview(reviewPayload).subscribe({
      next: (created: TravellerReviewRecord) => {
        this.isSubmittingReview = false;
        if (created && created.id) {
          this.myReviewsList = [created, ...this.myReviewsList.filter(r => r.id !== created.id)];
        }
        const normalizedRef = (this.reviewBooking?.bookingRef || created?.bookingRef || '').trim().toUpperCase();
        if (normalizedRef && !this.reviewedBookingRefs.includes(normalizedRef)) {
          this.reviewedBookingRefs = [...this.reviewedBookingRefs, normalizedRef];
        }
        this.rebuildPendingReviewBookings();
        this.showReviewModal = false;
        this.reviewBooking = null;
        this.editingReviewId = null;
        const msg = this.reviewMode === 'PLATFORM'
          ? 'Thank you! Your TravelEasy feedback has been submitted.'
          : 'Thank you! Your review has been published.';
        this.showDashboardNotice('success', msg, 5000);
      },
      error: (err) => {
        this.isSubmittingReview = false;
        this.reviewError = err?.error?.message || 'Unable to submit your review right now. Please try again.';
        if (err?.status === 409) {
          this.loadReviewedBookingRefs();
        }
      }
    });
  }

  // --- TRAVELLER EXTENSIONS ---
  loadDashboardData() {
    if (!this.currentUser) {
      this.dashboardData = null;
      return;
    }
    this.travellerService.getDashboard().subscribe({
      next: (data) => {
        this.dashboardData = data;
      },
      error: () => {
        this.dashboardData = null;
      }
    });
  }

  get resolvedProfileAvatarUrl(): string {
    return this.travellerService.resolveAvatarUrl(
      this.profileData?.profilePictureUrl || this.dashboardData?.profilePictureUrl
    );
  }

  get profileCompletionScore(): number {
    const p = this.profileData;
    if (p && typeof p.profileCompletionPercentage === 'number') {
      return p.profileCompletionPercentage;
    }
    if (p) {
      let score = 20;
      if (p.dateOfBirth) score += 15;
      if ((p.gender || '').trim()) score += 10;
      if ((p.locality || '').trim() || (p.address || '').trim()) score += 10;
      if ((p.city || '').trim()) score += 10;
      if ((p.emergencyContactName || '').trim()) score += 10;
      if ((p.emergencyContactPhone || '').trim()) score += 5;
      if ((p.nationality || '').trim()) score += 5;
      if ((p.mobileNumber || '').trim()) score += 5;
      if ((p.idProofNumber || '').trim()) score += 5;
      if ((p.profilePictureUrl || '').trim()) score += 5;
      return Math.min(100, score);
    }
    return this.dashboardData?.profileCompletionPercentage ?? 20;
  }

  get missingProfileHints(): string[] {
    const hints: string[] = [];
    const p = this.profileData;
    if (!p?.profilePictureUrl) hints.push('Profile Photo');
    if (!p?.dateOfBirth) hints.push('Date of Birth');
    if (!p?.gender) hints.push('Gender');
    if (!p?.nationality) hints.push('Nationality');
    if (!p?.mobileNumber) hints.push('Mobile No');
    if (!p?.locality && !p?.address) hints.push('Locality');
    if (!p?.city) hints.push('City');
    if (!p?.idProofNumber) hints.push('ID Proof');
    if (!p?.emergencyContactName || !p?.emergencyContactPhone) hints.push('Emergency Contact');
    return hints;
  }

  loadProfile() {
    if (!this.currentUser) return;
    this.travellerService.getProfile().subscribe({
      next: (data) => {
        this.profileAvatarFailed = false;
        this.overviewAvatarFailed = false;
        this.profileData = data;
        this.profileModel = {
          ...data,
          locality: data?.locality || data?.address || '',
          nationality: data?.nationality || '',
          gender: data?.gender || '',
          idProofType: data?.idProofType || '',
          idProofNumber: data?.idProofNumber || ''
        };
        this.profileMobileDigits = extractIndian10Digits(data?.mobileNumber || this.currentUser?.phone);
        this.emergencyMobileDigits = extractIndian10Digits(data?.emergencyContactPhone);
        this.isEditingIdProof = !data?.idProofNumber;
        this.showProfileIdProofPlain = this.preferencesModel?.maskIdProofsByDefault === false;
      }
    });
  }

  onProfileIdProofTypeChange() {
    if (!this.profileModel.idProofType) {
      this.profileModel.idProofNumber = '';
      this.isEditingIdProof = false;
      this.showProfileIdProofPlain = false;
    } else {
      this.isEditingIdProof = true;
      this.showProfileIdProofPlain = true;
    }
  }

  getIdProofPlaceholder(type?: string | null): string {
    return getIdProofRule(type)?.placeholder || 'Select ID Proof type first';
  }

  getIdProofHelper(type?: string | null): string {
    return getIdProofRule(type)?.helperText || 'Supported: Aadhaar, PAN, Passport, Driving Licence, Voter ID.';
  }

  getMaskedProfileIdProof(): string {
    return maskIdProofNumber(this.profileData?.idProofType, this.profileData?.idProofNumber);
  }

  maskIdValue(type?: string | null, value?: string | null): string {
    return maskIdProofNumber(type, value);
  }

  formatIdProofTypeLabel(type?: string | null): string {
    return formatIdProofLabel(type);
  }

  onProfilePhotoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (!file || !this.currentUser) return;

    this.photoUploadError = '';
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes((file.type || '').toLowerCase())) {
      this.photoUploadError = 'Only JPG, PNG, or WEBP images are allowed.';
      return;
    }
    if (file.size > 1_048_576) {
      this.photoUploadError = 'Profile picture must not exceed 1 MB.';
      return;
    }

    this.isUploadingPhoto = true;
    this.travellerService.uploadProfilePicture(file).pipe(
      finalize(() => { this.isUploadingPhoto = false; })
    ).subscribe({
      next: (saved) => {
        this.profileAvatarFailed = false;
        this.overviewAvatarFailed = false;
        this.profileData = saved;
        this.showDashboardNotice('success', 'Profile picture updated!', 5000);
        this.loadDashboardData();
      },
      error: (err) => {
        this.photoUploadError = err?.error?.message || 'Unable to upload profile picture.';
      }
    });
  }

  removeProfilePhoto() {
    if (!this.currentUser) return;
    this.photoUploadError = '';
    this.isUploadingPhoto = true;
    this.travellerService.deleteProfilePicture().pipe(
      finalize(() => { this.isUploadingPhoto = false; })
    ).subscribe({
      next: (saved) => {
        this.profileData = saved;
        this.showDashboardNotice('info', 'Profile picture removed.', 5000);
        this.loadDashboardData();
      },
      error: (err) => {
        this.photoUploadError = err?.error?.message || 'Unable to remove profile picture.';
      }
    });
  }

  saveProfile() {
    if (!this.currentUser) return;
    this.profileValidationError = '';

    if (this.profileModel.dateOfBirth && this.profileModel.dateOfBirth > this.todayIsoDate) {
      this.profileValidationError = 'Date of birth cannot be in the future.';
      return;
    }

    const mobileCheck = validateIndianMobile(this.profileMobileDigits);
    if (!mobileCheck.valid) {
      this.profileValidationError = 'Mobile Number: ' + mobileCheck.message;
      return;
    }

    const emergencyCheck = validateIndianMobile(this.emergencyMobileDigits);
    if (!emergencyCheck.valid) {
      this.profileValidationError = 'Emergency Contact Number: ' + emergencyCheck.message;
      return;
    }

    const pincodeErr = validatePincode(this.profileModel.pincode);
    if (pincodeErr) {
      this.profileValidationError = pincodeErr;
      return;
    }

    const idCheck = validateIdProofByType(this.profileModel.idProofType, this.profileModel.idProofNumber);
    if (!idCheck.valid) {
      this.profileValidationError = idCheck.message || 'Invalid ID proof details.';
      return;
    }

    const localityVal = (this.profileModel.locality || '').trim();
    const payload: Partial<TravellerProfile> = {
      dateOfBirth: this.profileModel.dateOfBirth || null,
      gender: this.profileModel.gender || '',
      nationality: (this.profileModel.nationality || '').trim(),
      locality: localityVal,
      address: localityVal || (this.profileModel.address || '').trim(),
      city: (this.profileModel.city || '').trim(),
      state: (this.profileModel.state || '').trim(),
      pincode: (this.profileModel.pincode || '').trim(),
      mobileNumber: mobileCheck.normalized || '',
      emergencyContactName: (this.profileModel.emergencyContactName || '').trim(),
      emergencyContactPhone: emergencyCheck.normalized || '',
      idProofType: (this.profileModel.idProofType || '').trim(),
      idProofNumber: idCheck.normalized || ''
    };

    this.isSavingProfile = true;
    this.travellerService.updateProfile(payload).pipe(
      finalize(() => { this.isSavingProfile = false; })
    ).subscribe({
      next: (saved) => {
        this.profileData = saved;
        this.profileModel = {
          ...saved,
          locality: saved?.locality || saved?.address || '',
          nationality: saved?.nationality || '',
          gender: saved?.gender || '',
          idProofType: saved?.idProofType || '',
          idProofNumber: saved?.idProofNumber || ''
        };
        this.profileMobileDigits = extractIndian10Digits(saved?.mobileNumber);
        this.emergencyMobileDigits = extractIndian10Digits(saved?.emergencyContactPhone);
        this.isEditingIdProof = false;
        this.showProfileIdProofPlain = this.preferencesModel?.maskIdProofsByDefault === false;
        this.showDashboardNotice('success', 'Traveller profile updated successfully!', 5000);
        this.loadDashboardData();
      },
      error: (err) => {
        this.profileValidationError = err?.error?.message || 'Unable to save profile changes right now.';
      }
    });
  }

  loadCoTravellers() {
    if (!this.currentUser) {
      this.coTravellersList = [];
      return;
    }
    this.travellerService.getCoTravellers().subscribe({
      next: (list) => {
        this.coTravellersList = list || [];
      },
      error: () => {
        this.coTravellersList = [];
      }
    });
  }

  openCoTravellerForm(existing?: CoTraveller) {
    this.coTravellerError = '';
    this.pendingDeleteCoTravellerId = null;
    if (existing) {
      this.editingCoTravellerId = existing.id ?? null;
      this.coTravellerForm = {
        fullName: existing.fullName,
        dateOfBirth: existing.dateOfBirth || null,
        age: existing.age,
        gender: existing.gender || 'MALE',
        relationship: existing.relationship || '',
        idProofType: existing.idProofType || '',
        idProofNumber: existing.idProofNumber || ''
      };
    } else {
      this.editingCoTravellerId = null;
      this.coTravellerForm = {
        fullName: '',
        dateOfBirth: null,
        age: 25,
        gender: 'MALE',
        relationship: '',
        idProofType: '',
        idProofNumber: ''
      };
    }
    this.showCoTravellerForm = true;
  }

  cancelCoTravellerForm() {
    this.showCoTravellerForm = false;
    this.editingCoTravellerId = null;
    this.coTravellerError = '';
  }

  onCoTravellerDobChange(dobStr: string | null) {
    const computed = computeAgeFromDob(dobStr);
    if (computed !== null) {
      this.coTravellerForm.age = computed;
    }
  }

  saveCoTraveller() {
    if (!this.currentUser) return;
    this.coTravellerError = '';

    const fullName = (this.coTravellerForm.fullName || '').trim();
    if (!fullName) {
      this.coTravellerError = 'Co-traveller full name is required.';
      return;
    }

    if (this.coTravellerForm.dateOfBirth) {
      if (this.coTravellerForm.dateOfBirth > this.todayIsoDate) {
        this.coTravellerError = 'Date of birth cannot be in the future.';
        return;
      }
      const computedAge = computeAgeFromDob(this.coTravellerForm.dateOfBirth);
      if (computedAge !== null) {
        this.coTravellerForm.age = computedAge;
      }
    } else {
      this.coTravellerError = 'Date of birth is required so age stays accurate.';
      return;
    }

    const idCheck = validateIdProofByType(this.coTravellerForm.idProofType, this.coTravellerForm.idProofNumber);
    if (!idCheck.valid) {
      this.coTravellerError = idCheck.message || 'Invalid ID proof number.';
      return;
    }

    const payload: CoTraveller = {
      fullName,
      dateOfBirth: this.coTravellerForm.dateOfBirth,
      age: Number(this.coTravellerForm.age) || 0,
      gender: this.coTravellerForm.gender || 'MALE',
      relationship: (this.coTravellerForm.relationship || '').trim() || null,
      idProofType: (this.coTravellerForm.idProofType || '').trim() || null,
      idProofNumber: idCheck.normalized || null
    };

    this.isSavingCoTraveller = true;
    const obs$ = this.editingCoTravellerId
      ? this.travellerService.updateCoTraveller(this.editingCoTravellerId, payload)
      : this.travellerService.createCoTraveller(payload);

    obs$.pipe(finalize(() => { this.isSavingCoTraveller = false; })).subscribe({
      next: () => {
        this.showCoTravellerForm = false;
        this.editingCoTravellerId = null;
        this.loadCoTravellers();
        this.showDashboardNotice('success', 'Co-traveller saved to your master list!', 5000);
      },
      error: (err) => {
        this.coTravellerError = err?.error?.message || 'Unable to save co-traveller right now.';
      }
    });
  }

  confirmDeleteCoTraveller(id: number) {
    this.travellerService.deleteCoTraveller(id).subscribe({
      next: () => {
        this.pendingDeleteCoTravellerId = null;
        this.loadCoTravellers();
        this.showDashboardNotice('info', 'Co-traveller removed from your list.', 5000);
      },
      error: (err) => {
        this.showDashboardNotice('danger', err?.error?.message || 'Unable to remove co-traveller.', 5000);
      }
    });
  }

  toggleCoTravellerIdReveal(id?: number) {
    if (!id) return;
    if (id in this.revealedCoTravellerIds) {
      this.revealedCoTravellerIds[id] = !this.revealedCoTravellerIds[id];
    } else {
      const defaultPlain = this.preferencesModel?.maskIdProofsByDefault === false;
      this.revealedCoTravellerIds[id] = !defaultPlain;
    }
  }

  shouldShowCoTravellerIdPlain(id?: number): boolean {
    if (!id) return false;
    if (id in this.revealedCoTravellerIds) {
      return !!this.revealedCoTravellerIds[id];
    }
    return this.preferencesModel?.maskIdProofsByDefault === false;
  }

  getInitialsForName(name?: string | null): string {
    const clean = (name || '').trim();
    if (!clean) return 'CT';
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  loadPreferences() {
    if (!this.currentUser) return;
    this.travellerService.getPreferences().subscribe({
      next: (data) => {
        this.preferencesModel = { ...data };
        this.showProfileIdProofPlain = data?.maskIdProofsByDefault === false;

        // Apply default landing tab only on bare /customer or /customer/dashboard entry
        if (!this.hasUserExplicitlyNavigated && !this.defaultTabAppliedForSession) {
          this.defaultTabAppliedForSession = true;
          const pathOnly = (this.router.url || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
          const isBareDashboard = pathOnly === '/customer' || pathOnly === '/customer/dashboard';
          const hasQueryTab = (this.router.url || '').includes('tab=');
          const prefTab = data?.defaultDashboardTab;
          if (isBareDashboard && !hasQueryTab && (prefTab === 'bus' || prefTab === 'hotel')) {
            this.switchTab(prefTab);
          }
        }
      }
    });
  }

  savePreferences() {
    if (!this.currentUser) return;
    this.travellerService.updatePreferences(this.preferencesModel).subscribe({
      next: (saved) => {
        this.preferencesModel = { ...saved };
        this.showProfileIdProofPlain = saved?.maskIdProofsByDefault === false;
        this.showDashboardNotice('success', 'Preferences updated successfully!', 5000);
      },
      error: (err) => {
        this.showDashboardNotice('danger', err?.error?.message || 'Unable to save preferences right now.', 5000);
      }
    });
  }

  onInstantPreferenceChange(patch: Partial<TravellerPreferences>, feedbackLabel: string) {
    if (!this.currentUser) return;
    const previous = { ...this.preferencesModel };
    this.preferencesModel = { ...this.preferencesModel, ...patch };
    if (patch.maskIdProofsByDefault !== undefined) {
      this.showProfileIdProofPlain = patch.maskIdProofsByDefault === false;
      this.revealedCoTravellerIds = {};
    }

    this.isSyncingPreference = true;
    this.settingsLastSavedLabel = '';
    this.travellerService.updatePreferences(patch).pipe(
      finalize(() => { this.isSyncingPreference = false; })
    ).subscribe({
      next: (saved) => {
        this.preferencesModel = { ...saved };
        this.settingsLastSavedLabel = feedbackLabel;
        if (this.settingsSavedTimer) clearTimeout(this.settingsSavedTimer);
        this.settingsSavedTimer = setTimeout(() => { this.settingsLastSavedLabel = ''; }, 3500);
      },
      error: (err) => {
        this.preferencesModel = previous;
        this.showProfileIdProofPlain = previous?.maskIdProofsByDefault === false;
        this.showDashboardNotice('danger', err?.error?.message || 'Unable to apply setting right now.', 5000);
      }
    });
  }

  loadNewsletterStatus() {
    const email = this.currentUser?.email;
    if (!email) return;
    this.newsletterService.getStatus(email).subscribe({
      next: (res) => {
        this.newsletterSubscribed = String(res?.status || '').toUpperCase() === 'ACTIVE';
      },
      error: () => {
        this.newsletterSubscribed = !!this.preferencesModel?.promotionalEmailsEnabled;
      }
    });
  }

  onToggleNewsletterSubscription(subscribed: boolean) {
    if (!this.currentUser) return;
    const prev = this.newsletterSubscribed;
    this.newsletterSubscribed = subscribed;
    this.isTogglingNewsletter = true;
    this.newsletterService.updateAuthenticatedPreference(subscribed).pipe(
      finalize(() => { this.isTogglingNewsletter = false; })
    ).subscribe({
      next: (res) => {
        this.newsletterSubscribed = !!res?.subscribed;
        this.onInstantPreferenceChange(
          { promotionalEmailsEnabled: this.newsletterSubscribed },
          this.newsletterSubscribed ? 'Subscribed to newsletter deals' : 'Unsubscribed from newsletter'
        );
      },
      error: (err) => {
        this.newsletterSubscribed = prev;
        this.showDashboardNotice('danger', err?.error?.message || 'Unable to update newsletter subscription right now.', 5000);
      }
    });
  }

  openChangePasswordForm() {
    this.showChangePasswordForm = true;
    this.passwordChangeError = '';
    this.passwordChangeSuccess = '';
    this.passwordForm = { currentPassword: '', newPassword: '', confirmNewPassword: '' };
  }

  cancelChangePasswordForm() {
    this.showChangePasswordForm = false;
    this.passwordChangeError = '';
    this.passwordForm = { currentPassword: '', newPassword: '', confirmNewPassword: '' };
  }

  openDeactivateForm() {
    this.showDeactivateForm = true;
    this.deactivateError = '';
    this.deactivateForm = { currentPassword: '', reason: '', acknowledged: false };
  }

  cancelDeactivateForm() {
    this.showDeactivateForm = false;
    this.deactivateError = '';
    this.deactivateForm = { currentPassword: '', reason: '', acknowledged: false };
  }

  submitPasswordChange() {
    if (!this.currentUser) return;
    this.passwordChangeError = '';
    this.passwordChangeSuccess = '';

    const { currentPassword, newPassword, confirmNewPassword } = this.passwordForm;
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      this.passwordChangeError = 'Please complete all password fields.';
      return;
    }
    if (newPassword !== confirmNewPassword) {
      this.passwordChangeError = 'New password and confirmation do not match.';
      return;
    }
    if (newPassword === currentPassword) {
      this.passwordChangeError = 'New password must differ from your current password.';
      return;
    }
    const strengthRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]).{8,100}$/;
    if (!strengthRegex.test(newPassword)) {
      this.passwordChangeError = 'Password must be 8+ characters and include uppercase, lowercase, number, and special character.';
      return;
    }

    this.isChangingPassword = true;
    this.authService.changePassword({ currentPassword, newPassword, confirmNewPassword }).pipe(
      finalize(() => { this.isChangingPassword = false; })
    ).subscribe({
      next: (res) => {
        this.passwordChangeSuccess = res?.message || 'Password updated successfully.';
        this.passwordForm = { currentPassword: '', newPassword: '', confirmNewPassword: '' };
        this.showChangePasswordForm = false;
        this.showDashboardNotice('success', 'Password changed successfully!', 5000);
      },
      error: (err) => {
        this.passwordChangeError = err?.error?.message || 'Unable to update password right now.';
      }
    });
  }

  clearLocalBookingDrafts() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('traveleasy_stay_summary');
        sessionStorage.removeItem('traveleasy_guest_allocation_state');
        sessionStorage.removeItem('traveleasy_reservation_review_state');
        sessionStorage.removeItem('traveleasy_bus_booking_draft');
      }
      this.showDashboardNotice('info', 'Temporary in-progress booking drafts cleared from this browser.', 5000);
    } catch {
      this.showDashboardNotice('danger', 'Unable to clear browser storage drafts.', 5000);
    }
  }

  exportTravellerDataJson() {
    if (!this.currentUser) return;
    const bundle = {
      exportedAt: new Date().toISOString(),
      account: {
        id: this.currentUser.id,
        fullName: this.currentUser.fullName,
        email: this.currentUser.email,
        role: this.currentUser.role
      },
      profile: this.profileData,
      preferences: this.preferencesModel,
      coTravellers: this.coTravellersList,
      favourites: this.favouritesList,
      supportTickets: this.supportTickets,
      bookings: this.myBookings
    };
    try {
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `traveleasy-data-${this.currentUser.id || 'traveller'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      this.showDashboardNotice('success', 'Your TravelEasy data export has started downloading.', 5000);
    } catch {
      this.showDashboardNotice('danger', 'Unable to download account data in this browser.', 5000);
    }
  }

  submitAccountDeactivation() {
    if (!this.currentUser) return;
    this.deactivateError = '';

    if (!this.deactivateForm.acknowledged) {
      this.deactivateError = 'Please acknowledge the deactivation consequences first.';
      return;
    }
    if (!this.deactivateForm.currentPassword) {
      this.deactivateError = 'Please enter your current password to confirm deactivation.';
      return;
    }

    this.isDeactivatingAccount = true;
    this.authService.deactivateAccount({
      currentPassword: this.deactivateForm.currentPassword,
      reason: this.deactivateForm.reason || undefined
    }).pipe(
      finalize(() => { this.isDeactivatingAccount = false; })
    ).subscribe({
      next: () => {
        this.travellerService.clearSessionCache();
        this.router.navigate(['/login'], { queryParams: { deactivated: '1' } });
      },
      error: (err) => {
        this.deactivateError = err?.error?.message || 'Unable to deactivate account. Please verify your password.';
      }
    });
  }

  private syncSavedStateFromList() {
    this.savedCategoryCounts = computeSavedCategoryCounts(this.favouritesList);
    this.cachedSavedCards = this.favouritesList.map((f: any) =>
      buildSavedCardViewModel(f, this.allDestinations, {
        busFleetMap: this.busFleetMap,
        busImagesByScheduleId: this.savedBusScheduleImageCache,
        hotelDetailsCache: this.hotelDetailsCache
      })
    );
    this.rebuildFavouriteLookups();
    if (this.cachedSavedCards.length > 0) {
      this.displaySavedItems = this.cachedSavedCards.slice(0, 2).map((card) => ({
        itemType: card.rawItemType,
        title: card.title,
        subtitle: card.raw?.subtitle,
        thumbnail: card.imageUrl,
        raw: card.raw
      }));
    } else {
      this.displaySavedItems = [];
    }
  }

  private enrichSavedMedia(favourites: any[]) {
    if (!Array.isArray(favourites) || favourites.length === 0) {
      return;
    }

    const hotelIdsToFetch: number[] = [];
    const scheduleIdsToFetch: number[] = [];
    const busIdsToFetch: number[] = [];

    for (const f of favourites) {
      const type = (f?.itemType || '').trim().toUpperCase();
      const meta = this.parseFavouriteMetadata(f);

      if (type === 'HOTEL') {
        const hotelId = Number(meta['hotelId'] ?? f?.itemId ?? 0);
        if (
          Number.isFinite(hotelId) &&
          hotelId > 0 &&
          !this.hotelDetailsCache[hotelId] &&
          !this.attemptedSavedHotelIds.has(hotelId)
        ) {
          this.attemptedSavedHotelIds.add(hotelId);
          hotelIdsToFetch.push(hotelId);
        }
      } else if (type === 'BUS' || type === 'ROUTE') {
        const scheduleId = Number(meta['scheduleId'] ?? f?.itemId ?? 0);
        const busId = Number(meta['busId'] ?? 0);
        const fleetBus = busId > 0 ? this.busFleetMap.get(busId) : null;
        const hasFleetImg = Boolean(fleetBus?.exteriorImageUrl || fleetBus?.imageUrl);

        if (
          Number.isFinite(scheduleId) &&
          scheduleId > 0 &&
          !this.savedBusScheduleImageCache[scheduleId] &&
          !this.attemptedSavedScheduleIds.has(scheduleId) &&
          !hasFleetImg
        ) {
          this.attemptedSavedScheduleIds.add(scheduleId);
          scheduleIdsToFetch.push(scheduleId);
        } else if (
          Number.isFinite(busId) &&
          busId > 0 &&
          !hasFleetImg &&
          !this.attemptedSavedBusIds.has(busId)
        ) {
          this.attemptedSavedBusIds.add(busId);
          busIdsToFetch.push(busId);
        }
      }
    }

    if (hotelIdsToFetch.length === 0 && scheduleIdsToFetch.length === 0 && busIdsToFetch.length === 0) {
      return;
    }

    this.savedMediaEnrichmentSub?.unsubscribe();
    this.savedMediaEnrichmentSub = forkJoin({
      hotels: hotelIdsToFetch.length > 0
        ? forkJoin(hotelIdsToFetch.map(id => this.hotelService.getHotelDetails(id).pipe(catchError(() => of(null)))))
        : of([]),
      schedules: scheduleIdsToFetch.length > 0
        ? forkJoin(scheduleIdsToFetch.map(id => this.busService.getScheduleLayout(id).pipe(catchError(() => of(null)))))
        : of([]),
      buses: busIdsToFetch.length > 0
        ? forkJoin(busIdsToFetch.map(id => this.busService.getBusById(id).pipe(catchError(() => of(null)))))
        : of([])
    }).subscribe(({ hotels, schedules, buses }) => {
      let updated = false;

      if (hotels.length > 0) {
        const nextHotelsCache = { ...this.hotelDetailsCache };
        hotelIdsToFetch.forEach((id, idx) => {
          const dto = hotels[idx];
          if (dto) {
            nextHotelsCache[id] = dto;
            updated = true;
          }
        });
        this.hotelDetailsCache = nextHotelsCache;
      }

      if (schedules.length > 0) {
        const nextScheduleImgs = { ...this.savedBusScheduleImageCache };
        scheduleIdsToFetch.forEach((id, idx) => {
          const layout = schedules[idx];
          if (layout?.exteriorImageUrl) {
            nextScheduleImgs[id] = layout.exteriorImageUrl;
            updated = true;
          }
        });
        this.savedBusScheduleImageCache = nextScheduleImgs;
      }

      if (buses.length > 0) {
        busIdsToFetch.forEach((id, idx) => {
          const bus = buses[idx];
          if (bus) {
            this.busFleetMap.set(id, bus);
            updated = true;
          }
        });
      }

      if (updated) {
        this.syncSavedStateFromList();
      }
    });
  }

  loadFavourites(showLoadingState: boolean = true) {
    if (!this.currentUser) {
      this.isLoadingFavourites = false;
      this.favouritesLoadError = null;
      this.favouritesLoaded = false;
      this.favouritesList = [];
      this.syncSavedStateFromList();
      return;
    }
    if (showLoadingState || !this.favouritesLoaded) {
      this.isLoadingFavourites = true;
    }
    this.favouritesLoadError = null;
    this.travellerService.getFavourites('').subscribe({
      next: (data) => {
        this.isLoadingFavourites = false;
        this.favouritesLoadError = null;
        this.favouritesLoaded = true;
        this.favouritesList = sortFavouritesMostRecentFirst(data || []);
        this.syncSavedStateFromList();
        this.enrichSavedMedia(this.favouritesList);
      },
      error: () => {
        this.isLoadingFavourites = false;
        this.favouritesLoadError = 'Unable to load your saved items right now. Please try again.';
        if (!this.favouritesLoaded) {
          this.favouritesList = [];
          this.syncSavedStateFromList();
        }
      }
    });
  }

  filterFavourites(type: string) {
    this.favouriteFilter = type;
  }

  trackSavedCardById(_index: number, card: SavedCardViewModel): number {
    return card.id;
  }

  onSavedCardImageError(event: Event, card: SavedCardViewModel) {
    const imgEl = event.target as HTMLImageElement | null;
    const fallback = card.fallbackImageUrl || (
      card.categoryKey === 'BUS'
        ? DEFAULT_BUS_PLACEHOLDER
        : card.categoryKey === 'DESTINATION'
          ? DEFAULT_DESTINATION_PLACEHOLDER
          : DEFAULT_HOTEL_PLACEHOLDER
    );
    card.imageUrl = fallback;
    if (imgEl && imgEl.dataset['fallbackApplied'] !== '1') {
      imgEl.dataset['fallbackApplied'] = '1';
      imgEl.src = fallback;
    }
  }

  removeSavedCard(event: Event, card: SavedCardViewModel) {
    event.stopPropagation();
    if (!card?.id || this.removingFavouriteIds.has(card.id)) {
      return;
    }
    const label = card.categoryKey === 'DESTINATION'
      ? `Removed ${card.title} from saved destinations.`
      : card.categoryKey === 'BUS'
        ? 'Removed bus route from saved items.'
        : `Removed ${card.title} from saved items.`;
    this.removeFavourite(card.id, label);
  }

  exploreFromSavedEmpty(filter: string) {
    if (filter === 'BUS') {
      this.switchTab('bus');
      return;
    }
    if (filter === 'HOTEL') {
      this.switchTab('hotel');
      return;
    }
    this.router.navigate(['/destinations']);
  }

  saveBusToFavourites(schedule: any) {
    if (!this.currentUser) {
      this.promptGuestSignIn('Sign in to save bus routes to your favourites.');
      return;
    }
    const existing = this.findSavedBusFavourite(schedule);
    if (existing?.id) {
      this.removeFavourite(existing.id, 'Removed bus route from saved items.');
      return;
    }
    const operatorName = schedule.businessName || schedule.operatorName || `${schedule.origin} to ${schedule.destination}`;
    const fleetBus = schedule.busId ? this.busFleetMap.get(Number(schedule.busId)) : null;
    const busImageUrl = schedule.bus?.exteriorImageUrl ||
      schedule.exteriorImageUrl ||
      schedule.imageUrl ||
      fleetBus?.exteriorImageUrl ||
      fleetBus?.imageUrl ||
      '';
    if (schedule?.id && busImageUrl) {
      this.savedBusScheduleImageCache = {
        ...this.savedBusScheduleImageCache,
        [Number(schedule.id)]: busImageUrl
      };
    }
    this.travellerService.addFavourite({
      itemType: 'BUS',
      itemId: schedule.id,
      title: operatorName,
      subtitle: `${schedule.origin} to ${schedule.destination} (${schedule.busType})`,
      metadataJson: JSON.stringify({
        scheduleId: schedule.id,
        busId: schedule.busId ?? null,
        routeId: schedule.routeId ?? null,
        busNumber: schedule.busNumber || '',
        operatorName,
        origin: schedule.origin,
        destination: schedule.destination,
        busType: schedule.busType,
        imageUrl: busImageUrl,
        fare: schedule.fare,
        travelDate: schedule.travelDate
      })
    }).subscribe({
      next: () => {
        this.showDashboardNotice('success', 'Bus route saved to your favourites!');
        this.loadFavourites(false);
        this.loadDashboardData();
      },
      error: () => {
        this.showDashboardNotice('danger', 'Unable to save bus route right now. Please try again.');
      }
    });
  }

  saveHotelToFavourites(hotel: any) {
    if (!this.currentUser) {
      this.promptGuestSignIn(`Sign in to save ${hotel.name || 'this hotel'} to your favourites.`);
      return;
    }
    const existing = this.findSavedHotelFavourite(hotel.id);
    if (existing?.id) {
      this.removeFavourite(existing.id, `Removed ${hotel.name || 'hotel'} from saved items.`);
      return;
    }
    const cachedHeroUrl = hotel?.id ? extractPrimaryHotelHeroImageUrl(this.hotelDetailsCache[Number(hotel.id)]) : '';
    const hotelImageUrl = hotel.imageUrl || hotel.coverImageUrl || cachedHeroUrl || '';
    this.travellerService.addFavourite({
      itemType: 'HOTEL',
      itemId: hotel.id,
      title: hotel.name,
      subtitle: hotel.address && hotel.city ? `${hotel.address}, ${hotel.city}` : (hotel.city || hotel.address || ''),
      metadataJson: JSON.stringify({
        hotelId: hotel.id,
        city: hotel.city || '',
        address: hotel.address || '',
        starRating: hotel.starRating,
        amenities: hotel.amenities,
        imageUrl: hotelImageUrl,
        minPrice: hotel.minPrice ?? null
      })
    }).subscribe({
      next: () => {
        this.showDashboardNotice('success', `${hotel.name || 'Hotel'} saved to your favourites!`);
        this.loadFavourites(false);
        this.loadDashboardData();
      },
      error: () => {
        this.showDashboardNotice('danger', 'Unable to save hotel right now. Please try again.');
      }
    });
  }

  removeFavourite(id: number, noticeMessage: string = 'Removed item from Saved Trips.') {
    if (!this.currentUser || this.removingFavouriteIds.has(id)) return;
    this.removingFavouriteIds.add(id);
    this.travellerService.deleteFavourite(id).subscribe({
      next: () => {
        this.removingFavouriteIds.delete(id);
        this.favouritesList = this.favouritesList.filter((f: any) => Number(f?.id) !== Number(id));
        this.syncSavedStateFromList();
        this.showDashboardNotice('info', noticeMessage);
        this.loadFavourites(false);
        this.loadDashboardData();
      },
      error: () => {
        this.removingFavouriteIds.delete(id);
        this.showDashboardNotice('danger', 'Unable to remove saved item right now.');
      }
    });
  }

  get filteredSupportTickets(): any[] {
    if (this.supportStatusFilter === 'ALL') {
      return this.supportTickets;
    }
    return this.supportTickets.filter(t => (t.status || '').toUpperCase() === this.supportStatusFilter);
  }

  get supportBookingRefs(): string[] {
    const refs = new Set<string>();
    for (const b of this.myBookings || []) {
      const r = (b?.bookingRef || b?.bookingReference || '').trim();
      if (r) refs.add(r);
    }
    return Array.from(refs);
  }

  loadSupportTickets() {
    if (!this.currentUser) {
      this.supportTickets = [];
      return;
    }
    this.travellerService.getSupportTickets().subscribe({
      next: (data) => {
        this.supportTickets = data || [];
      },
      error: () => {
        this.supportTickets = [];
      }
    });
  }

  createSupportTicket() {
    if (!this.currentUser) return;
    const subject = (this.ticketModel.subject || '').trim();
    const message = (this.ticketModel.message || '').trim();
    const bookingRef = (this.ticketModel.bookingRef || '').trim();
    if (!subject || !message) {
      this.showDashboardNotice('danger', 'Please provide both a subject and details for your support ticket.', 5000);
      return;
    }

    this.isCreatingTicket = true;
    this.travellerService.createSupportTicket({
      category: this.ticketModel.category || 'BOOKING',
      bookingRef: bookingRef || null,
      subject,
      message
    }).pipe(
      finalize(() => { this.isCreatingTicket = false; })
    ).subscribe({
      next: (created) => {
        const refLabel = created?.ticketRef ? ` (${created.ticketRef})` : '';
        this.showDashboardNotice('success', `Support ticket${refLabel} created! Our team will respond shortly.`, 5000);
        this.ticketModel = { category: 'BOOKING', bookingRef: '', subject: '', message: '' };
        this.loadSupportTickets();
        this.loadDashboardData();
      },
      error: (err) => {
        this.showDashboardNotice('danger', err?.error?.message || 'Unable to create support ticket right now.', 5000);
      }
    });
  }

  confirmCloseSupportTicket(ticketId: number) {
    if (!this.currentUser || !ticketId) return;
    this.travellerService.closeSupportTicket(ticketId).subscribe({
      next: (updated) => {
        this.pendingCloseTicketId = null;
        this.supportTickets = this.supportTickets.map(t => t.id === ticketId ? updated : t);
        this.showDashboardNotice('info', `Ticket ${updated?.ticketRef || ''} marked as closed.`, 5000);
        this.loadDashboardData();
      },
      error: (err) => {
        this.pendingCloseTicketId = null;
        this.showDashboardNotice('danger', err?.error?.message || 'Unable to close support ticket right now.', 5000);
      }
    });
  }
}
