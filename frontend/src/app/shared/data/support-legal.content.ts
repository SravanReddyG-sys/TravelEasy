export type FaqCategory = 'All' | 'Bus Travel' | 'Hotels & Stays' | 'Payments & Refunds' | 'Partners';

export interface HelpTopic {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  icon: string;
  title: string;
  summary: string;
  steps: string[];
  actionLabel: string;
  actionRoute: string;
  actionQueryParams?: Record<string, string>;
}

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  question: string;
  answer: string;
}

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export const SUPPORT_CHANNELS = {
  email: 'support@traveleasy.com',
  helplineDisplay: '+91 9888333770',
  helplineHref: 'tel:+919888333770',
  emergencyHours: '24/7 Live Travel Desk for active bus journeys & same-day hotel check-ins',
  standardResponseHours: 'Standard email & web inquiries: typically replied within 2–4 hours (9:00 AM – 9:00 PM IST), and always under 24 hours.',
  headquarters: 'Bengaluru, Karnataka, India'
};

export const HELP_CENTER_TOPICS: HelpTopic[] = [
  {
    id: 'bus-booking',
    category: 'Bus Travel',
    icon: 'fa-solid fa-bus',
    title: 'Bus Search, Seat Selection & Boarding Points',
    summary: 'Browse live AC Sleeper, Semi-Sleeper, and Volvo routes with segment-aware boarding and dropping points.',
    steps: [
      'Select Origin, Destination, and Travel Date on the Home search card or Bus Explorer.',
      'Compare operators, timings, and available seats interactively on upper/lower deck maps.',
      'Sign in or register when proceeding from seat selection to passenger details so your booking is protected.'
    ],
    actionLabel: 'Explore Bus Routes',
    actionRoute: '/customer/buses'
  },
  {
    id: 'hotel-stays',
    category: 'Hotels & Stays',
    icon: 'fa-solid fa-hotel',
    title: 'Hotel Availability, Guest & Room Allocation',
    summary: 'Check date-wise room inventory, nightly rates, amenities, and exact check-in policies before booking.',
    steps: [
      'Choose Destination, Check-In/Check-Out dates, Guests, and Rooms from the Hotels search tab.',
      'Inspect property amenities, star ratings, and per-night room categories on the hotel details page.',
      'Confirm room counts and guest allocation cleanly before completing checkout.'
    ],
    actionLabel: 'Browse Hotels',
    actionRoute: '/customer/hotels'
  },
  {
    id: 'cancellations-refunds',
    category: 'Payments & Refunds',
    icon: 'fa-solid fa-rotate-left',
    title: 'Cancellations, Rescheduling & Refund Timelines',
    summary: 'Transparent 24-hour cancellation rules and automatic 3–5 business day refunds to your original payment method.',
    steps: [
      'Open My Bookings inside the Traveller Dashboard to view eligible bus or hotel cancellations.',
      'Cancellations made more than 24 hours prior to departure qualify for refunds minus convenience fees.',
      'Track refund completion status directly via booking alerts and support tickets.'
    ],
    actionLabel: 'Raise a Refund Query',
    actionRoute: '/customer/dashboard',
    actionQueryParams: { tab: 'support' }
  },
  {
    id: 'payments-security',
    category: 'Payments & Refunds',
    icon: 'fa-solid fa-shield-halved',
    title: 'Payments, Invoices & 256-bit SSL Security',
    summary: 'Safe checkout across UPI, cards, and net banking with instant booking references and digital confirmations.',
    steps: [
      'Seat holds are protected during payment processing to avoid double-booking conflicts.',
      'If a payment times out or reverses, automatic reconciliation prevents duplicate charges.',
      'Travel Easy never stores raw card numbers or UPI PINs on its servers.'
    ],
    actionLabel: 'Contact Billing Support',
    actionRoute: '/contact'
  },
  {
    id: 'account-support',
    category: 'Bus Travel',
    icon: 'fa-solid fa-ticket',
    title: 'Managing Bookings & Traveller Support Tickets',
    summary: 'Access confirmed tickets, trip alerts, saved favourites, and track official support cases in one place.',
    steps: [
      'Log in to your Traveller account to sync bookings, notifications, and passenger defaults.',
      'Use Support Tickets in your dashboard to link inquiries directly with our assistance team.',
      'Need help without logging in? Use our 24/7 helpline or public contact form.'
    ],
    actionLabel: 'Open Support Tickets',
    actionRoute: '/customer/dashboard',
    actionQueryParams: { tab: 'support' }
  },
  {
    id: 'partner-onboarding',
    category: 'Partners',
    icon: 'fa-solid fa-handshake',
    title: 'Bus Operator & Hotel Partner Onboarding',
    summary: 'Verified fleet operators and hoteliers can apply online, complete KYC verification, and manage live inventory.',
    steps: [
      'Choose Bus Operator or Hotel Partner during registration and submit business KYC details.',
      'Track verification status on your dedicated application status page.',
      'Once approved, manage buses, stops, schedules, room allocations, and pricing calendars.'
    ],
    actionLabel: 'Register as Partner',
    actionRoute: '/register'
  }
];

