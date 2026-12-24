import {
  calculateCycleFinancialSummary,
  calculateHeadcount,
  calculateWeightedAverageStock,
  simulateCapacity,
} from '../src/modules/finance/domain/activities';
import {alignDateOnlyTimestamp} from '../src/modules/finance/domain/periods';

describe('Finance activity calculations', () => {
  it('orders day-based events without allowing an earlier local date', () => {
    const latest = '2026-12-24T12:00:00.000Z';
    expect(alignDateOnlyTimestamp('2026-12-24T06:00:00.000Z', latest)).toBe(latest);
    expect(alignDateOnlyTimestamp('2026-12-23T06:00:00.000Z', latest)).toBe('2026-12-23T06:00:00.000Z');
    expect(alignDateOnlyTimestamp('2026-12-24T13:00:00.000Z', latest)).toBe('2026-12-24T13:00:00.000Z');
    expect(alignDateOnlyTimestamp('2026-12-24T06:00:00.000Z', null)).toBe('2026-12-24T06:00:00.000Z');
  });
  it('reconciles opening headcount, additions, sales, mortality, and remaining units', () => {
    const summary = calculateHeadcount([
      {type: 'opening', quantity: 50, happenedAt: '2026-12-01T10:00:00.000Z', sequence: 1},
      {type: 'addition', quantity: 10, happenedAt: '2026-12-02T10:00:00.000Z', sequence: 2},
      {type: 'mortality', quantity: 3, happenedAt: '2026-12-03T10:00:00.000Z', sequence: 3},
      {type: 'sale', quantity: 12, happenedAt: '2026-12-04T10:00:00.000Z', sequence: 4},
    ]);

    expect(summary).toMatchObject({
      status: 'known',
      openingCount: 50,
      totalEntered: 60,
      soldCount: 12,
      mortalityCount: 3,
      remainingCount: 45,
    });
    expect(summary.mortalityPercent).toBe(5);
  });

  it('rejects a headcount movement that would create negative stock', () => {
    expect(() => calculateHeadcount([
      {type: 'opening', quantity: 5, happenedAt: '2026-12-01T10:00:00.000Z', sequence: 1},
      {type: 'sale', quantity: 6, happenedAt: '2026-12-02T10:00:00.000Z', sequence: 2},
    ])).toThrow('effectif restant sous zéro');
  });

  it('values stock consumption at the moving weighted average cost', () => {
    const valuation = calculateWeightedAverageStock([
      {id: 'opening', type: 'opening', quantityMilli: 10_000, amountMGA: 1_000, happenedAt: '2026-12-01T10:00:00.000Z', sequence: 1},
      {id: 'purchase', type: 'purchase', quantityMilli: 10_000, amountMGA: 1_500, happenedAt: '2026-12-02T10:00:00.000Z', sequence: 2},
      {id: 'use', type: 'consumption', quantityMilli: 8_000, amountMGA: null, happenedAt: '2026-12-03T10:00:00.000Z', sequence: 3},
    ]);

    expect(valuation.quantityMilli).toBe(12_000);
    expect(valuation.valueMGA).toBe(1_500);
    expect(valuation.movements[2].allocatedCostMGA).toBe(1_000);
  });

  it('keeps stock valuation unknown when the opening inventory has no confirmed cost', () => {
    const valuation = calculateWeightedAverageStock([
      {id: 'opening', type: 'opening', quantityMilli: 5_000, amountMGA: null, happenedAt: '2026-12-01T10:00:00.000Z', sequence: 1},
      {id: 'use', type: 'consumption', quantityMilli: 2_000, amountMGA: null, happenedAt: '2026-12-02T10:00:00.000Z', sequence: 2},
    ]);

    expect(valuation.valueMGA).toBeNull();
    expect(valuation.movements[1].allocatedCostMGA).toBeNull();
  });

  it('separates provisional results from results with incomplete costs', () => {
    const provisional = calculateCycleFinancialSummary({
      salesRevenueMGA: 225_000,
      soldCount: 45,
      directCostsMGA: 30_000,
      stockConsumptionCostsMGA: 100_000,
      costsComplete: true,
      closed: false,
    });
    const unknown = calculateCycleFinancialSummary({
      salesRevenueMGA: 225_000,
      soldCount: 45,
      directCostsMGA: 30_000,
      stockConsumptionCostsMGA: 0,
      costsComplete: false,
      closed: true,
    });

    expect(provisional).toMatchObject({status: 'provisional', totalCostsMGA: 130_000, resultMGA: 95_000, breakEvenSoldCount: 26});
    expect(provisional.costPerSoldUnitMGA).toBe(2_889);
    expect(unknown).toMatchObject({status: 'unknown', totalCostsMGA: null, resultMGA: null});
  });

  it('calculates capacity projections without persisting them as real values', () => {
    expect(simulateCapacity({
      startingCount: 50,
      mortalityPercent: 10,
      salePricePerUnitMGA: 5_000,
      purchaseCostPerUnitMGA: 2_000,
      starterCostsMGA: 30_000,
    })).toMatchObject({
      expectedMortalityCount: 5,
      expectedSoldCount: 45,
      estimatedRevenueMGA: 225_000,
      estimatedCostsMGA: 130_000,
      estimatedResultMGA: 95_000,
      breakEvenSoldCount: 26,
      restartCashMGA: 130_000,
    });
  });
});
