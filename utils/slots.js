/**
 * Time-slot helpers. Dates are "YYYY-MM-DD" and times "HH:MM" strings in the
 * salon's own timezone (SALON_TIMEZONE), which avoids server/browser timezone drift.
 */

export const SALON_TZ = () => process.env.SALON_TIMEZONE || 'UTC';

export const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : NaN;
};

export const fromMinutes = (n) =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

export const isValidDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

const toUTC = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const dayDiff = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);

export const addDays = (s, n) => new Date(toUTC(s) + n * 86400000).toISOString().slice(0, 10);

export const weekdayOf = (s) =>
  new Date(toUTC(s)).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });

/** Current date and minutes-past-midnight in the salon's timezone. */
export function salonNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: SALON_TZ(),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/**
 * Builds the bookable slots for a date.
 * @returns {{ closed: boolean, reason?: string, slots: { time: string, available: boolean }[] }}
 */
export function buildSlots({ date, hours = [], settings = {}, bookedCounts = {}, now = salonNow() }) {
  const slotMinutes = settings.slotMinutes || 30;
  const capacity = Math.max(1, settings.capacity || 1);
  const leadMinutes = Math.max(0, settings.leadHours ?? 2) * 60;
  const maxDays = settings.maxDaysAhead || 30;

  const offset = dayDiff(now.date, date);
  if (offset < 0) return { closed: true, reason: 'This date has passed.', slots: [] };
  if (offset > maxDays) return { closed: true, reason: `Bookings open up to ${maxDays} days ahead.`, slots: [] };

  const day = hours.find((h) => h.day === weekdayOf(date));
  if (!day || day.closed) return { closed: true, reason: 'The salon is closed on this day.', slots: [] };

  const open = toMinutes(day.open);
  const close = toMinutes(day.close);
  if (!Number.isFinite(open) || !Number.isFinite(close) || close <= open) {
    return { closed: true, reason: 'The salon is closed on this day.', slots: [] };
  }

  const earliest = now.minutes + leadMinutes - offset * 1440; // minutes on `date`
  const slots = [];
  for (let t = open; t + slotMinutes <= close; t += slotMinutes) {
    const time = fromMinutes(t);
    const available = t >= earliest && (bookedCounts[time] || 0) < capacity;
    slots.push({ time, available });
  }
  return { closed: false, slots };
}
