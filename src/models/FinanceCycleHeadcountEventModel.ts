import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceCycleHeadcountEventModel extends Model {
  static table = 'finance_cycle_headcount_events';

  @text('cycle_id') cycle_id!: string;
  @text('event_type') event_type!: string;
  @field('quantity') quantity!: number;
  @date('happened_at') happened_at!: Date;
  @field('sequence') sequence!: number;
  @text('reason') reason!: string | null;
  @text('sale_id') sale_id!: string | null;
}
