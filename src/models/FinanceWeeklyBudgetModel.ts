import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceWeeklyBudgetModel extends Model {
  static table = 'finance_weekly_budgets';

  @text('week_start') week_start!: string;
  @text('category_id') category_id!: string;
  @field('allocated_mga') allocated_mga!: number;
}
