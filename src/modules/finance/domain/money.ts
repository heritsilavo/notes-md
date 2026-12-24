declare const moneyMGA: unique symbol;
declare const positiveAmountMGA: unique symbol;
declare const nonNegativeAmountMGA: unique symbol;

export type MoneyMGA = number & {readonly [moneyMGA]: true};
export type PositiveAmountMGA = MoneyMGA & {
  readonly [positiveAmountMGA]: true;
};
export type NonNegativeAmountMGA = MoneyMGA & {
  readonly [nonNegativeAmountMGA]: true;
};

export function asMoneyMGA(value: number): MoneyMGA {
  if (!Number.isSafeInteger(value)) {
    throw new Error('Un montant MGA doit être un entier sûr.');
  }
  return value as MoneyMGA;
}

export function asPositiveAmountMGA(value: number): PositiveAmountMGA {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error('Un montant de transaction doit être un entier positif sûr.');
  }
  return value as PositiveAmountMGA;
}

export function asNonNegativeAmountMGA(value: number): NonNegativeAmountMGA {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('Un montant MGA doit être un entier sûr positif ou nul.');
  }
  return value as NonNegativeAmountMGA;
}

export function addMoneyMGA(left: MoneyMGA, right: MoneyMGA): MoneyMGA {
  return asMoneyMGA(left + right);
}
