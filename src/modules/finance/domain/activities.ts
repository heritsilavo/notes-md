export type FinanceActivityKind = 'livestock' | 'other';
export type FinanceCycleStatus = 'preparation' | 'active' | 'closed';

export type HeadcountEventType =
  | 'opening'
  | 'addition'
  | 'sale'
  | 'mortality'
  | 'other-exit'
  | 'correction-increase'
  | 'correction-decrease';

export type HeadcountEventInput = {
  type: HeadcountEventType;
  quantity: number;
  happenedAt: string;
  sequence: number;
};

export type HeadcountSummary = {
  status: 'known' | 'unknown';
  openingCount: number | null;
  remainingCount: number | null;
  totalEntered: number | null;
  soldCount: number | null;
  mortalityCount: number | null;
  otherExitCount: number | null;
  mortalityPercent: number | null;
};

const incomingHeadcountTypes = new Set<HeadcountEventType>([
  'opening',
  'addition',
  'correction-increase',
]);

export function calculateHeadcount(events: readonly HeadcountEventInput[]): HeadcountSummary {
  const openingEvents = events.filter(event => event.type === 'opening');
  if (openingEvents.length === 0) {
    return {
      status: 'unknown',
      openingCount: null,
      remainingCount: null,
      totalEntered: null,
      soldCount: null,
      mortalityCount: null,
      otherExitCount: null,
      mortalityPercent: null,
    };
  }
  if (openingEvents.length !== 1) {
    throw new Error('Un cycle ne peut avoir qu’un seul effectif d’ouverture.');
  }

  const ordered = [...events].sort((left, right) =>
    Date.parse(left.happenedAt) - Date.parse(right.happenedAt) || left.sequence - right.sequence,
  );
  const openingIndex = ordered.findIndex(event => event.type === 'opening');
  if (openingIndex !== 0) {
    throw new Error('L’effectif d’ouverture doit précéder les autres mouvements du cycle.');
  }

  let current = 0;
  let openingCount = 0;
  let totalEntered = 0;
  let soldCount = 0;
  let mortalityCount = 0;
  let otherExitCount = 0;

  for (const event of ordered) {
    if (!Number.isSafeInteger(event.quantity) || event.quantity <= 0) {
      throw new Error('Chaque mouvement d’effectif doit porter une quantité entière positive.');
    }
    if (Number.isNaN(Date.parse(event.happenedAt))) {
      throw new Error('La date d’un mouvement d’effectif est invalide.');
    }
    if (!Number.isSafeInteger(event.sequence) || event.sequence < 0) {
      throw new Error('L’ordre d’un mouvement d’effectif est invalide.');
    }

    if (event.type === 'opening') {
      openingCount = event.quantity;
      current = event.quantity;
      totalEntered = event.quantity;
      continue;
    }
    if (incomingHeadcountTypes.has(event.type)) {
      current += event.quantity;
      totalEntered += event.quantity;
      if (!Number.isSafeInteger(current) || !Number.isSafeInteger(totalEntered)) {
        throw new Error('Le total des effectifs dépasse la plage entière sûre.');
      }
      continue;
    }
    if (event.quantity > current) {
      throw new Error('Ce mouvement ferait passer l’effectif restant sous zéro.');
    }
    current -= event.quantity;
    if (event.type === 'sale') {
      soldCount += event.quantity;
    } else if (event.type === 'mortality') {
      mortalityCount += event.quantity;
    } else {
      otherExitCount += event.quantity;
    }
  }

  return {
    status: 'known',
    openingCount,
    remainingCount: current,
    totalEntered,
    soldCount,
    mortalityCount,
    otherExitCount,
    mortalityPercent: totalEntered > 0 ? (mortalityCount / totalEntered) * 100 : null,
  };
}

export type StockMovementType =
  | 'opening'
  | 'purchase'
  | 'consumption'
  | 'adjustment-in'
  | 'adjustment-out';

export type StockMovementInput = {
  id: string;
  type: StockMovementType;
  quantityMilli: number;
  amountMGA: number | null;
  happenedAt: string;
  sequence: number;
};

export type StockMovementValuation = StockMovementInput & {
  allocatedCostMGA: number | null;
};

