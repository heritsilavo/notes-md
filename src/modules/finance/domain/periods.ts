import {asISODateTime} from './types';
import type {ISODateTime, TimeRange} from './types';

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function getZonedParts(instant: number, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(instant));
  const values = new Map(parts.map(part => [part.type, Number(part.value)]));
  const required = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;
  if (required.some(part => !Number.isFinite(values.get(part)))) {
    throw new Error('Impossible de lire la date dans le fuseau demandé.');
  }
  return {
    year: values.get('year')!,
    month: values.get('month')!,
    day: values.get('day')!,
    hour: values.get('hour')!,
    minute: values.get('minute')!,
    second: values.get('second')!,
  };
}

function localMidnightAsUtc(parts: Pick<ZonedParts, 'year' | 'month' | 'day'>, timeZone: string): number {
  const localAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
  let candidate = localAsUtc;

  for (let iteration = 0; iteration < 3; iteration += 1) {
    const zoned = getZonedParts(candidate, timeZone);
    const representedLocalAsUtc = Date.UTC(
      zoned.year,
      zoned.month - 1,
      zoned.day,
      zoned.hour,
      zoned.minute,
      zoned.second,
    );
    const offset = representedLocalAsUtc - candidate;
    const adjusted = localAsUtc - offset;
    if (adjusted === candidate) {
      return candidate;
    }
    candidate = adjusted;
  }
  return candidate;
}

function shiftedLocalDate(
  parts: Pick<ZonedParts, 'year' | 'month' | 'day'>,
  dayOffset: number,
): Pick<ZonedParts, 'year' | 'month' | 'day'> {
  const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + dayOffset));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function firstOfMonth(year: number, month: number): Pick<ZonedParts, 'year' | 'month' | 'day'> {
  const normalized = new Date(Date.UTC(year, month - 1, 1));
  return {
    year: normalized.getUTCFullYear(),
    month: normalized.getUTCMonth() + 1,
    day: 1,
  };
}

function payBoundary(year: number, month: number, payDay: number) {
  const first = firstOfMonth(year, month);
  const daysInMonth = new Date(Date.UTC(first.year, first.month, 0)).getUTCDate();
  return {...first, day: Math.min(payDay, daysInMonth)};
}

function rangeFromLocalDates(
  start: Pick<ZonedParts, 'year' | 'month' | 'day'>,
  end: Pick<ZonedParts, 'year' | 'month' | 'day'>,
  timeZone: string,
): TimeRange {
  return {
    startInclusive: asISODateTime(new Date(localMidnightAsUtc(start, timeZone))),
    endExclusive: asISODateTime(new Date(localMidnightAsUtc(end, timeZone))),
  };
}

export function getWeekRangeForInstant(
  instant: ISODateTime,
  timeZone = 'Indian/Antananarivo',
): TimeRange {
  const parts = getZonedParts(Date.parse(instant), timeZone);
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;
  const monday = shiftedLocalDate(parts, -daysSinceMonday);
  const nextMonday = shiftedLocalDate(monday, 7);
  return rangeFromLocalDates(monday, nextMonday, timeZone);
}

export function getLocalDateForInstant(
  instant: ISODateTime,
  timeZone = 'Indian/Antananarivo',
): string {
  const parts = getZonedParts(Date.parse(instant), timeZone);
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

/** Une saisie au jour peut suivre un événement du même jour sans changer sa date locale. */
export function alignDateOnlyTimestamp(value: string | Date, previous: string | Date | null): ISODateTime {
  const instant = asISODateTime(value);
  if (previous === null) {return instant;}
  const prior = asISODateTime(previous);
  return Date.parse(instant) < Date.parse(prior) && getLocalDateForInstant(instant) === getLocalDateForInstant(prior)
    ? prior : instant;
}

export function getWeekStartLocalDateForInstant(
  instant: ISODateTime,
  timeZone = 'Indian/Antananarivo',
): string {
  const parts = getZonedParts(Date.parse(instant), timeZone);
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
  const monday = shiftedLocalDate(parts, -((weekday + 6) % 7));
  return `${String(monday.year).padStart(4, '0')}-${String(monday.month).padStart(2, '0')}-${String(monday.day).padStart(2, '0')}`;
}

export function getPayCycleRangeForInstant(
  instant: ISODateTime,
  payDay = 25,
  timeZone = 'Indian/Antananarivo',
): TimeRange {
  if (!Number.isInteger(payDay) || payDay < 1 || payDay > 31) {
    throw new Error('Le jour de paie doit être un entier compris entre 1 et 31.');
  }
  const parts = getZonedParts(Date.parse(instant), timeZone);
  const thisBoundary = payBoundary(parts.year, parts.month, payDay);
  const start = parts.day >= thisBoundary.day
    ? thisBoundary
    : payBoundary(parts.year, parts.month - 1, payDay);
  const end = payBoundary(start.year, start.month + 1, payDay);
  return rangeFromLocalDates(start, end, timeZone);
}

export function containsInstant(range: TimeRange, instant: ISODateTime): boolean {
  const value = Date.parse(instant);
  return value >= Date.parse(range.startInclusive) && value < Date.parse(range.endExclusive);
}