export const FAQ_CATEGORIES: FaqCategory[] = [
  'All',
  'Bus Travel',
  'Hotels & Stays',
  'Payments & Refunds',
  'Partners'
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-guest-browse',
    category: 'Bus Travel',
    question: 'Can I check bus seats, fares, and boarding points without logging in?',
    answer: 'Yes. Guests can search routes, view live schedules, inspect upper/lower deck seat layouts, compare fares, and select boarding/dropping points freely. When you click Continue to Passenger Details, you will be prompted to sign in or register as a Traveller and automatically return to Passenger Details with your selected seats preserved.'
  },
  {
    id: 'faq-boarding-time',
    category: 'Bus Travel',
    question: 'How early should passengers reach the bus boarding point?',
    answer: 'Passengers are advised to arrive at the selected boarding point at least 15 minutes before scheduled departure and carry a valid government-issued photo ID along with their booking confirmation.'
  },
  {
    id: 'faq-segment-seats',
    category: 'Bus Travel',
    question: 'Why does availability change when I switch boarding or dropping stops?',
    answer: 'Travel Easy uses segment-aware seat reservations along multi-stop routes. A seat occupied only between intermediate stops remains accurately priced and bookable on non-overlapping segments of the same journey.'
  },
  {
    id: 'faq-hotel-dates',
    category: 'Hotels & Stays',
    question: 'How does Travel Easy calculate hotel prices and room availability?',
    answer: 'When you specify Check-In, Check-Out, Guest count, and Room count, our search checks date-by-date room inventory and nightly pricing overrides so you only see stays with enough rooms across every night of your trip.'
  },
  {
    id: 'faq-hotel-id',
    category: 'Hotels & Stays',
    question: 'What documents are required at hotel check-in?',
    answer: 'All primary and accompanying adult guests must present a valid government photo ID (Aadhaar, Passport, Driving Licence, or Voter ID) along with the Travel Easy reservation reference at check-in.'
  },
  {
    id: 'faq-cancellation-refund',
    category: 'Payments & Refunds',
    question: 'What is the cancellation and refund policy?',
    answer: 'Cancellations submitted more than 24 hours prior to departure or check-in are eligible for refunds minus applicable platform convenience fees. Approved refunds are credited within 3–5 business days back to the original payment source.'
  },
  {
    id: 'faq-payment-security',
    category: 'Payments & Refunds',
    question: 'Are my online payment details stored by Travel Easy?',
    answer: 'No. All payment transactions run over 256-bit SSL encrypted channels via authorized payment gateways. Travel Easy never stores raw card numbers, CVVs, or UPI PINs on its servers.'
  },
  {
    id: 'faq-contact-urgent',
    category: 'Payments & Refunds',
    question: 'Who do I contact for urgent boarding or payment failure issues?',
    answer: `Call our 24/7 Helpline at ${SUPPORT_CHANNELS.helplineDisplay} for immediate travel assistance, email ${SUPPORT_CHANNELS.email}, or submit a priority message from the Contact Us page. Signed-in travellers can also raise a tracked support ticket inside their dashboard.`
  },
  {
    id: 'faq-partner-apply',
    category: 'Partners',
    question: 'How can a Bus Operator or Hotel Partner join Travel Easy?',
    answer: 'Visit the Register page, choose Bus Operator or Hotel Partner, and complete your organization & KYC registration. Once verified by our admin team, you gain full access to manage routes/schedules or properties/room pricing.'
  }
];