export type StockValuation = {
  quantityMilli: number;
  valueMGA: number | null;
  movements: StockMovementValuation[];
};

const incomingStockTypes = new Set<StockMovementType>([
  'opening',
  'purchase',
  'adjustment-in',
]);

/** Weighted average in MGA, with quantities stored to 0.001 of the selected unit. */
export function calculateWeightedAverageStock(
  inputMovements: readonly StockMovementInput[],
): StockValuation {
  const movements = [...inputMovements].sort((left, right) =>
    Date.parse(left.happenedAt) - Date.parse(right.happenedAt) || left.sequence - right.sequence,
  );
  let quantityMilli = 0;
  let knownValueMGA = 0;
  let valueKnown = true;
  const valuedMovements: StockMovementValuation[] = [];

  for (const movement of movements) {
    if (!Number.isSafeInteger(movement.quantityMilli) || movement.quantityMilli <= 0) {
      throw new Error('Chaque mouvement de stock doit porter une quantité positive.');
    }
    if (Number.isNaN(Date.parse(movement.happenedAt))) {
      throw new Error('La date d’un mouvement de stock est invalide.');
    }

    if (incomingStockTypes.has(movement.type)) {
      if (movement.amountMGA !== null && (!Number.isSafeInteger(movement.amountMGA) || movement.amountMGA < 0)) {
        throw new Error('Le coût d’entrée du stock doit être un entier MGA positif ou nul.');
      }
      quantityMilli += movement.quantityMilli;
      if (!Number.isSafeInteger(quantityMilli)) {
        throw new Error('La quantité de stock dépasse la plage entière sûre.');
      }
      if (valueKnown && movement.amountMGA !== null) {
        knownValueMGA += movement.amountMGA;
        if (!Number.isSafeInteger(knownValueMGA)) {
          throw new Error('La valeur du stock dépasse la plage entière sûre.');
        }
      } else if (movement.amountMGA === null) {
        valueKnown = false;
      }
      valuedMovements.push({...movement, allocatedCostMGA: movement.amountMGA});
      continue;
    }

    if (movement.quantityMilli > quantityMilli) {
      throw new Error('Cette sortie ferait passer la quantité de stock sous zéro.');
    }
    const allocatedCostMGA = valueKnown && quantityMilli > 0
      ? Math.round((knownValueMGA * movement.quantityMilli) / quantityMilli)
      : null;
    quantityMilli -= movement.quantityMilli;
    if (allocatedCostMGA !== null) {
      knownValueMGA -= allocatedCostMGA;
    }
    if (quantityMilli === 0) {
      knownValueMGA = 0;
      valueKnown = true;
    }
    valuedMovements.push({...movement, allocatedCostMGA});
  }

  return {
    quantityMilli,
    valueMGA: valueKnown ? knownValueMGA : null,
    movements: valuedMovements,
  };
}

export type CycleFinancialSummaryInput = {
  salesRevenueMGA: number;
  soldCount: number;
  directCostsMGA: number;
  stockConsumptionCostsMGA: number;
  costsComplete: boolean;
  closed: boolean;
};

export type CycleFinancialSummary = {
  status: 'unknown' | 'provisional' | 'confirmed';
  salesRevenueMGA: number;
  directCostsMGA: number;
  stockConsumptionCostsMGA: number;
  totalCostsMGA: number | null;
  resultMGA: number | null;
  costPerSoldUnitMGA: number | null;
  breakEvenSoldCount: number | null;
  marginPercent: number | null;
};

