import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { User } from '../../../models/user.model';
import { FormattedNotification } from '../../../models/notification.model';
import { resolveImageUrl } from '../../utils/image-url.util';
import { GatewayImagePipe } from '../../pipes/gateway-image.pipe';

@Component({
  selector: 'app-traveller-header',
  standalone: true,
  imports: [CommonModule, FormsModule, GatewayImagePipe],
  template: `
    <header class="top-header sticky-top d-flex align-items-center justify-content-between px-3 px-md-4 bg-white border-bottom">
      <div class="d-flex align-items-center gap-2">
        <!-- Mobile Hamburger Drawer Toggle (< 768px) -->
        <button type="button"
                class="btn btn-light border d-md-none d-inline-flex align-items-center justify-content-center rounded-3 mobile-drawer-btn"
                aria-label="Toggle navigation menu"
                (click)="onToggleMobileSidebar($event)">
          <i class="fa-solid fa-bars text-navy"></i>
        </button>

        <!-- Brand Logo (Matches Home Page) -->
        <a class="te-brand" (click)="onBrandClick()" role="button" [title]="currentUser ? 'Go to Dashboard' : 'Back to Home'">
          <span class="te-brand-icon">
            <i class="fa-solid fa-paper-plane"></i>
          </span>
          <span class="te-brand-text">Travel <span class="te-brand-blue">Easy</span></span>
        </a>
      </div>

      <!-- Global Search Input with Auto-Suggestions -->
      <div class="header-search-box position-relative d-none d-md-block">
        <div class="search-input-pill d-flex align-items-center px-3 py-2">
          <i class="fa-solid fa-magnifying-glass text-muted me-2"></i>
          <input 
            type="text" 
            class="form-control border-0 bg-transparent p-0 shadow-none search-input" 
            placeholder="Search destinations, hotels, buses..."
            [(ngModel)]="searchQuery"
            (input)="onSearchInput()"
            (focus)="showSearchSuggestions = searchQuery.trim().length > 0"
            (keydown.enter)="executeGlobalSearch()"
          >
          <button *ngIf="searchQuery" class="btn btn-link btn-sm text-muted p-0 ms-1 border-0" (click)="onClearSearch()">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <!-- Suggestions Dropdown -->
        <div *ngIf="showSearchSuggestions && filteredSuggestions.length > 0" class="search-suggestions-dropdown position-absolute bg-white shadow-lg rounded-3 border mt-1 w-100 py-2">
          <div class="px-3 py-1 text-muted small fw-semibold text-uppercase">Suggestions</div>
          <div 
            *ngFor="let s of filteredSuggestions" 
            class="suggestion-item px-3 py-2 d-flex align-items-center justify-content-between cursor-pointer"
            (click)="onSelectSuggestion(s)"
          >
            <div class="d-flex align-items-center gap-2">
              <i [class]="s.icon" class="text-primary fs-6"></i>
              <div>
                <div class="fw-semibold text-dark small">{{ s.title }}</div>
                <small class="text-muted">{{ s.subtitle }}</small>
              </div>
            </div>
            <span class="badge bg-light text-secondary border small">{{ s.type }}</span>
          </div>
        </div>
      </div>

      <!-- Right Header Actions (Authenticated User vs Guest) -->
      <div class="d-flex align-items-center gap-3" *ngIf="currentUser; else guestHeaderActions">
        <!-- Notification Bell -->
        <div class="position-relative">
          <button class="btn btn-light rounded-circle notification-btn position-relative" (click)="onToggleNotifications($event)" title="Notifications">
            <i class="fa-solid fa-bell text-secondary"></i>
            <span *ngIf="unreadNotificationsCount > 0" class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style="font-size: 0.65rem;">
              {{ unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount }}
            </span>
          </button>

          <!-- Notifications Dropdown -->
          <div *ngIf="showNotifications" class="notifications-dropdown position-absolute end-0 mt-2 bg-white shadow-lg rounded-4 border p-3">
            <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
              <span class="fw-bold text-dark">Notifications</span>
              <button *ngIf="unreadNotificationsCount > 0" class="btn btn-link btn-sm text-primary p-0 text-decoration-none fw-semibold" (click)="onMarkNotificationsRead()">Mark all as read</button>
            </div>
            <div *ngIf="notificationList.length > 0; else emptyNotifications" class="notifications-list" style="max-height: 380px; overflow-y: auto;">
              <div *ngFor="let n of notificationList" 
                   class="notification-item p-2 rounded-3 mb-1 cursor-pointer" 
                   [class.bg-light]="!n.isRead"
                   (click)="onNotificationItemClick(n)">
                <div class="d-flex gap-2">
                  <i [class]="n.iconClass || 'fa-solid fa-bell'" class="mt-1" [ngClass]="n.iconColorClass || 'text-primary'"></i>
                  <div class="flex-grow-1 overflow-hidden">
                    <div class="d-flex justify-content-between align-items-start">
                      <div class="fw-semibold text-dark small text-truncate" [class.fw-bold]="!n.isRead">{{ n.title }}</div>
                      <span *ngIf="!n.isRead" class="badge rounded-pill bg-primary ms-1" style="font-size: 9px;">NEW</span>
                    </div>
                    <div class="text-muted smaller text-truncate-2">{{ n.message }}</div>
                    <div class="text-muted smaller opacity-75 mt-1">{{ n.timeAgo }}</div>
                  </div>
                </div>
              </div>
            </div>
            <ng-template #emptyNotifications>
              <div class="text-center py-4 text-muted small">
                <i class="fa-regular fa-bell-slash fs-4 mb-2 opacity-50 d-block"></i>
                No new notifications
              </div>
            </ng-template>
          </div>
        </div>

        <!-- User Pill with Dropdown -->
        <div class="position-relative">
          <div class="user-pill d-flex align-items-center gap-2 py-1 px-2 rounded-pill border cursor-pointer bg-white" (click)="onToggleUserMenu($event)">
            <div class="user-avatar-circle d-flex align-items-center justify-content-center overflow-hidden">
              <img *ngIf="resolvedAvatarUrl && !avatarImageFailed"
                   [src]="resolvedAvatarUrl | gatewayImg:''"
                   [alt]="(currentUser?.fullName || 'Traveller') + ' avatar'"
                   class="user-avatar-img"
                   (error)="avatarImageFailed = true">
              <span *ngIf="!resolvedAvatarUrl || avatarImageFailed">{{ getUserInitials() }}</span>
            </div>
            <div class="user-meta d-none d-sm-block text-start">
              <div class="fw-bold text-dark lh-1 small">{{ currentUser?.fullName || 'Traveller' }}</div>
              <small class="text-muted smaller">Traveller</small>
            </div>
            <i class="fa-solid fa-chevron-down text-muted smaller ms-1"></i>
          </div>

          <!-- Profile Menu Dropdown -->
          <div *ngIf="showUserMenu" class="user-menu-dropdown position-absolute end-0 mt-2 bg-white shadow-lg rounded-4 border py-2">
            <div class="px-3 py-2 border-bottom">
              <div class="fw-bold text-dark small">{{ currentUser?.fullName || 'Traveller' }}</div>
              <div class="text-muted smaller text-truncate">{{ currentUser?.email || 'No email' }}</div>
            </div>
            <a class="dropdown-item py-2 px-3 small cursor-pointer" (click)="onNavigateTab('profile')">
              <i class="fa-regular fa-user me-2 text-primary"></i>My Profile
            </a>
            <a class="dropdown-item py-2 px-3 small cursor-pointer" (click)="onNavigateTab('my-bookings')">
              <i class="fa-solid fa-ticket me-2 text-primary"></i>My Bookings
            </a>
            <a class="dropdown-item py-2 px-3 small cursor-pointer" (click)="onNavigateTab('favourites')">
              <i class="fa-regular fa-heart me-2 text-primary"></i>Saved Trips
            </a>
            <a class="dropdown-item py-2 px-3 small cursor-pointer" (click)="onNavigateTab('settings')">
              <i class="fa-solid fa-gear me-2 text-primary"></i>Settings
            </a>
            <div class="dropdown-divider my-1"></div>
            <a class="dropdown-item py-2 px-3 small text-danger cursor-pointer" (click)="onLogout()">
              <i class="fa-solid fa-right-from-bracket me-2"></i>Sign Out
            </a>
          </div>
        </div>
      </div>

      <ng-template #guestHeaderActions>
        <div class="d-flex align-items-center gap-2">
          <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold" (click)="onLoginClick()">
            Login
          </button>
          <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 fw-semibold" (click)="onRegisterClick()">
            Register
          </button>
        </div>
      </ng-template>
    </header>
  `,
  styles: [`
    .top-header {
      height: 72px;
      z-index: 1040;
    }
    .te-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      cursor: pointer;
      user-select: none;
    }
    .te-brand-icon {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0875E1, #0056b3);
      color: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      box-shadow: 0 4px 10px rgba(8, 117, 225, 0.25);
    }
    .te-brand-text {
      font-size: 1.35rem;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #0F172A;
    }
    .te-brand-blue {
      color: #0875E1;
    }
    .header-search-box {
      width: 420px;
      max-width: 100%;
    }
    .search-input-pill {
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 999px;
      transition: all 0.2s ease;
    }
    .search-input-pill:focus-within {
      background-color: #FFFFFF;
      border-color: #0875E1;
      box-shadow: 0 0 0 3px rgba(8, 117, 225, 0.12);
    }
    .search-input {
      font-size: 0.9rem;
    }
    .search-suggestions-dropdown {
      top: 100%;
      left: 0;
      z-index: 1050;
      max-height: 300px;
      overflow-y: auto;
    }
    .suggestion-item:hover {
      background-color: #F8FAFC;
    }
    .notification-btn {
      width: 42px;
      height: 42px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .notifications-dropdown {
      width: 340px;
      z-index: 1050;
    }
    .notification-item {
      transition: background-color 0.15s ease;
    }
    .notification-item:hover {
      background-color: #F1F5F9 !important;
    }
    .text-truncate-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .user-pill {
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      transition: all 0.2s ease;
    }
    .user-pill:hover {
      border-color: #CBD5E1 !important;
      background-color: #F8FAFC !important;
    }
    .user-avatar-circle {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: linear-gradient(135deg, #0875E1, #0056b3);
      color: #FFFFFF;
      font-weight: 700;
      font-size: 0.8rem;
      flex-shrink: 0;
    }
    .user-avatar-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .user-menu-dropdown {
      width: 220px;
      z-index: 1050;
    }
    .smaller {
      font-size: 0.75rem;
    }
    .cursor-pointer {
      cursor: pointer;
    }
    .mobile-drawer-btn {
      width: 38px;
      height: 38px;
      flex-shrink: 0;
    }
  `]
})
export class TravellerHeaderComponent implements OnChanges {
  @Input() currentUser: User | null = null;
  @Input() profilePictureUrl: string | null = null;
  @Input() searchQuery = '';
  @Input() showSearchSuggestions = false;
  @Input() filteredSuggestions: any[] = [];
  @Input() notificationList: FormattedNotification[] = [];
  @Input() unreadNotificationsCount = 0;
  @Input() showNotifications = false;
  @Input() showUserMenu = false;

