import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-public-page-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="te-public-page">
      <!-- Dark-navy hero provides high contrast under transparent app-header -->
      <section class="te-public-hero">
        <div class="te-shell-container">
          <a routerLink="/home" class="te-back-link">
            <i class="fa-solid fa-arrow-left me-2"></i>Back to Home
          </a>

          <div class="te-section-label">{{ eyebrow }}</div>
          <h1 class="te-public-title">{{ title }}</h1>
          <p class="te-public-sub">{{ subtitle }}</p>

          <!-- Cross-navigation across all public support & legal pages -->
          <nav class="te-support-nav" aria-label="Support and Legal navigation">
            <a routerLink="/help-center" routerLinkActive="te-support-pill--active" class="te-support-pill">
              <i class="fa-regular fa-compass"></i> Help Center
            </a>
            <a routerLink="/contact" routerLinkActive="te-support-pill--active" class="te-support-pill">
              <i class="fa-solid fa-headset"></i> Contact Us
            </a>
            <a routerLink="/faqs" routerLinkActive="te-support-pill--active" class="te-support-pill">
              <i class="fa-regular fa-circle-question"></i> FAQs
            </a>
            <a routerLink="/terms" routerLinkActive="te-support-pill--active" class="te-support-pill">
              <i class="fa-solid fa-file-contract"></i> Terms &amp; Conditions
            </a>
            <a routerLink="/privacy" routerLinkActive="te-support-pill--active" class="te-support-pill">
              <i class="fa-solid fa-user-shield"></i> Privacy Policy
            </a>
          </nav>
        </div>
      </section>

      <section class="te-public-body">
        <div class="te-shell-container">
          <ng-content></ng-content>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
    }

    .te-public-page {
      background: #f8fafc;
      min-height: 75vh;
    }

    .te-shell-container {
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 24px;
    }

    .te-public-hero {
      background: linear-gradient(135deg, #0b1e3b 0%, #153462 60%, #1e4d8c 100%);
      color: #ffffff;
      padding: 108px 0 42px;
    }

    .te-back-link {
      display: inline-flex;
      align-items: center;
      color: rgba(255, 255, 255, 0.85);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 600;
      margin-bottom: 18px;
      transition: color 0.2s ease;
    }

    .te-back-link:hover {
      color: #ffffff;
    }

    .te-section-label {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #60a5fa;
      margin-bottom: 8px;
    }

    .te-public-title {
      font-size: clamp(1.85rem, 3.2vw, 2.55rem);
      font-weight: 800;
      margin: 0 0 10px;
      letter-spacing: -0.02em;
    }

    .te-public-sub {
      color: rgba(255, 255, 255, 0.84);
      font-size: 1rem;
      max-width: 680px;
      line-height: 1.6;
      margin: 0 0 24px;
    }

    .te-support-nav {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .te-support-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      text-decoration: none;
      font-size: 0.86rem;
      font-weight: 600;
      transition: all 0.2s ease;
    }

    .te-support-pill:hover {
      background: rgba(255, 255, 255, 0.2);
      border-color: rgba(255, 255, 255, 0.5);
    }

    .te-support-pill--active {
      background: #ffffff;
      color: #0b1e3b;
      border-color: #ffffff;
    }

    .te-public-body {
      padding: 44px 0 64px;
    }

    @media (max-width: 768px) {
      .te-public-hero {
        padding: 96px 0 34px;
      }

      .te-shell-container {
        padding: 0 16px;
      }
    }
  `]
})
export class PublicPageShellComponent {
  @Input() eyebrow = 'TRAVEL EASY SUPPORT';
  @Input() title = '';
  @Input() subtitle = '';
}
