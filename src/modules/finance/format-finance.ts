export function formatMoneyMGA(amount: number | null): string {
  if (amount === null) {
    return 'À renseigner';
  }
  const formatted = new Intl.NumberFormat('fr-MG', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formatted} Ar`;
}

/** Date locale AAAA-MM-JJ affichée en français, sans heure (ex. « 28 déc. 2026 »). */
export function formatFinanceDay(localDate: string): string {
  return new Intl.DateTimeFormat('fr-MG', {
    dateStyle: 'medium',
    timeZone: 'Indian/Antananarivo',
  }).format(new Date(`${localDate}T12:00:00.000Z`));
}

export function formatFinanceDate(value: string): string {
  return new Intl.DateTimeFormat('fr-MG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Indian/Antananarivo',
  }).format(new Date(value));
}

export function formatLocalDate(value: string, timeZone = 'Indian/Antananarivo'): string {
  return new Intl.DateTimeFormat('fr-MG', {
    dateStyle: 'medium',
    timeZone,
  }).format(new Date(value));
}

export function transactionLabel(type: string): string {
  switch (type) {
    case 'income':
      return 'Revenu';
    case 'expense':
      return 'Dépense';
    case 'transfer':
      return 'Transfert';
    case 'adjustment':
      return 'Ajustement';
    default:
      return type;
  }
}