  avatarImageFailed = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['profilePictureUrl'] || changes['currentUser']) {
      this.avatarImageFailed = false;
    }
  }

  get resolvedAvatarUrl(): string {
    return resolveImageUrl(this.profilePictureUrl, '');
  }

  @Output() navigateTab = new EventEmitter<string>();
  @Output() searchQueryChange = new EventEmitter<string>();
  @Output() searchInput = new EventEmitter<string>();
  @Output() searchSubmit = new EventEmitter<string>();
  @Output() selectSuggestion = new EventEmitter<any>();
  @Output() clearSearch = new EventEmitter<void>();
  @Output() toggleNotifications = new EventEmitter<void>();
  @Output() markNotificationsRead = new EventEmitter<void>();
  @Output() notificationClick = new EventEmitter<FormattedNotification>();
  @Output() toggleUserMenu = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();
  @Output() goHome = new EventEmitter<void>();
  @Output() loginClick = new EventEmitter<void>();
  @Output() registerClick = new EventEmitter<void>();
  @Output() toggleMobileSidebar = new EventEmitter<void>();

  onBrandClick() {
    if (this.currentUser) {
      this.onNavigateTab('dashboard');
    } else {
      this.goHome.emit();
    }
  }

  onLoginClick() {
    this.loginClick.emit();
  }

  onRegisterClick() {
    this.registerClick.emit();
  }

  onToggleMobileSidebar(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.toggleMobileSidebar.emit();
  }

  onNavigateTab(tab: string) {
    this.navigateTab.emit(tab);
  }

  onSearchInput() {
    this.searchQueryChange.emit(this.searchQuery);
    this.searchInput.emit(this.searchQuery);
  }

  executeGlobalSearch() {
    this.searchSubmit.emit(this.searchQuery);
  }

  onSelectSuggestion(s: any) {
    this.selectSuggestion.emit(s);
  }

  onClearSearch() {
    this.searchQuery = '';
    this.searchQueryChange.emit('');
    this.clearSearch.emit();
  }

  onToggleNotifications(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.toggleNotifications.emit();
  }

  onMarkNotificationsRead() {
    this.markNotificationsRead.emit();
  }

  onNotificationItemClick(n: FormattedNotification) {
    this.notificationClick.emit(n);
  }

  onToggleUserMenu(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.toggleUserMenu.emit();
  }

  onLogout() {
    this.logout.emit();
  }

  getUserInitials(): string {
    if (!this.currentUser?.fullName) return 'TR';
    const parts = this.currentUser.fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
}
