import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, of } from 'rxjs';
import { HomeComponent } from './home.component';
import { AuthService } from '../../services/auth.service';
import { ReviewService } from '../../services/review.service';
import { BusService } from '../../services/bus.service';
import { HotelService } from '../../services/hotel.service';
import { User } from '../../models/user.model';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let router: Router;

  let currentUserSubject: BehaviorSubject<User | null>;
  let reviewServiceMock: {
    getFeaturedReviews: jasmine.Spy;
    getMyReviews: jasmine.Spy;
    submitReview: jasmine.Spy;
    updateReview: jasmine.Spy;
  };
  let busServiceMock: { getPublicDiscovery: jasmine.Spy };
  let hotelServiceMock: { getPublicSummary: jasmine.Spy };
  let authServiceMock: {
    currentUser$: ReturnType<BehaviorSubject<User | null>['asObservable']>;
    getPublicUserStats: jasmine.Spy;
  };

  beforeEach(async () => {
    currentUserSubject = new BehaviorSubject<User | null>(null);
    reviewServiceMock = {
      getFeaturedReviews: jasmine.createSpy('getFeaturedReviews').and.returnValue(of([])),
      getMyReviews: jasmine.createSpy('getMyReviews').and.returnValue(of([])),
      submitReview: jasmine.createSpy('submitReview').and.returnValue(of({
        id: 77,
        customerId: 8,
        customerName: 'Sravan',
        serviceType: 'PLATFORM',
        experienceCategory: 'OVERALL',
        verifiedTrip: true,
        rating: 5,
        comment: 'Smooth platform!',
        createdAt: '2026-12-16T16:00:00'
      })),
      updateReview: jasmine.createSpy('updateReview').and.returnValue(of({
        id: 77,
        customerId: 8,
        customerName: 'Sravan',
        serviceType: 'PLATFORM',
        experienceCategory: 'UX',
        verifiedTrip: true,
        rating: 5,
        comment: 'Updated feedback!',
        createdAt: '2026-12-16T16:00:00',
        updatedAt: '2026-12-16T16:30:00'
      }))
    };
    busServiceMock = {
      getPublicDiscovery: jasmine.createSpy('getPublicDiscovery').and.returnValue(of(null))
    };
    hotelServiceMock = {
      getPublicSummary: jasmine.createSpy('getPublicSummary').and.returnValue(of(null))
    };
    authServiceMock = {
      currentUser$: currentUserSubject.asObservable(),
      getPublicUserStats: jasmine.createSpy('getPublicUserStats').and.returnValue(of(null))
    };

    await TestBed.configureTestingModule({
      imports: [HomeComponent, RouterTestingModule],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: ReviewService, useValue: reviewServiceMock },
        { provide: BusService, useValue: busServiceMock },
        { provide: HotelService, useValue: hotelServiceMock }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with bus search defaults and 2 adults / 1 room hotel defaults', () => {
    expect(component).toBeTruthy();
    expect(component.searchTab).toBe('bus');
    expect(component.hotelAdults).toBe(2);
    expect(component.hotelChildren).toBe(0);
    expect(component.hotelRooms).toBe(1);
    expect(component.busDate).toBe(component.minDate);
    expect(component.hotelCheckOut > component.hotelCheckIn).toBeTrue();
  });

  it('should swap bus origin and destination cities cleanly', () => {
    component.busFrom = 'Hyderabad';
    component.busTo = 'Bengaluru';
    component.swapCities();

    expect(component.busFrom).toBe('Bengaluru');
    expect(component.busTo).toBe('Hyderabad');
  });

  it('should prevent bus search when source equals destination and show error', () => {
    component.busFrom = 'Goa';
    component.busTo = 'goa';
    component.searchBuses();

    expect(component.busErrorMessage).toContain('cannot be the same');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should navigate to /customer/buses with query params when bus search is valid', () => {
    component.busFrom = 'Bengaluru';
    component.busTo = 'Chennai';
    component.busDate = component.minDate;

    component.searchBuses();

    expect(router.navigate).toHaveBeenCalledWith(['/customer/buses'], {
      queryParams: {
        from: 'Bengaluru',
        to: 'Chennai',
        date: component.minDate
      }
    });
  });

  it('should clamp hotel guest/room steppers and adjust check-out when check-in advances past it', () => {
    component.hotelAdults = 1;
    component.decrementAdults();
    expect(component.hotelAdults).toBe(1);

    component.hotelRooms = 10;
    component.incrementRooms();
    expect(component.hotelRooms).toBe(10);

    component.hotelCheckIn = '2026-12-25';
    component.hotelCheckOut = '2026-12-24';
    component.onCheckInChange();
    expect(component.hotelCheckOut).toBe('2026-12-26');
  });

  it('should navigate to /customer/hotels with rooms, adults, and children params', () => {
    component.setTab('hotel');
    component.hotelCity = 'Ooty';
    component.hotelCheckIn = '2026-12-20';
    component.hotelCheckOut = '2026-12-22';
    component.hotelAdults = 3;
    component.hotelChildren = 1;
    component.hotelRooms = 2;

    component.searchHotels();

    expect(router.navigate).toHaveBeenCalledWith(['/customer/hotels'], {
      queryParams: {
        city: 'Ooty',
        checkIn: '2026-12-20',
        checkOut: '2026-12-22',
        rooms: 2,
        adults: 3,
        children: 1
      }
    });
  });

  it('should close guest and room popovers on Escape key', () => {
    component.isGuestsOpen = true;
    component.isRoomsOpen = true;

    component.onEscapeKey();

    expect(component.isGuestsOpen).toBeFalse();
    expect(component.isRoomsOpen).toBeFalse();
  });

  it('should wrap testimonial carousel pages smoothly with nextTestimonial and prevTestimonial', () => {
    expect(component.testimonialPage).toBe(0);
    const total = component.totalTestimonialPages;
    expect(total).toBeGreaterThanOrEqual(2);

    component.prevTestimonial();
    expect(component.testimonialPage).toBe(total - 1);

    component.nextTestimonial();
    expect(component.testimonialPage).toBe(0);
  });

  it('should hydrate live discovery routes, hotels, cities, and stats from backend endpoints', () => {
    busServiceMock.getPublicDiscovery.and.returnValue(of({
      cities: ['Mysuru', 'Bengaluru'],
      popularRoutes: [
        { origin: 'Bengaluru', destination: 'Mysuru', minFare: 450, scheduleCount: 5, nextTravelDate: '2026-12-20' }
      ],
      totalActiveBuses: 25,
      totalActiveRoutes: 12,
      totalUpcomingSchedules: 40
    }));
    hotelServiceMock.getPublicSummary.and.returnValue(of({
      cities: ['Ooty', 'Coorg'],
      totalActiveHotels: 18,
      featuredHotels: [
        { id: 91, name: 'Nilgiri Heritage Stay', city: 'Ooty', starRating: 5, minPrice: 3999, propertyType: 'RESORT' }
      ]
    }));
    authServiceMock.getPublicUserStats.and.returnValue(of({
      totalUsers: 240,
      travellers: 200,
      busOperators: 25,
      hotelOperators: 15
    }));

    component.ngOnInit();

    expect(component.popularBusRoutes.length).toBe(1);
    expect(component.popularBusRoutes[0].destination).toBe('Mysuru');
    expect(component.featuredHotels.length).toBe(1);
    expect(component.featuredHotels[0].name).toBe('Nilgiri Heritage Stay');
    expect(component.popularCities).toContain('Coorg');
    expect(component.platformStats.travellers).toBe('200+');
    expect(component.platformStats.busOperators).toBe('25+');
    expect(component.platformStats.hotels).toBe('18+');
  });

  it('should render partner registration links for Bus Operator, Hotel Partner, and Login', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const links = Array.from(compiled.querySelectorAll('#partners a')).map(a => a.getAttribute('href') || a.getAttribute('ng-reflect-router-link'));
    expect(links.some(href => href?.includes('/register/bus-operator'))).toBeTrue();
    expect(links.some(href => href?.includes('/register/hotel-partner'))).toBeTrue();
    expect(links.some(href => href?.includes('/login'))).toBeTrue();
  });

  it('should prompt guests cleanly when clicking Share Your Feedback from testimonials', () => {
    component.openPlatformFeedback();

    expect(component.showPlatformFeedbackModal).toBeFalse();
    expect(component.platformFeedbackNotice?.type).toBe('info');
    expect(component.platformFeedbackNotice?.message).toContain('Sign in with your Traveller account');
  });

  it('should allow signed-in ROLE_CUSTOMER travellers to submit and update platform feedback', () => {
    currentUserSubject.next({
      id: 8,
      fullName: 'Sravan',
      email: 'sravan@example.com',
      role: 'ROLE_CUSTOMER'
    });

    component.openPlatformFeedback();
    expect(component.showPlatformFeedbackModal).toBeTrue();

    component.platformFeedbackRating = 5;
    component.platformFeedbackComment = 'Smooth platform!';
    component.submitPlatformFeedback();

    expect(reviewServiceMock.submitReview).toHaveBeenCalledWith({
      serviceType: 'PLATFORM',
      experienceCategory: 'OVERALL',
      rating: 5,
      comment: 'Smooth platform!'
    });
    expect(component.showPlatformFeedbackModal).toBeFalse();
    expect(component.myPlatformReview?.id).toBe(77);

    // Editing existing platform feedback routes to PUT updateReview
    component.openPlatformFeedback();
    expect(component.platformFeedbackComment).toBe('Smooth platform!');
    component.platformFeedbackCategory = 'UX';
    component.platformFeedbackComment = 'Updated feedback!';
    component.submitPlatformFeedback();

    expect(reviewServiceMock.updateReview).toHaveBeenCalledWith(77, {
      rating: 5,
      comment: 'Updated feedback!',
      experienceCategory: 'UX'
    });
  });

  it('should map verified badge and contextLabel on live featured testimonials', () => {
    reviewServiceMock.getFeaturedReviews.and.returnValue(of([
      {
        id: 8,
        customerName: 'Sravan',
        serviceType: 'HOTEL',
        serviceTitle: 'GSR Grand Premium',
        verifiedTrip: true,
        rating: 5,
        comment: 'Lovely stay!'
      },
      {
        id: 7,
        customerName: 'Asha',
        serviceType: 'PLATFORM',
        experienceCategory: 'PAYMENTS',
        verifiedTrip: false,
        rating: 5,
        comment: 'Quick UPI checkout!'
      }
    ]));

    component.ngOnInit();

    expect(component.testimonials[0].verified).toBeTrue();
    expect(component.testimonials[0].contextLabel).toBe('GSR Grand Premium');
    expect(component.testimonials[1].verified).toBeFalse();
    expect(component.testimonials[1].role).toBe('TravelEasy Member');
    expect(component.testimonials[1].contextLabel).toBe('Payments & Checkout');
  });
});
