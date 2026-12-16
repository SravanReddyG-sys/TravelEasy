export type BookingTimeState = 'UPCOMING' | 'ONGOING' | 'COMPLETED' | null;

export interface BookingTimeBadge {
  label: string;
  badgeClass: string;
  iconClass: string;
}

export interface EvaluatedBookingLifecycle {
  effectiveStatus: string;
  timeState: BookingTimeState;
  timeBadge: BookingTimeBadge | null;
  isUpcoming: boolean;
  isOngoing: boolean;
  isCompleted: boolean;
  isCancellable: boolean;
  travelDateIso?: string | null;
  departureTimeDisplay?: string;
}

export function getTodayLocalIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateParts(raw?: string | null): [number, number, number] | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  const match = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return null;
  }
  const y = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const d = parseInt(match[3], 10);
  if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) {
    return null;
  }
  return [y, m, d];
}

export function normalizeIsoDate(raw?: string | null): string | null {
  const parts = parseLocalDateParts(raw);
  if (!parts) {
    return null;
  }
  return `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
}

function parseClockTimeParts(raw?: string | null): [number, number] | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  const clean = raw.trim();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hour = parseInt(match12[1], 10);
    const minute = parseInt(match12[2], 10);
    const meridiem = match12[3].toUpperCase();
    if (meridiem === 'PM' && hour < 12) hour += 12;
    if (meridiem === 'AM' && hour === 12) hour = 0;
    return [hour, minute];
  }
  const match24 = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match24) {
    return [parseInt(match24[1], 10), parseInt(match24[2], 10)];
  }
  return null;
}

function parseLocalDateTime(raw?: string | null): Date | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  const match = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) {
    return null;
  }
  return new Date(
    parseInt(match[1], 10),
    parseInt(match[2], 10) - 1,
    parseInt(match[3], 10),
    parseInt(match[4], 10),
    parseInt(match[5], 10),
    match[6] ? parseInt(match[6], 10) : 0,
    0
  );
}

export function formatShort12hTime(raw?: string | null): string {
  const parts = parseClockTimeParts(raw);
  if (!parts) {
    return '';
  }
  const [hour24, minute] = parts;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

export function extractBusTravelDateIsoFromBooking(b: any): string | null {
  const directCandidates = [b?.travelDate, b?.departureDate, b?.journeyDate, b?.schedule?.travelDate];
  for (const candidate of directCandidates) {
    const iso = normalizeIsoDate(candidate);
    if (iso) {
      return iso;
    }
  }
  const details = typeof b?.detailsJson === 'string' ? b.detailsJson : '';
  if (details) {
    const match = details.match(/(?:Journey\s+Date|Travel\s+Date|(?:^|\|)\s*Date)\s*:\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/i);
    if (match) {
      return match[1];
    }
    try {
      const parsedJson = JSON.parse(details);
      const jsonDate = parsedJson?.travelDate || parsedJson?.journeyDate || parsedJson?.date;
      const iso = normalizeIsoDate(jsonDate);
      if (iso) {
        return iso;
      }
    } catch {
      // Ignore non-JSON details
    }
  }
  return null;
}

export function evaluateBusBookingLifecycle(b: any, now: Date = new Date()): EvaluatedBookingLifecycle {
  const rawStatus = (b?.status || 'CONFIRMED').toString().trim().toUpperCase();
  const travelDateIso = extractBusTravelDateIsoFromBooking(b);
  const depDisplay = formatShort12hTime(b?.departureTime);
  const arrDisplay = formatShort12hTime(b?.arrivalTime);
  const departureTimeDisplay = depDisplay && arrDisplay
    ? `${depDisplay} – ${arrDisplay}`
    : (depDisplay || '');

  if (rawStatus === 'CANCELLED' || rawStatus === 'EXPIRED' || rawStatus === 'FAILED') {
    return {
      effectiveStatus: rawStatus,
      timeState: null,
      timeBadge: null,
      isUpcoming: false,
      isOngoing: false,
      isCompleted: false,
      isCancellable: false,
      travelDateIso,
      departureTimeDisplay
    };
  }

  if (rawStatus === 'COMPLETED') {
    return {
      effectiveStatus: 'COMPLETED',
      timeState: 'COMPLETED',
      timeBadge: null,
      isUpcoming: false,
      isOngoing: false,
      isCompleted: true,
      isCancellable: false,
      travelDateIso,
      departureTimeDisplay
    };
  }

  let depDateTime = parseLocalDateTime(b?.departureDateTime);
  if (!depDateTime && travelDateIso) {
    const dParts = parseLocalDateParts(travelDateIso)!;
    const tParts = parseClockTimeParts(b?.departureTime);
    depDateTime = tParts
      ? new Date(dParts[0], dParts[1] - 1, dParts[2], tParts[0], tParts[1], 0, 0)
      : new Date(dParts[0], dParts[1] - 1, dParts[2], 23, 59, 59, 999);
  }

  let arrDateTime = parseLocalDateTime(b?.arrivalDateTime);
  if (!arrDateTime) {
    const arrIso = normalizeIsoDate(b?.arrivalDate) || travelDateIso;
    if (arrIso) {
      const aParts = parseLocalDateParts(arrIso)!;
      const aTime = parseClockTimeParts(b?.arrivalTime);
      const dTime = parseClockTimeParts(b?.departureTime);
      if (aTime) {
        arrDateTime = new Date(aParts[0], aParts[1] - 1, aParts[2], aTime[0], aTime[1], 0, 0);
        if (!b?.arrivalDate && dTime && (aTime[0] * 60 + aTime[1]) < (dTime[0] * 60 + dTime[1])) {
          arrDateTime.setDate(arrDateTime.getDate() + 1);
        }
      } else {
        arrDateTime = new Date(aParts[0], aParts[1] - 1, aParts[2], 23, 59, 59, 999);
      }
    }
  }

  const nowMs = now.getTime();
  const isCompletedByTime = arrDateTime ? nowMs >= arrDateTime.getTime() : false;
  if (isCompletedByTime) {
    return {
      effectiveStatus: 'COMPLETED',
      timeState: 'COMPLETED',
      timeBadge: null,
      isUpcoming: false,
      isOngoing: false,
      isCompleted: true,
      isCancellable: false,
      travelDateIso,
      departureTimeDisplay
    };
  }

  const isDeparted = depDateTime ? nowMs >= depDateTime.getTime() : false;
  if (isDeparted) {
    return {
      effectiveStatus: 'CONFIRMED',
      timeState: 'ONGOING',
      timeBadge: {
        label: 'Ongoing',
        badgeClass: 'time-badge-ongoing',
        iconClass: 'fa-solid fa-route'
      },
      isUpcoming: false,
      isOngoing: true,
      isCompleted: false,
      isCancellable: false,
      travelDateIso,
      departureTimeDisplay
    };
  }

  return {
    effectiveStatus: 'CONFIRMED',
    timeState: 'UPCOMING',
    timeBadge: {
      label: 'Upcoming',
      badgeClass: 'time-badge-upcoming',
      iconClass: 'fa-regular fa-clock'
    },
    isUpcoming: true,
    isOngoing: false,
    isCompleted: false,
    isCancellable: true,
    travelDateIso,
    departureTimeDisplay
  };
}

export function evaluateHotelBookingLifecycle(
  rawStatus?: string | null,
  checkInIso?: string | null,
  checkOutIso?: string | null,
  now: Date = new Date()
): EvaluatedBookingLifecycle {
  const status = (rawStatus || 'CONFIRMED').toUpperCase().trim();
  const normCheckIn = normalizeIsoDate(checkInIso);
  const normCheckOut = normalizeIsoDate(checkOutIso);
  const todayIso = getTodayLocalIsoDate(now);

  if (status === 'CANCELLED' || status === 'NO_SHOW' || status === 'EXPIRED' || status === 'FAILED') {
    return {
      effectiveStatus: status,
      timeState: null,
      timeBadge: null,
      isUpcoming: false,
      isOngoing: false,
      isCompleted: false,
      isCancellable: false
    };
  }

  if (status === 'COMPLETED' || status === 'CHECKED_OUT') {
    return {
      effectiveStatus: status,
      timeState: 'COMPLETED',
      timeBadge: status === 'CHECKED_OUT'
        ? {
            label: 'Completed',
            badgeClass: 'time-badge-completed',
            iconClass: 'fa-solid fa-circle-check'
          }
        : null,
      isUpcoming: false,
      isOngoing: false,
      isCompleted: true,
      isCancellable: false
    };
  }

  if (normCheckOut && todayIso > normCheckOut) {
    return {
      effectiveStatus: 'COMPLETED',
      timeState: 'COMPLETED',
      timeBadge: null,
      isUpcoming: false,
      isOngoing: false,
      isCompleted: true,
      isCancellable: false
    };
  }

  if (status === 'CHECKED_IN') {
    return {
      effectiveStatus: 'CHECKED_IN',
      timeState: 'ONGOING',
      timeBadge: {
        label: 'Ongoing',
        badgeClass: 'time-badge-ongoing',
        iconClass: 'fa-solid fa-bed'
      },
      isUpcoming: false,
      isOngoing: true,
      isCompleted: false,
      isCancellable: false
    };
  }

  // CONFIRMED hotel stay: Option A check-in cutoff at 14:00 local/IST
  let checkInElapsed = false;
  if (normCheckIn) {
    const parts = parseLocalDateParts(normCheckIn)!;
    const scheduledCheckIn = new Date(parts[0], parts[1] - 1, parts[2], 14, 0, 0, 0);
    checkInElapsed = now.getTime() >= scheduledCheckIn.getTime();
  }

  if (checkInElapsed) {
    return {
      effectiveStatus: 'CONFIRMED',
      timeState: 'ONGOING',
      timeBadge: {
        label: 'Ongoing',
        badgeClass: 'time-badge-ongoing',
        iconClass: 'fa-solid fa-bed'
      },
      isUpcoming: false,
      isOngoing: true,
      isCompleted: false,
      isCancellable: false
    };
  }

  return {
    effectiveStatus: 'CONFIRMED',
    timeState: 'UPCOMING',
    timeBadge: {
      label: 'Upcoming',
      badgeClass: 'time-badge-upcoming',
      iconClass: 'fa-regular fa-clock'
    },
    isUpcoming: true,
    isOngoing: false,
    isCompleted: false,
    isCancellable: true
  };
}
