import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PublicPageShellComponent } from '../../shared/components/public-page-shell/public-page-shell.component';
import { LEGAL_LAST_UPDATED, LEGAL_PRIVACY_SECTIONS, SUPPORT_CHANNELS } from '../../shared/data/support-legal.content';

@Component({
  selector: 'app-privacy-policy',
  standalone: true,
  imports: [CommonModule, RouterModule, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      eyebrow="DATA PROTECTION & SECURITY"
      title="Privacy Policy"
      subtitle="How Travel Easy collects, secures, and uses your reservation and account information."
    >
      <div class="te-legal-layout">
        <aside class="te-legal-toc">
          <div class="te-toc-title">Privacy Sections</div>
          <a *ngFor="let sec of sections" [href]="'#' + sec.id" class="te-toc-link">
            {{ sec.heading }}
          </a>
          <div class="te-toc-meta">Last updated: {{ lastUpdated }}</div>
        </aside>

        <article class="te-legal-card">
          <div class="te-legal-intro">
            <i class="fa-solid fa-lock me-2"></i>
            256-bit SSL encrypted checkout &bull; Travel Easy never stores card numbers or UPI PINs on its servers.
          </div>

          <section *ngFor="let sec of sections" [id]="sec.id" class="te-legal-section">
            <h2>{{ sec.heading }}</h2>
            <p *ngFor="let p of sec.paragraphs">{{ p }}</p>
          </section>

          <div class="te-legal-footer">
            <span>Privacy questions or data requests? Contact <strong>{{ channels.email }}</strong> or call <strong>{{ channels.helplineDisplay }}</strong>.</span>
            <a routerLink="/contact" class="te-btn-solid">Contact Privacy Desk</a>
          </div>
        </article>
      </div>
    </app-public-page-shell>
  `,
  styles: [`
    .te-legal-layout {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 24px;
      align-items: start;
    }

    .te-legal-toc {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 20px;
      position: sticky;
      top: 24px;
    }

    .te-toc-title {
      font-size: 0.78rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      margin-bottom: 12px;
    }

    .te-toc-link {
      display: block;
      padding: 7px 0;
      font-size: 0.87rem;
      font-weight: 600;
      color: #1e293b;
      text-decoration: none;
      border-bottom: 1px solid #f1f5f9;
    }

    .te-toc-link:hover {
      color: #2563eb;
    }

    .te-toc-meta {
      margin-top: 14px;
      font-size: 0.8rem;
      color: #64748b;
    }

    .te-legal-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 30px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04);
    }

    .te-legal-intro {
      padding: 12px 16px;
      border-radius: 12px;
      background: #ecfdf5;
      color: #065f46;
      font-size: 0.9rem;
      font-weight: 600;
      margin-bottom: 24px;
    }

    .te-legal-section {
      margin-bottom: 26px;
    }

    .te-legal-section h2 {
      font-size: 1.15rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 10px;
    }

    .te-legal-section p {
      color: #475569;
      font-size: 0.94rem;
      line-height: 1.7;
      margin: 0 0 10px;
    }

    .te-legal-footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      font-size: 0.9rem;
      color: #334155;
    }

    .te-btn-solid {
      background: #2563eb;
      color: #ffffff;
      padding: 10px 20px;
      border-radius: 999px;
      font-weight: 700;
      text-decoration: none;
    }

    @media (max-width: 900px) {
      .te-legal-layout {
        grid-template-columns: 1fr;
      }

      .te-legal-toc {
        position: static;
      }
    }
  `]
})
export class PrivacyPolicyComponent {
  readonly sections = LEGAL_PRIVACY_SECTIONS;
  readonly lastUpdated = LEGAL_LAST_UPDATED;
  readonly channels = SUPPORT_CHANNELS;
}
