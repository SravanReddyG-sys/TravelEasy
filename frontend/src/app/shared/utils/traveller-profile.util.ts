import { TravellerPreferences } from '../../models/traveller.model';

export interface IdProofRule {
  value: string;
  label: string;
  placeholder: string;
  helperText: string;
  busLabel: string;
}

export const ID_PROOF_OPTIONS: ReadonlyArray<IdProofRule> = [
  {
    value: 'AADHAAR',
    label: 'Aadhaar Card',
    placeholder: '12-digit Aadhaar (e.g., 2345 6789 0123)',
    helperText: 'Enter 12 numeric digits.',
    busLabel: 'Aadhaar Card'
  },
  {
    value: 'PAN',
    label: 'PAN Card',
    placeholder: 'e.g., ABCDE1234F',
    helperText: '10 characters: 5 letters + 4 digits + 1 letter.',
    busLabel: 'PAN Card'
  },
  {
    value: 'PASSPORT',
    label: 'Passport',
    placeholder: 'e.g., A1234567',
    helperText: '1 uppercase letter (excluding Q, X, Z) followed by 7 digits.',
    busLabel: 'Passport'
  },
  {
    value: 'DRIVING_LICENCE',
    label: 'Driving Licence',
    placeholder: 'e.g., MH1220190012345',
    helperText: '15-character Indian DL (State + RTO + Year + 7 digits).',
    busLabel: 'Driving License'
  },
  {
    value: 'VOTER_ID',
    label: 'Voter ID (EPIC)',
    placeholder: 'e.g., ABC1234567',
    helperText: '3 uppercase letters followed by 7 digits.',
    busLabel: 'Voter ID'
  }
];

export function getIdProofRule(type?: string | null): IdProofRule | undefined {
  if (!type) return undefined;
  const upper = type.trim().toUpperCase().replace(/\s+/g, '_').replace('-', '_');
  return ID_PROOF_OPTIONS.find(opt => opt.value === upper);
}

export function formatIdProofLabel(type?: string | null): string {
  const rule = getIdProofRule(type);
  return rule ? rule.label : (type || 'ID Proof');
}

export function validateIndianMobile(raw?: string | null): { valid: boolean; normalized: string | null; message?: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { valid: true, normalized: null };
  }
  let digits = trimmed.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      valid: false,
      normalized: null,
      message: 'Enter a valid 10-digit Indian mobile number starting with 6-9.'
    };
  }
  return { valid: true, normalized: `+91${digits}` };
}

export function extractIndian10Digits(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function validatePincode(raw?: string | null): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (!/^[1-9]\d{5}$/.test(trimmed)) {
    return 'Pincode must be a valid 6-digit Indian postal code.';
  }
  return null;
}

export function validateIdProofByType(type?: string | null, rawNumber?: string | null): { valid: boolean; normalized: string | null; message?: string } {
  const trimmedType = (type || '').trim().toUpperCase();
  const trimmedNum = (rawNumber || '').trim();
  if (!trimmedNum) {
    return { valid: true, normalized: null };
  }
  if (!trimmedType) {
    return { valid: false, normalized: null, message: 'Please select an ID proof type first.' };
  }
  const upper = trimmedNum.toUpperCase();
  switch (trimmedType) {
    case 'AADHAAR': {
      const compact = upper.replace(/[\s\-]/g, '');
      if (!/^\d{12}$/.test(compact) || compact === '000000000000') {
        return { valid: false, normalized: null, message: 'Aadhaar number must be exactly 12 digits.' };
      }
      return { valid: true, normalized: compact };
    }
    case 'PAN': {
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(upper)) {
        return { valid: false, normalized: null, message: 'PAN must match format ABCDE1234F.' };
      }
      return { valid: true, normalized: upper };
    }
    case 'PASSPORT': {
      const compact = upper.replace(/\s+/g, '');
      if (!/^[A-PR-WY][0-9]{7}$/.test(compact)) {
        return { valid: false, normalized: null, message: 'Passport must be 1 letter (excluding Q, X, Z) + 7 digits (e.g., A1234567).' };
      }
      return { valid: true, normalized: compact };
    }
    case 'DRIVING_LICENCE': {
      const compact = upper.replace(/[\s\-]/g, '');
      if (!/^[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7}$/.test(compact)) {
        return { valid: false, normalized: null, message: 'Driving Licence must match 15-character Indian DL format (e.g., MH1220190012345).' };
      }
      return { valid: true, normalized: compact };
    }
    case 'VOTER_ID': {
      const compact = upper.replace(/[\s\-]/g, '');
      if (!/^[A-Z]{3}[0-9]{7}$/.test(compact)) {
        return { valid: false, normalized: null, message: 'Voter ID (EPIC) must be 3 letters + 7 digits (e.g., ABC1234567).' };
      }
      return { valid: true, normalized: compact };
    }
    default:
      return { valid: false, normalized: null, message: 'Unsupported ID proof type.' };
  }
}

export function maskIdProofNumber(type?: string | null, rawNumber?: string | null): string {
  const num = (rawNumber || '').trim();
  if (!num) return '';
  const upperType = (type || '').trim().toUpperCase();
  const visibleCount = num.length <= 4 ? 1 : 4;
  const tail = num.slice(-visibleCount);
  const maskedLen = Math.max(0, num.length - visibleCount);

  if (upperType === 'AADHAAR' && num.length === 12) {
    return `XXXX XXXX ${tail}`;
  }
  return `${'•'.repeat(maskedLen)}${tail}`;
}

