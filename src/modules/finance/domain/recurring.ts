import {asISODateTime, asLocalDate} from './types';
import type {LocalDate, RecurringCadence, ISODateTime} from './types';

export function advanceRecurringDate(
  currentDate: LocalDate,
  cadence: RecurringCadence,
  intervalCount: number,
  anchorDay: number | null = null,
): LocalDate {
  if (!Number.isSafeInteger(intervalCount) || intervalCount < 1) {
    throw new Error('La fréquence doit avancer d’au moins une période.');
  }
  const [year, month, day] = currentDate.split('-').map(Number);
  if (cadence === 'weekly') {
    const next = new Date(Date.UTC(year, month - 1, day + intervalCount * 7));
    return asLocalDate(
      `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`,
    );
  }

  const monthIndex = year * 12 + month - 1 + intervalCount;
  const nextYear = Math.floor(monthIndex / 12);
  const nextMonth = monthIndex % 12;
  const lastDay = new Date(Date.UTC(nextYear, nextMonth + 1, 0)).getUTCDate();
  return asLocalDate(
    `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(Math.min(anchorDay ?? day, lastDay)).padStart(2, '0')}`,
  );
}

export function recurringDateToInstant(value: LocalDate): ISODateTime {
  return asISODateTime(new Date(`${value}T12:00:00.000Z`));
}
