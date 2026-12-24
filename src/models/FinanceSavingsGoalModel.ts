import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceSavingsGoalModel extends Model {
  static table = 'finance_savings_goals';

  @text('name') name!: string;
  @text('kind') kind!: string;
  @field('target_mga') target_mga!: number | null;
  @date('target_date') target_date!: Date | null;
  @field('active') active!: boolean;
}
