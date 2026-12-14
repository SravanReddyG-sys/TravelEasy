import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PublicPageShellComponent } from '../../shared/components/public-page-shell/public-page-shell.component';
import { FAQ_CATEGORIES, FAQ_ITEMS, FaqCategory, FaqItem } from '../../shared/data/support-legal.content';

@Component({
  selector: 'app-faqs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      eyebrow="FREQUENTLY ASKED QUESTIONS"
      title="Answers to Common Travel Easy Questions"
      subtitle="Everything you need to know about segment-based bus seat selection, hotel availability checks, cancellations, refunds, and partner accounts."
    >
      <!-- Search & Category Filters -->
      <div class="te-faq-controls">
        <div class="te-faq-search">
          <i class="fa-solid fa-magnifying-glass te-faq-search-icon"></i>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="Search questions (e.g., refund, boarding, seat, SSL, partner)..."
            aria-label="Search FAQs"
          >
        </div>

        <div class="te-faq-tabs" role="tablist" aria-label="FAQ categories">
          <button
            *ngFor="let cat of categories"
            type="button"
            class="te-faq-tab"
            [class.te-faq-tab--active]="selectedCategory === cat"
            (click)="selectedCategory = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <!-- Accordion Items -->
      <div class="te-faq-list" *ngIf="filteredFaqs.length > 0; else noFaqs">
        <div class="te-faq-item" *ngFor="let item of filteredFaqs">
          <button
            type="button"
            class="te-faq-trigger"
            [attr.aria-expanded]="isExpanded(item.id)"
            (click)="toggle(item.id)"
          >
            <div class="te-faq-q-wrap">
              <span class="te-faq-cat-pill">{{ item.category }}</span>
              <span class="te-faq-question">{{ item.question }}</span>
            </div>
            <i class="fa-solid" [ngClass]="isExpanded(item.id) ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
          </button>

          <div class="te-faq-answer" *ngIf="isExpanded(item.id)">
            {{ item.answer }}
          </div>
        </div>
      </div>

      <ng-template #noFaqs>
        <div class="te-faq-empty">
          <h3>No matching FAQs found</h3>
          <p>Clear your filter or send us your question directly via Contact Us.</p>
          <div class="te-faq-empty-actions">
            <button type="button" class="te-btn-outline" (click)="resetFilters()">Reset Filters</button>
            <a routerLink="/contact" class="te-btn-solid">Contact Us</a>
          </div>
        </div>
      </ng-template>

      <div class="te-faq-footer-cta">
        <span>Didn't find the answer you were looking for?</span>
        <div class="te-faq-empty-actions">
          <a routerLink="/contact" class="te-btn-solid">Message Our Team</a>
          <a routerLink="/customer/dashboard" [queryParams]="{ tab: 'support' }" class="te-btn-outline">
            Raise a Support Ticket
          </a>
        </div>
      </div>
    </app-public-page-shell>
  `,
  styles: [`
    .te-faq-controls {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 20px 24px;
      margin-bottom: 24px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }

    .te-faq-search {
      position: relative;
      margin-bottom: 14px;
    }

    .te-faq-search-icon {
      position: absolute;
      left: 15px;
      top: 50%;
      transform: translateY(-50%);
      color: #64748b;
    }

    .te-faq-search input {
      width: 100%;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 11px 16px 11px 42px;
      font-size: 0.94rem;
      background: #f8fafc;
      outline: none;
    }

    .te-faq-search input:focus {
      border-color: #2563eb;
      background: #ffffff;
    }

    .te-faq-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .te-faq-tab {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      border-radius: 999px;
      padding: 7px 16px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
    }

    .te-faq-tab--active {
      background: #2563eb;
      color: #ffffff;
      border-color: #2563eb;
    }

    .te-faq-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 32px;
    }

    .te-faq-item {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
    }

    .te-faq-trigger {
      width: 100%;
      border: none;
      background: transparent;
      padding: 18px 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      text-align: left;
      cursor: pointer;
      color: #0f172a;
    }

    .te-faq-q-wrap {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .te-faq-cat-pill {
      align-self: flex-start;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      background: #eff6ff;
      color: #1d4ed8;
    }

    .te-faq-question {
      font-size: 1.02rem;
      font-weight: 700;
    }

    .te-faq-answer {
      padding: 0 22px 20px;
      font-size: 0.93rem;
      color: #475569;
      line-height: 1.65;
      border-top: 1px solid #f1f5f9;
      padding-top: 14px;
    }

    .te-faq-empty,
    .te-faq-footer-cta {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 24px 26px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }

    .te-faq-empty {
      flex-direction: column;
      text-align: center;
      margin-bottom: 24px;
    }

    .te-faq-empty-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .te-btn-solid, .te-btn-outline {
      display: inline-flex;
      align-items: center;
      padding: 9px 18px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 0.88rem;
      text-decoration: none;
      cursor: pointer;
    }

    .te-btn-solid {
      background: #2563eb;
      color: #ffffff;
      border: 1px solid #2563eb;
    }

    .te-btn-outline {
      background: #ffffff;
      color: #1e293b;
      border: 1px solid #cbd5e1;
    }
  `]
})
export class FaqsComponent {
  readonly categories = FAQ_CATEGORIES;
  readonly faqs: FaqItem[] = FAQ_ITEMS;

  selectedCategory: FaqCategory = 'All';
  searchQuery = '';
  expandedIds = new Set<string>(['faq-guest-browse', 'faq-cancellation-refund']);

  get filteredFaqs(): FaqItem[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.faqs.filter(f => {
      const catMatch = this.selectedCategory === 'All' || f.category === this.selectedCategory;
      const queryMatch = !q
        || f.question.toLowerCase().includes(q)
        || f.answer.toLowerCase().includes(q)
        || f.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }

  isExpanded(id: string): boolean {
    return this.expandedIds.has(id);
  }

  toggle(id: string) {
    if (this.expandedIds.has(id)) {
      this.expandedIds.delete(id);
    } else {
      this.expandedIds.add(id);
    }
  }

  resetFilters() {
    this.selectedCategory = 'All';
    this.searchQuery = '';
  }
}