export const LEGAL_LAST_UPDATED = 'December 2026';

export const LEGAL_TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    heading: '1. Platform Role & Acceptance of Terms',
    paragraphs: [
      'Travel Easy operates a digital booking platform connecting travellers with verified intercity bus operators and hospitality partners across India. By browsing routes, stays, or completing a reservation, you agree to these Terms & Conditions.',
      'While Travel Easy facilitates real-time seat inventory, hotel availability, and payment orchestration, physical transportation and accommodation services are delivered by the respective licensed bus operators and hotel properties.'
    ]
  },
  {
    id: 'bus-policy',
    heading: '2. Bus Booking, Seat Holds & Boarding Rules',
    paragraphs: [
      'Tickets booked on Travel Easy are subject to bus operator schedules, route stops, and live segment seat availability. Temporary seat holds expire automatically if checkout is not completed within the booking window.',
      'Passengers must arrive at their designated boarding point at least 15 minutes prior to departure and carry a valid government-issued photo ID matching their passenger manifest details.'
    ]
  },
  {
    id: 'hotel-policy',
    heading: '3. Hotel Reservations & Guest Allocation',
    paragraphs: [
      'Hotel bookings depend on verified room inventory for the selected Check-In/Check-Out dates, guest count, and room allocation. Guests must comply with property-specific check-in/check-out timings and local ID regulations.',
      'Optional special requests are forwarded to the property partner and fulfilled subject to availability at check-in.'
    ]
  },
  {
    id: 'cancellations',
    heading: '4. Cancellations, Operator Changes & Refunds',
    paragraphs: [
      'Cancellations made more than 24 hours prior to scheduled departure or check-in are eligible for refunds minus applicable platform convenience fees. Last-minute cancellations may incur operator or property retention charges.',
      'If a bus schedule is cancelled or modified by an operator, affected travellers receive priority alerts and automated refund processing. Approved refunds are credited within 3–5 business days to the original payment source.'
    ]
  },
  {
    id: 'conduct',
    heading: '5. Account Accuracy & Fair Usage',
    paragraphs: [
      'Travellers and service partners must provide accurate contact and registration details. Automated scraping, fraudulent bookings, or bypassing platform verification controls may result in account suspension.',
      'For questions regarding these Terms, contact support@traveleasy.com or call +91 9888333770.'
    ]
  }
];

export const LEGAL_PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'data-collected',
    heading: '1. Information We Collect',
    paragraphs: [
      'Travel Easy collects account profile information (name, email, phone), booking passenger details required for travel manifests and hotel check-in, and voluntary support inquiries or newsletter subscriptions.',
      'Public browsing of routes, destinations, stays, FAQs, and public discovery pages does not require authentication.'
    ]
  },
  {
    id: 'data-usage',
    heading: '2. How We Use Your Data',
    paragraphs: [
      'We use your information strictly to process bus and hotel reservations, dispatch booking confirmations and schedule updates, resolve customer support tickets, and maintain statutory passenger manifests.',
      'Newsletter emails and promotional deal alerts are sent only when you actively subscribe and can be unsubscribed at any time.'
    ]
  },
  {
    id: 'payment-security',
    heading: '3. Payment Security & Encryption',
    paragraphs: [
      'All online payment transactions are processed over 256-bit SSL encrypted channels by authorized, PCI-DSS compliant payment gateways.',
      'Travel Easy never stores credit/debit card numbers, CVVs, or UPI PINs on its servers.'
    ]
  },
  {
    id: 'partner-sharing',
    heading: '4. Sharing with Verified Travel Partners',
    paragraphs: [
      'Essential trip information (passenger name, contact number, seat or room allocation, and boarding point) is shared solely with the specific bus operator or hotel property fulfilling your confirmed booking.',
      'We do not sell personal user data to third-party advertisers.'
    ]
  },
  {
    id: 'privacy-rights',
    heading: '5. Data Retention & Your Choices',
    paragraphs: [
      'You may update your traveller profile, notification preferences, and contact defaults from the Traveller Dashboard at any time.',
      'For data access, correction, or privacy support requests, email support@traveleasy.com or reach our team at +91 9888333770.'
    ]
  }
];
