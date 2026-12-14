import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PublicPageShellComponent } from '../../shared/components/public-page-shell/public-page-shell.component';
import { HELP_CENTER_TOPICS, HelpTopic, SUPPORT_CHANNELS } from '../../shared/data/support-legal.content';

@Component({
  selector: 'app-help-center',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      eyebrow="HELP CENTER"
      title="How Can We Help You Today?"
      subtitle="Step-by-step guides for booking intercity buses, reserving hotel rooms, managing refunds, and registering as a Travel Easy partner."
    >
      <!-- Search Help Topics -->
      <div class="te-help-search-card">
        <div class="te-help-search-wrap">
          <i class="fa-solid fa-magnifying-glass te-help-search-icon"></i>
          <input
            type="text"
            class="te-help-search-input"
            [(ngModel)]="searchQuery"
            placeholder="Search help topics (e.g., refund, boarding, seats, hotel dates, partner)..."
            aria-label="Search help center topics"
          >
          <button
            *ngIf="searchQuery"
            type="button"
            class="te-help-clear-btn"
            (click)="searchQuery = ''"
            aria-label="Clear help search"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="te-help-quick-meta">
          <span>
            <i class="fa-solid fa-phone text-primary me-1"></i>
            24/7 Helpline:
            <a [href]="channels.helplineHref" class="te-inline-link">{{ channels.helplineDisplay }}</a>
          </span>
          <span>
            <i class="fa-regular fa-envelope text-primary me-1"></i>
            Email:
            <a [href]="'mailto:' + channels.email" class="te-inline-link">{{ channels.email }}</a>
          </span>
        </div>
      </div>

      <!-- Topic Cards -->
      <div class="te-topics-grid" *ngIf="filteredTopics.length > 0; else emptyTopics">
        <article class="te-topic-card" *ngFor="let topic of filteredTopics">
          <div class="te-topic-head">
            <span class="te-topic-icon">
              <i [class]="topic.icon"></i>
            </span>
            <span class="te-topic-badge">{{ topic.category }}</span>
          </div>

          <h2 class="te-topic-title">{{ topic.title }}</h2>
          <p class="te-topic-summary">{{ topic.summary }}</p>

          <ul class="te-topic-steps">
            <li *ngFor="let step of topic.steps">
              <i class="fa-solid fa-check text-primary me-2"></i>
              <span>{{ step }}</span>
            </li>
          </ul>

          <a
            [routerLink]="topic.actionRoute"
            [queryParams]="topic.actionQueryParams || null"
            class="te-topic-cta"
          >
            <span>{{ topic.actionLabel }}</span>
            <i class="fa-solid fa-arrow-right ms-2"></i>
          </a>
        </article>
      </div>

      <ng-template #emptyTopics>
        <div class="te-empty-box">
          <i class="fa-regular fa-circle-question fs-2 text-primary mb-2"></i>
          <h3>No matching help topics</h3>
          <p>Try a different keyword, browse our FAQs, or send a direct message to our support team.</p>
          <div class="te-empty-actions">
            <button type="button" class="te-btn-outline" (click)="searchQuery = ''">Show All Topics</button>
            <a routerLink="/contact" class="te-btn-solid">Contact Support</a>
          </div>
        </div>
      </ng-template>

      <!-- Bottom Escalation Strip -->
      <div class="te-help-banner">
        <div>
          <h3>Still need personalized help with a trip or payment?</h3>
          <p>Reach our travel specialists via our Contact Us page, or log in to create a booking-linked support ticket.</p>
        </div>
        <div class="te-banner-actions">
          <a routerLink="/contact" class="te-btn-solid">Contact Us</a>
          <a routerLink="/customer/dashboard" [queryParams]="{ tab: 'support' }" class="te-btn-outline-light">
            Raise a Support Ticket
          </a>
        </div>
      </div>
    </app-public-page-shell>
  `,
  styles: [`
    .te-help-search-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 20px 24px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
      margin-bottom: 28px;
    }

    .te-help-search-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .te-help-search-icon {
      position: absolute;
      left: 16px;
      color: #64748b;
    }

    .te-help-search-input {
      width: 100%;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 12px 42px;
      font-size: 0.96rem;
      color: #0f172a;
      background: #f8fafc;
      outline: none;
      transition: border-color 0.2s ease, background 0.2s ease;
    }

    .te-help-search-input:focus {
      border-color: #2563eb;
      background: #ffffff;
    }

    .te-help-clear-btn {
      position: absolute;
      right: 12px;
      border: none;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      padding: 4px 8px;
    }

    .te-help-quick-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
      margin-top: 14px;
      font-size: 0.88rem;
      color: #475569;
    }

    .te-inline-link {
      color: #2563eb;
      font-weight: 600;
      text-decoration: none;
    }

    .te-inline-link:hover {
      text-decoration: underline;
    }

    .te-topics-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 22px;
      margin-bottom: 36px;
    }

    .te-topic-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .te-topic-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 12px 26px rgba(15, 23, 42, 0.08);
    }

    .te-topic-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }

    .te-topic-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #eff6ff;
      color: #2563eb;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.15rem;
    }

    .te-topic-badge {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #334155;
    }

    .te-topic-title {
      font-size: 1.08rem;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 8px;
    }

    .te-topic-summary {
      font-size: 0.9rem;
      color: #475569;
      line-height: 1.55;
      margin: 0 0 14px;
    }

    .te-topic-steps {
      list-style: none;
      padding: 0;
      margin: 0 0 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }

    .te-topic-steps li {
      display: flex;
      align-items: flex-start;
      font-size: 0.85rem;
      color: #334155;
      line-height: 1.45;
    }

    .te-topic-cta {
      display: inline-flex;
      align-items: center;
      color: #2563eb;
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
    }

    .te-topic-cta:hover {
      text-decoration: underline;
    }

    .te-help-banner {
      background: linear-gradient(135deg, #0b1e3b 0%, #1e40af 100%);
      color: #ffffff;
      border-radius: 18px;
      padding: 28px 30px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
    }

    .te-help-banner h3 {
      margin: 0 0 6px;
      font-size: 1.25rem;
      font-weight: 700;
    }

    .te-help-banner p {
      margin: 0;
      color: rgba(255, 255, 255, 0.85);
      font-size: 0.92rem;
    }

    .te-banner-actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .te-btn-solid, .te-btn-outline-light, .te-btn-outline {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 10px 20px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
      cursor: pointer;
    }

    .te-btn-solid {
      background: #2563eb;
      color: #ffffff;
      border: 1px solid #2563eb;
    }

    .te-btn-outline-light {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.45);
    }

    .te-btn-outline {
      background: #ffffff;
      color: #1e293b;
      border: 1px solid #cbd5e1;
    }

    .te-empty-box {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 40px 24px;
      text-align: center;
      margin-bottom: 32px;
    }

    .te-empty-actions {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin-top: 16px;
    }

    @media (max-width: 992px) {
      .te-topics-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 640px) {
      .te-topics-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class HelpCenterComponent {
  readonly channels = SUPPORT_CHANNELS;
  readonly topics: HelpTopic[] = HELP_CENTER_TOPICS;
  searchQuery = '';

  get filteredTopics(): HelpTopic[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) {
      return this.topics;
    }
    return this.topics.filter(t =>
      t.title.toLowerCase().includes(q)
      || t.summary.toLowerCase().includes(q)
      || t.category.toLowerCase().includes(q)
      || t.steps.some(s => s.toLowerCase().includes(q))
    );
  }
}
