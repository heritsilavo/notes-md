import type {
  NonNegativeAmountMGA,
  MoneyMGA,
  PositiveAmountMGA,
} from './money';

declare const isoDateTime: unique symbol;
declare const localDate: unique symbol;

export type ISODateTime = string & {readonly [isoDateTime]: true};
export type LocalDate = string & {readonly [localDate]: true};

export function asISODateTime(value: string | Date): ISODateTime {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('La date doit être un instant valide.');
  }
  return date.toISOString() as ISODateTime;
}

export function asLocalDate(value: string): LocalDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('La date locale doit utiliser le format AAAA-MM-JJ.');
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    throw new Error('La date locale n’existe pas.');
  }
  return value as LocalDate;
}

export type FinancialAccountKind =
  | 'cash'
  | 'bank'
  | 'mobile-money'
  | 'business'
  | 'custom';

export type FinancialAccount = {
  id: string;
  name: string;
  kind: FinancialAccountKind;
  openingBalanceMGA: MoneyMGA | null;
  openingAt: ISODateTime | null;
  active: boolean;
};

type FinancialTransactionBase = {
  id: string;
  occurredAt: ISODateTime;
  amountMGA: PositiveAmountMGA;
  status: 'effective' | 'cancelled';
  categoryId?: string | null;
  description?: string;
};

export type FinancialTransaction =
  | (FinancialTransactionBase & {
      type: 'income';
      accountId: string;
    })
  | (FinancialTransactionBase & {
      type: 'expense';
      accountId: string;
    })
  | (FinancialTransactionBase & {
      type: 'transfer';
      sourceAccountId: string;
      destinationAccountId: string;
    })
  | (FinancialTransactionBase & {
      type: 'adjustment';
      accountId: string;
      direction: 'increase' | 'decrease';
      justification: string;
    });

export type WithoutTransactionId<T> = T extends unknown ? Omit<T, 'id'> : never;
export type NewFinancialTransaction = WithoutTransactionId<FinancialTransaction>;

export function assertFinancialTransaction(
  transaction: FinancialTransaction | NewFinancialTransaction,
): void {
  const candidate = transaction as FinancialTransaction;
  if ('id' in candidate && !candidate.id.trim()) {
    throw new Error('Une transaction doit avoir un identifiant non vide.');
  }
  if (!Number.isSafeInteger(candidate.amountMGA) || candidate.amountMGA <= 0) {
    throw new Error('Un montant de transaction doit être un entier positif sûr.');
  }
  if (Number.isNaN(Date.parse(candidate.occurredAt))) {
    throw new Error('La date de transaction doit être un instant valide.');
  }
  if (candidate.status !== 'effective' && candidate.status !== 'cancelled') {
    throw new Error('Statut de transaction Finance inconnu.');
  }
  if ((candidate.type === 'income' || candidate.type === 'expense') && !candidate.accountId) {
    throw new Error('Une transaction exige un compte.');
  }
  if (
    candidate.type === 'transfer' &&
    (!candidate.sourceAccountId ||
      !candidate.destinationAccountId ||
      candidate.sourceAccountId === candidate.destinationAccountId)
  ) {
    throw new Error('Un transfert exige deux comptes distincts.');
  }
  if (candidate.type === 'adjustment') {
    if (!candidate.accountId) {
      throw new Error('Un ajustement exige un compte.');
    }
    if (!candidate.justification.trim()) {
      throw new Error('Un ajustement de solde doit être justifié.');
    }
  }
}

export type PlannedFinancialTransaction = {
  id: string;
  dueAt: ISODateTime;
  amountMGA: PositiveAmountMGA;
  type: 'income' | 'expense';
  accountId: string | null;
  categoryId: string | null;
  description: string;
  status: 'planned' | 'paid' | 'cancelled' | 'skipped';
  matchedTransactionId: string | null;
  recurringRuleId?: string | null;
  occurrenceKey?: string | null;
};

export type SavingsGoalKind = 'emergency' | 'project' | 'custom';

export type SavingsGoal = {
  id: string;
  name: string;
  kind: SavingsGoalKind;
  targetMGA: PositiveAmountMGA | null;
  targetDate: LocalDate | null;
  active: boolean;
};

export type SavingsAllocationEventType =
  | 'opening'
  | 'contribution'
  | 'release'
  | 'reallocation-in'
  | 'reallocation-out'
  | 'reversal';

export type SavingsAllocationEvent = {
  id: string;
  goalId: string;
  accountId: string;
  type: SavingsAllocationEventType;
  amountMGA: PositiveAmountMGA;
  happenedAt: ISODateTime;
  groupId: string | null;
  relatedTransactionId: string | null;
  reversalOfEventId: string | null;
  reason: string | null;
};

export type PlannedSavingsAllocation = {
  id: string;
  goalId: string;
  accountId: string;
  amountMGA: PositiveAmountMGA;
  dueOn: LocalDate;
  status: 'planned' | 'applied' | 'cancelled';
  reason: string;
  appliedEventId: string | null;
};

export type RecurringCadence = 'weekly' | 'monthly';

export type FinanceRecurringRule = {
  id: string;
  name: string;
  amountMGA: PositiveAmountMGA | null;
  cadence: RecurringCadence;
  intervalCount: number;
  anchorDay: number | null;
  nextDueOn: LocalDate;
  accountId: string;
  categoryId: string | null;
  description: string;
  active: boolean;
};

/** Cycle de paie identifié par le mois (AAAA-MM) où il commence, quel que soit le jour de paie. */
export type PayCycleKey = string;

export function asPayCycleKey(value: string): PayCycleKey {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new Error('Le cycle de paie doit être au format AAAA-MM.');
  }
  return value;
}

export type CycleBudget = {
  id: string;
  cycleKey: PayCycleKey;
  categoryId: string;
  allocatedMGA: NonNegativeAmountMGA;
};

export type TimeRange = {
  startInclusive: ISODateTime;
  endExclusive: ISODateTime;
};

export type BalanceResult =
  | {status: 'known'; amountMGA: MoneyMGA}
  | {status: 'unknown'; reason: 'opening-balance-required'};
