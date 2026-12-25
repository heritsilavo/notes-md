import {
  buildCategoryCatalog,
  canonicalCategoryId,
  categoryIdForName,
  categoryLabel,
  findSimilarCategories,
  normalizeCategoryName,
  PRESET_FINANCE_CATEGORIES,
  rankCategories,
  sameCategory,
} from '../src/modules/finance/domain/categories';
import {calculateEnvelope, calculateWeeklySpending} from '../src/modules/finance/domain/calculations';
import {asNonNegativeAmountMGA, asPositiveAmountMGA} from '../src/modules/finance/domain/money';
import {asISODateTime} from '../src/modules/finance/domain/types';
import type {FinancialTransaction} from '../src/modules/finance/domain/types';

describe('Finance categories', () => {
  it('offers 22 stable presets and six useful suggestions without history', () => {
    expect(PRESET_FINANCE_CATEGORIES).toHaveLength(22);
    expect(new Set(PRESET_FINANCE_CATEGORIES.map(item => item.id)).size).toBe(22);
    expect(PRESET_FINANCE_CATEGORIES.every(item => item.icon && /^#[0-9A-F]{6}$/.test(item.color))).toBe(true);
    expect(rankCategories(PRESET_FINANCE_CATEGORIES, [], 0).slice(0, 6).map(item => item.label))
      .toEqual(['Alimentation', 'Transport', 'Logement', 'Eau et électricité', 'Internet et téléphone', 'Santé']);
  });

  it('normalizes case, accents and whitespace without merging similar labels', () => {
    expect(normalizeCategoryName('  ÉLÉCTRICITÉ   et eau ')).toBe('electricite et eau');
    expect(sameCategory(' Transport ', 'TRANSPORT')).toBe(true);
    expect(canonicalCategoryId('transport')).toBe(categoryIdForName('Transport'));
    expect(sameCategory('Santé', categoryIdForName(' sante '))).toBe(true);
    expect(sameCategory('Transport', 'Transport scolaire')).toBe(false);
    expect(sameCategory(null, null)).toBe(false);
    const similar = findSimilarCategories('Transpor', PRESET_FINANCE_CATEGORIES);
    expect(similar[0].label).toBe('Transport');
    expect(categoryIdForName('Transpor')).not.toBe(similar[0].id);
  });

  it('keeps historical and custom categories available alongside presets', () => {
    const custom = {id: categoryIdForName('Jardin'), label: 'Jardin', icon: 'paw', color: '#347453'};
    const catalog = buildCategoryCatalog([custom], ['transport', 'Épargne familiale', ' Epargne  familiale ']);
    expect(catalog).toHaveLength(24);
    expect(catalog.find(item => item.id === custom.id)).toMatchObject({...custom, source: 'custom'});
    expect(categoryLabel(' TRANSPORT ', catalog)).toBe('Transport');
    expect(catalog.filter(item => sameCategory(item.id, 'Épargne familiale'))).toHaveLength(1);
    expect(categoryLabel('Épargne familiale', catalog)).toBe('Épargne familiale');
  });

  it('ranks frequent and recent usage above unused and older categories', () => {
    const now = Date.parse('2026-12-25T12:00:00Z');
    const usage = [
      {categoryId: 'Santé', usedAt: now - 90 * 86_400_000},
      {categoryId: 'transport', usedAt: now},
      {categoryId: categoryIdForName('Transport'), usedAt: now - 86_400_000},
      {categoryId: 'Logement', usedAt: now},
    ];
    const ranked = rankCategories(PRESET_FINANCE_CATEGORIES, usage, now);
    expect(ranked.slice(0, 3).map(item => item.label)).toEqual(['Transport', 'Logement', 'Santé']);
  });

  it('keeps weekly budgets consistent with historical and new category IDs', () => {
    const occurredAt = asISODateTime('2026-12-23T12:00:00Z');
    const taxi: FinancialTransaction = {
      id: 'taxi', type: 'expense', accountId: 'cash', description: 'Taxi',
      amountMGA: asPositiveAmountMGA(10_000), occurredAt, status: 'effective', categoryId: ' transport ',
    };
    const transactions: FinancialTransaction[] = [
      taxi,
      {...taxi, id: 'cancelled', status: 'cancelled'},
      {...taxi, id: 'other', categoryId: 'Alimentation'},
      {...taxi, id: 'other-week', occurredAt: asISODateTime('2026-12-16T12:00:00Z')},
    ];
    const spending = calculateWeeklySpending(transactions, occurredAt, {
      categoryId: categoryIdForName('Transport'), timeZone: 'Indian/Antananarivo',
    });
    expect(spending.transactionIds).toEqual(['taxi']);
    expect(spending.amountMGA).toBe(10_000);
    expect(calculateEnvelope(asNonNegativeAmountMGA(30_000), spending.amountMGA).remainingMGA).toBe(20_000);
    expect(taxi.categoryId).toBe(' transport ');
  });
});
