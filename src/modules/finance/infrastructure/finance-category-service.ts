import {database} from '../../../database';
import FinanceCategoryModel from '../../../models/FinanceCategoryModel';
import FinanceCycleBudgetModel from '../../../models/FinanceCycleBudgetModel';
import FinanceRecurringRuleModel from '../../../models/FinanceRecurringRuleModel';
import FinanceWeeklyBudgetModel from '../../../models/FinanceWeeklyBudgetModel';
import FinancialPlannedTransactionModel from '../../../models/FinancialPlannedTransactionModel';
import FinancialTransactionModel from '../../../models/FinancialTransactionModel';
import {
  buildCategoryCatalog,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  categoryIdForName,
  cleanCategoryLabel,
  sameCategory,
} from '../domain/categories';
import type {FinanceCategory, FinanceCategoryCatalog} from '../domain/categories';

async function readCategoryCatalog(): Promise<FinanceCategoryCatalog> {
  const [custom, transactions, planned, weeklyBudgets, cycleBudgets, recurring] = await Promise.all([
    database.get<FinanceCategoryModel>('finance_categories').query().fetch(),
    database.get<FinancialTransactionModel>('financial_transactions').query().fetch(),
    database.get<FinancialPlannedTransactionModel>('financial_planned_transactions').query().fetch(),
    database.get<FinanceWeeklyBudgetModel>('finance_weekly_budgets').query().fetch(),
    database.get<FinanceCycleBudgetModel>('finance_cycle_budgets').query().fetch(),
    database.get<FinanceRecurringRuleModel>('finance_recurring_rules').query().fetch(),
  ]);
  const categories = buildCategoryCatalog(
    custom.map(model => ({id: model.category_key, label: model.name, icon: model.icon, color: model.color})),
    [...transactions, ...planned, ...weeklyBudgets, ...cycleBudgets, ...recurring].map(model => model.category_id),
  );
  const usage = [
    ...transactions.filter(model => model.type === 'expense' && model.status === 'effective' && model.category_id)
      .map(model => ({categoryId: model.category_id!, usedAt: model.occurred_at.getTime()})),
    ...planned.filter(model => model.type === 'expense' && model.status === 'planned' && model.category_id)
      .map(model => ({categoryId: model.category_id!, usedAt: model.due_at.getTime()})),
  ];
  return {categories, usage};
}

export const FinanceCategoryService = {
  getCatalog: readCategoryCatalog,

  async createCategory(label: string, icon: string, color: string): Promise<FinanceCategory> {
    const name = cleanCategoryLabel(label);
    if (!name || name.length > 60) {
      throw new Error('Saisis un nom de catégorie de 1 à 60 caractères.');
    }
    if (!CATEGORY_ICONS.includes(icon) || !CATEGORY_COLORS.includes(color)) {
      throw new Error('Choisis une icône et une couleur proposées.');
    }
    let result!: FinanceCategory;
    await database.write(async () => {
      const catalog = await readCategoryCatalog();
      const existing = catalog.categories.find(item => sameCategory(item.id, name));
      if (existing) {
        result = existing;
        return;
      }
      const id = categoryIdForName(name);
      await database.get<FinanceCategoryModel>('finance_categories').create(model => {
        model.category_key = id;
        model.name = name;
        model.icon = icon;
        model.color = color;
      });
      result = {id, label: name, icon, color, source: 'custom'};
    });
    return result;
  },
};
