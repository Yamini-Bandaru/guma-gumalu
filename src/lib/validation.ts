export function normalizeIndianPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let tenDigits = digits;
  if (digits.length === 12 && digits.startsWith('91')) {
    tenDigits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    tenDigits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return tenDigits;
}

export function formatIndianPhoneDisplay(tenDigits: string): string {
  const clean = normalizeIndianPhone(tenDigits);
  if (!clean) return tenDigits;
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function normalizeWhatsappNumber(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function formatWhatsappDisplay(input: string): string {
  const digits = normalizeWhatsappNumber(input);
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function getIstNowParts(): {
  dateStr: string;
  timeStr: string;
  minutesSinceMidnight: number;
} {
  const now = new Date();
  const istFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = istFormatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  let hour = get('hour');
  if (hour === '24') hour = '00';
  const minute = get('minute');

  const hNum = parseInt(hour, 10);
  const mNum = parseInt(minute, 10);
  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}`,
    minutesSinceMidnight: hNum * 60 + mNum,
  };
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr ?? '0', 10);
  const m = parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function format12Hour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr ?? '0', 10);
  const m = mStr ?? '00';
  const suffix = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${m} ${suffix}`;
}

export function computeIstStatus(settings: {
  openTimeIst: string;
  closeTimeIst: string;
  isTemporarilyClosed: boolean;
  closureNote: string;
}) {
  const { dateStr, timeStr, minutesSinceMidnight } = getIstNowParts();
  const openMin = timeToMinutes(settings.openTimeIst);
  const closeMin = timeToMinutes(settings.closeTimeIst);

  if (settings.isTemporarilyClosed) {
    return {
      isOpen: false,
      currentTimeIst: format12Hour(timeStr),
      currentDateIst: dateStr,
      statusLabel: 'Temporarily Closed',
      nextNote: settings.closureNote || 'Temporarily closed for holiday or maintenance.',
    };
  }

  const isOpen = minutesSinceMidnight >= openMin && minutesSinceMidnight <= closeMin;
  return {
    isOpen,
    currentTimeIst: format12Hour(timeStr),
    currentDateIst: dateStr,
    statusLabel: isOpen ? 'Open Now' : 'Closed Now',
    nextNote: isOpen
      ? `Open until ${format12Hour(settings.closeTimeIst)} IST`
      : `Opens at ${format12Hour(settings.openTimeIst)} IST`,
  };
}

export function validatePickupDateTime(
  pickupDate: string,
  pickupTime: string,
  settings: {
    openTimeIst: string;
    closeTimeIst: string;
    isTemporarilyClosed: boolean;
    closureNote: string;
  }
): { valid: boolean; error?: string } {
  if (settings.isTemporarilyClosed) {
    return {
      valid: false,
      error: settings.closureNote || 'Pickup pre-orders are paused while the restaurant is temporarily closed.',
    };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
    return { valid: false, error: 'Please select a valid pickup date.' };
  }
  if (!/^\d{2}:\d{2}$/.test(pickupTime)) {
    return { valid: false, error: 'Please select a valid pickup time.' };
  }

  const { dateStr: todayIst, minutesSinceMidnight: nowMin } = getIstNowParts();
  if (pickupDate < todayIst) {
    return { valid: false, error: 'Pickup date cannot be in the past.' };
  }

  const maxDateObj = new Date(`${todayIst}T00:00:00Z`);
  maxDateObj.setUTCDate(maxDateObj.getUTCDate() + 7);
  const maxDateStr = maxDateObj.toISOString().slice(0, 10);
  if (pickupDate > maxDateStr) {
    return { valid: false, error: 'Pickup pre-orders can be scheduled up to 7 days in advance.' };
  }

  const slotMin = timeToMinutes(pickupTime);
  const openMin = timeToMinutes(settings.openTimeIst);
  const closeMin = timeToMinutes(settings.closeTimeIst);

  if (slotMin < openMin || slotMin > closeMin) {
    return {
      valid: false,
      error: `Pickup time must be within restaurant operating hours (${format12Hour(settings.openTimeIst)} – ${format12Hour(settings.closeTimeIst)} IST).`,
    };
  }

  if (pickupDate === todayIst && slotMin < nowMin + 15) {
    return {
      valid: false,
      error: 'Please select a pickup time at least 15 minutes from current IST time.',
    };
  }

  return { valid: true };
}

export function getIstYear(): number {
  const { dateStr } = getIstNowParts();
  return parseInt(dateStr.slice(0, 4), 10);
}

export function isBirthdayWithinWindow(birthdayStr: string, validityDays: number): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) return false;
  const { dateStr: todayIst } = getIstNowParts();
  const [, bMonthStr, bDayStr] = birthdayStr.split('-');
  const [tYearStr, tMonthStr, tDayStr] = todayIst.split('-');

  const tYear = parseInt(tYearStr, 10);
  const todayUtc = Date.UTC(tYear, parseInt(tMonthStr, 10) - 1, parseInt(tDayStr, 10));
  const bMonth = parseInt(bMonthStr, 10) - 1;
  const bDay = parseInt(bDayStr, 10);

  const halfWindow = Math.max(0, Math.floor(validityDays / 2));
  const candidateYears = [tYear - 1, tYear, tYear + 1];

  for (const year of candidateYears) {
    const bUtc = Date.UTC(year, bMonth, bDay);
    const diffDays = Math.abs(todayUtc - bUtc) / (1000 * 60 * 60 * 24);
    if (diffDays <= halfWindow) {
      return true;
    }
  }
  return false;
}
