import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PublicPageShellComponent } from '../../shared/components/public-page-shell/public-page-shell.component';
import { ContactInquiryService, PublicContactResponse } from '../../services/contact-inquiry.service';
import { SUPPORT_CHANNELS } from '../../shared/data/support-legal.content';

@Component({
  selector: 'app-contact-us',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PublicPageShellComponent],
  template: `
    <app-public-page-shell
      eyebrow="24/7 CUSTOMER SUPPORT"
      title="Contact Travel Easy"
      subtitle="Need help with a bus journey, hotel check-in, refund, or partnership inquiry? Reach our 24/7 helpline, email our support desk, or send a quick message below."
    >
      <div class="te-contact-grid">
        <!-- Left column: Direct Support Channels + Traveller Ticket CTA -->
        <div class="te-contact-info-col">
          <div class="te-card">
            <div class="te-card-badge">
              <span class="te-live-dot"></span> 24/7 Assistance Available
            </div>
            <h2 class="te-card-heading">Support Channels &amp; Response Hours</h2>

            <div class="te-channel-item">
              <div class="te-channel-icon te-channel-icon--blue">
                <i class="fa-solid fa-phone-volume"></i>
              </div>
              <div>
                <div class="te-channel-label">24/7 Emergency &amp; Travel Helpline</div>
                <a [href]="channels.helplineHref" class="te-channel-value">{{ channels.helplineDisplay }}</a>
                <p class="te-channel-note">{{ channels.emergencyHours }}</p>
              </div>
            </div>

            <div class="te-channel-item">
              <div class="te-channel-icon te-channel-icon--teal">
                <i class="fa-regular fa-envelope"></i>
              </div>
              <div>
                <div class="te-channel-label">Support Email Desk</div>
                <a [href]="'mailto:' + channels.email" class="te-channel-value">{{ channels.email }}</a>
                <p class="te-channel-note">{{ channels.standardResponseHours }}</p>
              </div>
            </div>

            <div class="te-hours-box">
              <div class="te-hours-title">
                <i class="fa-regular fa-clock me-2 text-primary"></i>Expected Response Window
              </div>
              <ul class="te-hours-list">
                <li><strong>Active Trip Helpline:</strong> Immediate response, 24 hours a day, 7 days a week</li>
                <li><strong>Standard Support Emails &amp; Inquiries:</strong> Within 2–4 business hours (9:00 AM – 9:00 PM IST), guaranteed under 24 hours</li>
                <li><strong>Refund &amp; Billing Reviews:</strong> Resolution update within 1 business day (bank credits take 3–5 business days)</li>
              </ul>
            </div>
          </div>

          <div class="te-ticket-cta-card">
            <div>
              <h3 class="te-ticket-title">Already Have a Travel Easy Booking?</h3>
              <p class="te-ticket-sub">
                Raise a tracked support ticket directly from your Traveller Support desk to attach booking context and monitor live status updates.
              </p>
            </div>
            <a
              routerLink="/customer/dashboard"
              [queryParams]="{ tab: 'support' }"
              class="te-raise-ticket-btn"
            >
              <i class="fa-solid fa-ticket me-2"></i>Raise a Support Ticket
            </a>
          </div>
        </div>

        <!-- Right column: Unauthenticated Public Contact Message Form -->
        <div class="te-card">
          <h2 class="te-card-heading">Send Us a Message</h2>
          <p class="te-form-sub">
            No sign-in required. Submit your question below and receive an inquiry reference code right away.
          </p>

          <div *ngIf="submittedResponse" class="te-alert te-alert--success" role="status">
            <div class="te-alert-title">
              <i class="fa-solid fa-circle-check me-2"></i>Inquiry Submitted ({{ submittedResponse.referenceCode }})
            </div>
            <p class="mb-2">{{ submittedResponse.message }}</p>
            <button type="button" class="te-reset-btn" (click)="resetForm()">
              Send another inquiry
            </button>
          </div>

          <div *ngIf="errorMessage" class="te-alert te-alert--error" role="alert">
            <i class="fa-solid fa-circle-exclamation me-2"></i>{{ errorMessage }}
          </div>

          <form *ngIf="!submittedResponse" (ngSubmit)="submitForm()" #contactForm="ngForm" class="te-contact-form" novalidate>
            <div class="te-form-row">
              <div class="te-field">
                <label for="contactName">Full Name <span class="text-danger">*</span></label>
                <input
                  id="contactName"
                  name="name"
                  type="text"
                  [(ngModel)]="form.name"
                  placeholder="Your full name"
                  required
                  minlength="2"
                  maxlength="120"
                >
              </div>
              <div class="te-field">
                <label for="contactEmail">Email Address <span class="text-danger">*</span></label>
                <input
                  id="contactEmail"
                  name="email"
                  type="email"
                  [(ngModel)]="form.email"
                  placeholder="you@example.com"
                  required
                  maxlength="150"
                >
              </div>
            </div>

            <div class="te-form-row">
              <div class="te-field">
                <label for="contactPhone">Phone Number (Optional)</label>
                <input
                  id="contactPhone"
                  name="phone"
                  type="tel"
                  [(ngModel)]="form.phone"
                  placeholder="+91 98XXXXXXXX"
                  maxlength="30"
                >
              </div>
              <div class="te-field">
                <label for="contactCategory">Topic</label>
                <select id="contactCategory" name="category" [(ngModel)]="form.category">
                  <option value="GENERAL">General Inquiry</option>
                  <option value="BOOKING">Bus Booking Assistance</option>
                  <option value="HOTEL">Hotel Stay Question</option>
                  <option value="CANCELLATION">Cancellation &amp; Refund</option>
                  <option value="PAYMENT">Payment Issue</option>
                  <option value="PARTNERSHIP">Bus / Hotel Partnership</option>
                </select>
              </div>
            </div>

            <div class="te-field">
              <label for="contactSubject">Subject <span class="text-danger">*</span></label>
              <input
                id="contactSubject"
                name="subject"
                type="text"
                [(ngModel)]="form.subject"
                placeholder="Brief summary of how we can help"
                required
                minlength="3"
                maxlength="200"
              >
            </div>

            <div class="te-field">
              <label for="contactMessage">Message <span class="text-danger">*</span></label>
              <textarea
                id="contactMessage"
                name="message"
                rows="5"
                [(ngModel)]="form.message"
                placeholder="Include any helpful details such as route, travel date, or hotel city (minimum 10 characters)..."
                required
                minlength="10"
                maxlength="2000"
              ></textarea>
            </div>

            <button type="submit" class="te-submit-btn" [disabled]="submitting">
              <span *ngIf="submitting" class="spinner-border spinner-border-sm me-2"></span>
              <i *ngIf="!submitting" class="fa-solid fa-paper-plane me-2"></i>
              {{ submitting ? 'Sending Message...' : 'Send Message' }}
            </button>
          </form>
        </div>
      </div>
    </app-public-page-shell>
  `,
  styles: [`
    .te-contact-grid {
      display: grid;
      grid-template-columns: 1fr 1.15fr;
      gap: 28px;
      align-items: start;
    }

    .te-contact-info-col {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .te-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      padding: 28px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
    }

    .te-card-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 12px;
      border-radius: 999px;
      background: #ecfdf5;
      color: #047857;
      font-size: 0.78rem;
      font-weight: 700;
      margin-bottom: 12px;
    }

    .te-live-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
    }

    .te-card-heading {
      font-size: 1.3rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 18px;
    }

    .te-channel-item {
      display: flex;
      gap: 16px;
      padding: 16px;
      border-radius: 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      margin-bottom: 14px;
    }

    .te-channel-icon {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.15rem;
      flex-shrink: 0;
    }

    .te-channel-icon--blue {
      background: #dbeafe;
      color: #1d4ed8;
    }

    .te-channel-icon--teal {
      background: #ccfbf1;
      color: #0f766e;
    }

    .te-channel-label {
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 2px;
    }

    .te-channel-value {
      font-size: 1.08rem;
      font-weight: 800;
      color: #0f172a;
      text-decoration: none;
    }

    .te-channel-value:hover {
      color: #2563eb;
      text-decoration: underline;
    }

    .te-channel-note {
      margin: 4px 0 0;
      font-size: 0.85rem;
      color: #475569;
      line-height: 1.45;
    }

    .te-hours-box {
      margin-top: 16px;
      padding: 16px 18px;
      border-radius: 14px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
    }

    .te-hours-title {
      font-weight: 700;
      color: #1e3a8a;
      font-size: 0.92rem;
      margin-bottom: 8px;
    }

    .te-hours-list {
      margin: 0;
      padding-left: 18px;
      color: #1e40af;
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 6px;
      line-height: 1.45;
    }

    .te-ticket-cta-card {
      background: linear-gradient(135deg, #0b1e3b 0%, #1e3a8a 100%);
      color: #ffffff;
      border-radius: 18px;
      padding: 24px 26px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .te-ticket-title {
      margin: 0 0 6px;
      font-size: 1.12rem;
      font-weight: 700;
    }

    .te-ticket-sub {
      margin: 0;
      font-size: 0.88rem;
      color: rgba(255, 255, 255, 0.85);
      line-height: 1.5;
    }

    .te-raise-ticket-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      align-self: flex-start;
      background: #ffffff;
      color: #0b1e3b;
      padding: 11px 22px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 0.9rem;
      text-decoration: none;
      transition: transform 0.15s ease;
    }

    .te-raise-ticket-btn:hover {
      transform: translateY(-1px);
    }

    .te-form-sub {
      color: #475569;
      font-size: 0.92rem;
      margin: -8px 0 20px;
      line-height: 1.5;
    }

    .te-contact-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .te-form-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    .te-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .te-field label {
      font-size: 0.85rem;
      font-weight: 700;
      color: #1e293b;
    }

    .te-field input,
    .te-field select,
    .te-field textarea {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px 13px;
      font-size: 0.92rem;
      color: #0f172a;
      background: #f8fafc;
      outline: none;
      transition: border-color 0.2s ease, background 0.2s ease;
    }

    .te-field input:focus,
    .te-field select:focus,
    .te-field textarea:focus {
      border-color: #2563eb;
      background: #ffffff;
    }

    .te-submit-btn {
      border: none;
      border-radius: 999px;
      background: #2563eb;
      color: #ffffff;
      padding: 12px 24px;
      font-weight: 700;
      font-size: 0.95rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s ease;
    }

    .te-submit-btn:hover:not(:disabled) {
      background: #1d4ed8;
    }

    .te-submit-btn:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }

    .te-alert {
      border-radius: 12px;
      padding: 14px 16px;
      font-size: 0.9rem;
      margin-bottom: 16px;
    }

    .te-alert--success {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
    }

    .te-alert--error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }

    .te-alert-title {
      font-weight: 800;
      margin-bottom: 6px;
    }

    .te-reset-btn {
      background: transparent;
      border: 1px solid #047857;
      color: #047857;
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
    }

    @media (max-width: 960px) {
      .te-contact-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 580px) {
      .te-form-row {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ContactUsComponent {
  readonly channels = SUPPORT_CHANNELS;

  form = {
    name: '',
    email: '',
    phone: '',
    category: 'GENERAL',
    subject: '',
    message: ''
  };

  submitting = false;
  errorMessage = '';
  submittedResponse: PublicContactResponse | null = null;

  constructor(private contactInquiryService: ContactInquiryService) {}

  submitForm() {
    this.errorMessage = '';

    const name = this.form.name.trim();
    const email = this.form.email.trim();
    const subject = this.form.subject.trim();
    const message = this.form.message.trim();

    if (name.length < 2) {
      this.errorMessage = 'Please enter your full name (at least 2 characters).';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    if (subject.length < 3) {
      this.errorMessage = 'Please provide a brief subject for your inquiry.';
      return;
    }

    if (message.length < 10) {
      this.errorMessage = 'Please describe your inquiry in at least 10 characters.';
      return;
    }

    this.submitting = true;
    this.contactInquiryService.submitInquiry({
      name,
      email,
      phone: this.form.phone.trim() || undefined,
      category: this.form.category,
      subject,
      message
    }).subscribe({
      next: (res) => {
        this.submitting = false;
        this.submittedResponse = res;
      },
      error: (err) => {
        this.submitting = false;
        const backendMsg = err?.error?.message;
        this.errorMessage = backendMsg
          || `We could not reach the messaging service right now. Please email ${this.channels.email} or call ${this.channels.helplineDisplay}.`;
      }
    });
  }

  resetForm() {
    this.submittedResponse = null;
    this.errorMessage = '';
    this.form = {
      name: '',
      email: '',
      phone: '',
      category: 'GENERAL',
      subject: '',
      message: ''
    };
  }
}
