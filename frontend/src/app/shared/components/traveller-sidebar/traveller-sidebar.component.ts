import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-traveller-sidebar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="mobileOpen" class="mobile-sidebar-backdrop d-md-none" (click)="onCloseMobile()"></div>

    <aside class="left-sidebar bg-white border-end d-flex flex-column py-3"
           [class.collapsed]="isCollapsed"
           [class.mobile-open]="mobileOpen">
      <!-- Sidebar Toggle Button -->
      <div class="d-flex align-items-center mb-3 px-3" [class.justify-content-center]="isCollapsed && !mobileOpen" [class.justify-content-between]="!isCollapsed || mobileOpen">
        <span *ngIf="!isCollapsed || mobileOpen" class="fw-bold text-navy small text-uppercase tracking-wider">Navigation</span>
        <button class="btn btn-sm btn-light border-0 sidebar-toggle-btn rounded-circle text-muted d-none d-md-inline-flex" 
                (click)="onToggleCollapse()" 
                [title]="isCollapsed ? 'Expand navigation' : 'Collapse navigation'"
                [attr.aria-label]="isCollapsed ? 'Expand navigation rail' : 'Collapse navigation rail'">
          <i class="fa-solid" [class.fa-angles-right]="isCollapsed" [class.fa-angles-left]="!isCollapsed"></i>
        </button>
        <button type="button"
                class="btn-close btn-sm d-md-none"
                aria-label="Close navigation menu"
                (click)="onCloseMobile()"></button>
      </div>

      <ul class="nav flex-column gap-1 px-2">
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'dashboard' || activeTab === 'destination-details'" 
            (click)="onSwitchTab('dashboard')"
            [title]="'Dashboard'"
            [attr.aria-label]="'Dashboard'"
          >
            <i class="fa-solid fa-house" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Dashboard</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'bus'" 
            (click)="onSwitchTab('bus')"
            [title]="'Book Buses'"
            [attr.aria-label]="'Book Buses'"
          >
            <i class="fa-solid fa-bus" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Book Buses</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'hotel'" 
            (click)="onSwitchTab('hotel')"
            [title]="'Book Hotels'"
            [attr.aria-label]="'Book Hotels'"
          >
            <i class="fa-solid fa-hotel" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Book Hotels</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'my-bookings'" 
            (click)="onSwitchTab('my-bookings')"
            [title]="'My Bookings'"
            [attr.aria-label]="'My Bookings'"
          >
            <i class="fa-solid fa-calendar-days" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">My Bookings</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'favourites'" 
            (click)="onSwitchTab('favourites')"
            [title]="'Saved'"
            [attr.aria-label]="'Saved'"
          >
            <i class="fa-regular fa-heart" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Saved</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'profile'" 
            (click)="onSwitchTab('profile')"
            [title]="'Profile'"
            [attr.aria-label]="'Profile'"
          >
            <i class="fa-regular fa-user" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Profile</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'settings'" 
            (click)="onSwitchTab('settings')"
            [title]="'Settings'"
            [attr.aria-label]="'Settings'"
          >
            <i class="fa-solid fa-gear" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Settings</span>
          </a>
        </li>
        <li class="nav-item">
          <a 
            class="nav-link sidebar-link rounded-3" 
            [class.active]="activeTab === 'support'" 
            (click)="onSwitchTab('support')"
            [title]="'Support'"
            [attr.aria-label]="'Support'"
          >
            <i class="fa-solid fa-headphones" [class.me-3]="!isCollapsed || mobileOpen"></i>
            <span *ngIf="!isCollapsed || mobileOpen">Support</span>
          </a>
        </li>
      </ul>
    </aside>
  `,
  styles: [`
    .left-sidebar {
      width: 240px;
      min-width: 240px;
      transition: all 0.25s ease-in-out;
      background-color: #FFFFFF;
    }
    .left-sidebar.collapsed {
      width: 72px;
      min-width: 72px;
    }
    .left-sidebar.collapsed .sidebar-toggle-btn {
      margin: 0 auto;
    }
    .left-sidebar.collapsed .sidebar-link {
      justify-content: center;
      padding: 12px 0;
    }
    .left-sidebar.collapsed .sidebar-link i {
      margin: 0 !important;
      font-size: 1.25rem;
    }
    .sidebar-toggle-btn {
      width: 32px;
      height: 32px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s ease;
    }
    .sidebar-toggle-btn:hover {
      background-color: #E2E8F0;
      color: #0F172A;
    }
    .sidebar-link {
      color: #64748B;
      font-weight: 600;
      font-size: 0.92rem;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      transition: all 0.15s ease;
      cursor: pointer;
      text-decoration: none;
    }
    .sidebar-link:hover {
      color: #0875E1;
      background-color: #F0F6FE;
    }
    .sidebar-link.active {
      color: #0875E1;
      background-color: #E6F0FD;
      font-weight: 700;
    }
    .sidebar-link i {
      font-size: 1.1rem;
      width: 20px;
      text-align: center;
    }
    .text-navy {
      color: #0F172A;
    }
    .tracking-wider {
      letter-spacing: 0.05em;
    }
    .mobile-sidebar-backdrop {
      position: fixed;
      inset: 72px 0 0 0;
      background: rgba(15, 23, 42, 0.45);
      z-index: 1030;
    }
    @media (max-width: 767.98px) {
      .left-sidebar,
      .left-sidebar.collapsed {
        position: fixed;
        top: 72px;
        bottom: 0;
        left: 0;
        width: 260px;
        min-width: 260px;
        z-index: 1035;
        transform: translateX(-100%);
        box-shadow: 4px 0 24px rgba(15, 23, 42, 0.16);
        overflow-y: auto;
      }
      .left-sidebar.mobile-open,
      .left-sidebar.collapsed.mobile-open {
        transform: translateX(0);
      }
      .left-sidebar.collapsed.mobile-open .sidebar-link {
        justify-content: flex-start;
        padding: 10px 16px;
      }
      .left-sidebar.collapsed.mobile-open .sidebar-link i {
        margin-right: 1rem !important;
        font-size: 1.1rem;
      }
    }
  `]
})
export class TravellerSidebarComponent {
  @Input() activeTab = 'dashboard';
  @Input() isCollapsed = true;
  @Input() mobileOpen = false;

  @Output() switchTab = new EventEmitter<string>();
  @Output() toggleCollapse = new EventEmitter<void>();
  @Output() closeMobile = new EventEmitter<void>();

  onSwitchTab(tab: string) {
    this.switchTab.emit(tab);
  }

  onToggleCollapse() {
    this.toggleCollapse.emit();
  }

  onCloseMobile() {
    this.closeMobile.emit();
  }
}
