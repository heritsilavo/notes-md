export function formatMoneyMGA(amount: number | null): string {
  if (amount === null) {
    return 'À renseigner';
  }
  const formatted = new Intl.NumberFormat('fr-MG', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formatted} Ar`;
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
