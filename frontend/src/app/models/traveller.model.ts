export type IdProofType = 'AADHAAR' | 'PAN' | 'PASSPORT' | 'DRIVING_LICENCE' | 'VOTER_ID';

export interface TravellerProfile {
  id?: number;
  userId?: number;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  nationality?: string | null;
  address?: string | null;
  locality?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  mobileNumber?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  idProofType?: string | null;
  idProofNumber?: string | null;
  profilePictureUrl?: string | null;
  profileComplete?: boolean;
  profileCompletionPercentage?: number;
  updatedAt?: string;
}

export interface TravellerPreferences {
  id?: number;
  userId?: number;
  seatPreference?: string; // WINDOW | AISLE | NO_PREFERENCE
  berthPreference?: string; // LOWER | UPPER | NO_PREFERENCE
  busTypePreference?: string; // SEATER | SLEEPER | SEATER_CUM_SLEEPER | NO_PREFERENCE
  busAcPreference?: string; // AC | NON_AC | NO_PREFERENCE
  hotelRoomTypePreference?: string; // STANDARD | DELUXE | SUITE | FAMILY | NO_PREFERENCE
  hotelBedPreference?: string; // KING | QUEEN | TWIN | NO_PREFERENCE
  hotelMealPreference?: string; // ROOM_ONLY | BREAKFAST_INCLUDED | HALF_BOARD | NO_PREFERENCE
  nonSmokingRoom?: boolean;
  mealPreference?: string;
  preferredCurrency?: string;
  emailNotifications?: boolean;
  smsNotifications?: boolean;
  tripRemindersEnabled?: boolean;
  inAppNotificationsEnabled?: boolean;
  promotionalEmailsEnabled?: boolean;
  timeFormat?: '12H' | '24H' | string;
  defaultDashboardTab?: 'dashboard' | 'bus' | 'hotel' | string;
  autoFillCheckout?: boolean;
  maskIdProofsByDefault?: boolean;
  updatedAt?: string;
}

export interface CoTraveller {
  id?: number;
  userId?: number;
  fullName: string;
  dateOfBirth?: string | null;
  age: number;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY' | string;
  relationship?: string | null;
  idProofType?: string | null;
  idProofNumber?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface FavouriteItem {
  id?: number;
  itemType: 'BUS' | 'HOTEL' | 'ROUTE' | 'DESTINATION';
  itemId?: string | number;
  title: string;
  subtitle?: string;
  icon?: string;
  route?: string;
  raw?: any;
}

export interface SupportTicket {
  id?: number;
  ticketNumber?: string;
  category: string;
  subject: string;
  message: string;
  status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt?: string;
}
