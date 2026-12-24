import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceSavingsAllocationEventModel extends Model {
  static table = 'finance_savings_allocation_events';

  @text('goal_id') goal_id!: string;
  @text('account_id') account_id!: string;
  @text('event_type') event_type!: string;
  @field('amount_mga') amount_mga!: number;
  @date('happened_at') happened_at!: Date;
  @text('group_id') group_id!: string | null;
  @text('related_transaction_id') related_transaction_id!: string | null;
  @text('reversal_of_event_id') reversal_of_event_id!: string | null;
  @text('reason') reason!: string | null;
}