export function calculateCycleFinancialSummary(
  input: CycleFinancialSummaryInput,
): CycleFinancialSummary {
  const values = [input.salesRevenueMGA, input.directCostsMGA, input.stockConsumptionCostsMGA];
  if (values.some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new Error('Les montants d’un cycle doivent être des entiers MGA positifs ou nuls.');
  }
  if (!Number.isSafeInteger(input.soldCount) || input.soldCount < 0) {
    throw new Error('Le nombre vendu doit être un entier positif ou nul.');
  }
  const totalCostsMGA = input.costsComplete
    ? input.directCostsMGA + input.stockConsumptionCostsMGA
    : null;
  if (totalCostsMGA !== null && !Number.isSafeInteger(totalCostsMGA)) {
    throw new Error('Le total des coûts dépasse la plage entière sûre.');
  }
  const resultMGA = totalCostsMGA === null ? null : input.salesRevenueMGA - totalCostsMGA;
  return {
    status: totalCostsMGA === null ? 'unknown' : input.closed ? 'confirmed' : 'provisional',
    salesRevenueMGA: input.salesRevenueMGA,
    directCostsMGA: input.directCostsMGA,
    stockConsumptionCostsMGA: input.stockConsumptionCostsMGA,
    totalCostsMGA,
    resultMGA,
    costPerSoldUnitMGA: totalCostsMGA !== null && input.soldCount > 0
      ? Math.round(totalCostsMGA / input.soldCount)
      : null,
    breakEvenSoldCount: totalCostsMGA !== null && input.soldCount > 0 && input.salesRevenueMGA > 0
      ? Math.ceil(totalCostsMGA / (input.salesRevenueMGA / input.soldCount))
      : null,
    marginPercent: totalCostsMGA !== null && input.salesRevenueMGA > 0
      ? (resultMGA! / input.salesRevenueMGA) * 100
      : null,
  };
}

export type CapacityScenarioInput = {
  startingCount: number;
  mortalityPercent: number | null;
  salePricePerUnitMGA: number | null;
  purchaseCostPerUnitMGA: number | null;
  starterCostsMGA: number | null;
};

export type CapacityScenario = {
  startingCount: number;
  expectedMortalityCount: number | null;
  expectedSoldCount: number | null;
  estimatedRevenueMGA: number | null;
  estimatedCostsMGA: number | null;
  estimatedResultMGA: number | null;
  breakEvenSoldCount: number | null;
  restartCashMGA: number | null;
};

export function simulateCapacity(input: CapacityScenarioInput): CapacityScenario {
  if (!Number.isSafeInteger(input.startingCount) || input.startingCount <= 0) {
    throw new Error('La capacité de départ doit être un entier positif.');
  }
  if (input.mortalityPercent !== null &&
    (!Number.isFinite(input.mortalityPercent) || input.mortalityPercent < 0 || input.mortalityPercent > 100)) {
    throw new Error('La mortalité simulée doit être comprise entre 0 et 100 %.');
  }
  for (const amount of [input.salePricePerUnitMGA, input.purchaseCostPerUnitMGA, input.starterCostsMGA]) {
    if (amount !== null && (!Number.isSafeInteger(amount) || amount < 0)) {
      throw new Error('Les hypothèses de coût et de vente doivent être des entiers MGA positifs ou nuls.');
    }
  }
  const expectedMortalityCount = input.mortalityPercent === null
    ? null
    : Math.round(input.startingCount * input.mortalityPercent / 100);
  const expectedSoldCount = expectedMortalityCount === null
    ? null
    : input.startingCount - expectedMortalityCount;
  const estimatedRevenueMGA = expectedSoldCount !== null && input.salePricePerUnitMGA !== null
    ? expectedSoldCount * input.salePricePerUnitMGA
    : null;
  const restartCashMGA = input.purchaseCostPerUnitMGA !== null && input.starterCostsMGA !== null
    ? input.startingCount * input.purchaseCostPerUnitMGA + input.starterCostsMGA
    : null;
  const estimatedCostsMGA = restartCashMGA;
  const estimatedResultMGA = estimatedRevenueMGA !== null && estimatedCostsMGA !== null
    ? estimatedRevenueMGA - estimatedCostsMGA
    : null;
  const breakEvenSoldCount = estimatedCostsMGA !== null && input.salePricePerUnitMGA !== null && input.salePricePerUnitMGA > 0
    ? Math.ceil(estimatedCostsMGA / input.salePricePerUnitMGA)
    : null;
  return {
    startingCount: input.startingCount,
    expectedMortalityCount,
    expectedSoldCount,
    estimatedRevenueMGA,
    estimatedCostsMGA,
    estimatedResultMGA,
    breakEvenSoldCount,
    restartCashMGA,
  };
}
