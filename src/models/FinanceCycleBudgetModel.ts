import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceCycleBudgetModel extends Model {
  static table = 'finance_cycle_budgets';

  @text('cycle_key') cycle_key!: string;
  @text('category_id') category_id!: string;
  @field('allocated_mga') allocated_mga!: number;
}
