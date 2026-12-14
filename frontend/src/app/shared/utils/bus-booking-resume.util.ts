export const BUS_BOOKING_RESUME_STORAGE_KEY = 'traveleasy_bus_booking_resume';
const BUS_BOOKING_RESUME_TTL_MS = 30 * 60 * 1000;

export interface BusBookingResumeState {
  origin: string;
  destination: string;
  travelDate: string;
  scheduleId: number;
  schedule: any;
  selectedSeats: string[];
  boardingPoint: string;
  droppingPoint: string;
  fromOrder: number | null;
  toOrder: number | null;
  targetStage: 1 | 2;
  savedAt: string;
}

function getSessionStorageSafe(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

export function saveBusBookingResumeState(state: Omit<BusBookingResumeState, 'savedAt'>): void {
  const storage = getSessionStorageSafe();
  if (!storage) return;
  try {
    const payload: BusBookingResumeState = {
      ...state,
      selectedSeats: Array.isArray(state.selectedSeats) ? [...state.selectedSeats] : [],
      savedAt: new Date().toISOString()
    };
    storage.setItem(BUS_BOOKING_RESUME_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors (e.g. private browsing quota)
  }
}

export function loadBusBookingResumeState(): BusBookingResumeState | null {
  const storage = getSessionStorageSafe();
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(BUS_BOOKING_RESUME_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as BusBookingResumeState;
    if (
      !parsed ||
      !parsed.scheduleId ||
      !parsed.schedule ||
      !Array.isArray(parsed.selectedSeats) ||
      parsed.selectedSeats.length === 0
    ) {
      clearBusBookingResumeState();
      return null;
    }

    const savedTime = parsed.savedAt ? new Date(parsed.savedAt).getTime() : NaN;
    if (!Number.isFinite(savedTime) || Date.now() - savedTime > BUS_BOOKING_RESUME_TTL_MS) {
      clearBusBookingResumeState();
      return null;
    }

    return parsed;
  } catch {
    clearBusBookingResumeState();
    return null;
  }
}

export function clearBusBookingResumeState(): void {
  const storage = getSessionStorageSafe();
  if (!storage) return;
  try {
    storage.removeItem(BUS_BOOKING_RESUME_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
