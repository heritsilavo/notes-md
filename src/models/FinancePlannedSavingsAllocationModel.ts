import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinancePlannedSavingsAllocationModel extends Model {
  static table = 'finance_planned_savings_allocations';

  @text('goal_id') goal_id!: string;
  @text('account_id') account_id!: string;
  @field('amount_mga') amount_mga!: number;
  @date('due_on') due_on!: Date;
  @text('status') status!: string;
  @text('reason') reason!: string;
  @text('applied_event_id') applied_event_id!: string | null;
}