export function computeAgeFromDob(dobStr?: string | null): number | null {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export function normalizeBusGender(gender?: string | null): 'Male' | 'Female' | 'Other' {
  const upper = (gender || '').trim().toUpperCase();
  if (upper === 'FEMALE') return 'Female';
  if (upper === 'OTHER' || upper === 'PREFER_NOT_TO_SAY') return 'Other';
  return 'Male';
}

export function hasActiveBusPreference(prefs?: TravellerPreferences | null): boolean {
  if (!prefs) return false;
  const ac = (prefs.busAcPreference || 'NO_PREFERENCE').toUpperCase();
  const type = (prefs.busTypePreference || 'NO_PREFERENCE').toUpperCase();
  return ac !== 'NO_PREFERENCE' || type !== 'NO_PREFERENCE';
}

export function matchesBusPreferences(bus: any, prefs?: TravellerPreferences | null): { matches: boolean; reasons: string[] } {
  if (!bus || !prefs || !hasActiveBusPreference(prefs)) {
    return { matches: false, reasons: [] };
  }
  const reasons: string[] = [];
  const acPref = (prefs.busAcPreference || 'NO_PREFERENCE').toUpperCase();
  const typePref = (prefs.busTypePreference || 'NO_PREFERENCE').toUpperCase();

  const busTypeText = `${bus?.busType || ''} ${bus?.bus?.busType || ''} ${bus?.bus?.templateId || ''} ${bus?.templateId || ''} ${bus?.bus?.busConfiguration || ''}`.toUpperCase();
  const busIsAc = bus?.hasAc !== undefined
    ? !!bus.hasAc
    : (bus?.bus?.hasAc !== undefined ? !!bus.bus.hasAc : (/AC/.test(busTypeText) && !/NON[\s_-]?AC/.test(busTypeText)));

  if (acPref === 'AC') {
    if (!busIsAc) return { matches: false, reasons: [] };
    reasons.push('AC');
  } else if (acPref === 'NON_AC') {
    if (busIsAc) return { matches: false, reasons: [] };
    reasons.push('Non-AC');
  }

  if (typePref !== 'NO_PREFERENCE') {
    const isSleeper = !!bus?.isSleeper || !!bus?.bus?.isSleeper || /SLEEPER/.test(busTypeText);
    const isSeater = /SEATER/.test(busTypeText);
    const isHybrid = /HYBRID|SEATER_CUM_SLEEPER|SEATER CUM SLEEPER/.test(busTypeText) || (isSleeper && isSeater);

    if (typePref === 'SLEEPER' && !isSleeper) return { matches: false, reasons: [] };
    if (typePref === 'SEATER' && !isSeater && isSleeper) return { matches: false, reasons: [] };
    if (typePref === 'SEATER_CUM_SLEEPER' && !isHybrid) return { matches: false, reasons: [] };

    reasons.push(typePref === 'SEATER_CUM_SLEEPER' ? 'Seater + Sleeper' : (typePref === 'SLEEPER' ? 'Sleeper' : 'Seater'));
  }

  return { matches: reasons.length > 0, reasons };
}

export function hasActiveHotelPreference(prefs?: TravellerPreferences | null): boolean {
  if (!prefs) return false;
  const room = (prefs.hotelRoomTypePreference || 'NO_PREFERENCE').toUpperCase();
  const meal = (prefs.hotelMealPreference || 'NO_PREFERENCE').toUpperCase();
  return room !== 'NO_PREFERENCE' || meal === 'BREAKFAST_INCLUDED' || meal === 'HALF_BOARD';
}

export function matchesHotelPreferences(hotel: any, prefs?: TravellerPreferences | null): { matches: boolean; reasons: string[] } {
  if (!hotel || !prefs) {
    return { matches: false, reasons: [] };
  }
  const haystack = `${hotel?.amenities || ''} ${hotel?.description || ''} ${hotel?.propertyType || ''} ${hotel?.name || ''}`.toLowerCase();
  const reasons: string[] = [];

  const mealPref = (prefs.hotelMealPreference || 'NO_PREFERENCE').toUpperCase();
  if ((mealPref === 'BREAKFAST_INCLUDED' || mealPref === 'HALF_BOARD') && haystack.includes('breakfast')) {
    reasons.push('Breakfast');
  }

  const roomPref = (prefs.hotelRoomTypePreference || 'NO_PREFERENCE').toUpperCase();
  if (roomPref !== 'NO_PREFERENCE' && haystack.includes(roomPref.toLowerCase())) {
    reasons.push(roomPref.charAt(0) + roomPref.slice(1).toLowerCase());
  }

  if (prefs.nonSmokingRoom && (haystack.includes('non-smoking') || haystack.includes('non smoking') || haystack.includes('smoke-free'))) {
    reasons.push('Non-Smoking');
  }

  return { matches: reasons.length > 0, reasons };
}

export function formatClockTime(time24?: string | null, format: string = '12H'): string {
  if (!time24) return '';
  const parts = String(time24).trim().split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (isNaN(h) || isNaN(m)) return String(time24);
  if ((format || '12H').toUpperCase() === '24H') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}
