import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceRecurringRuleModel extends Model {
  static table = 'finance_recurring_rules';

  @text('name') name!: string;
  @field('amount_mga') amount_mga!: number | null;
  @text('cadence') cadence!: string;
  @field('interval_count') interval_count!: number;
  @field('anchor_day') anchor_day!: number | null;
  @text('next_due_on') next_due_on!: string;
  @text('account_id') account_id!: string;
  @text('category_id') category_id!: string | null;
  @text('description') description!: string;
  @field('active') active!: boolean;
}
