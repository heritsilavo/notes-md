import {Model} from '@nozbe/watermelondb';
import {date, text} from '@nozbe/watermelondb/decorators';

export default class FinanceActivityCycleModel extends Model {
  static table = 'finance_activity_cycles';

  @text('activity_id') activity_id!: string;
  @text('name') name!: string;
  @date('started_at') started_at!: Date;
  @date('closed_at') closed_at!: Date | null;
  @text('status') status!: string;
  @text('description') description!: string | null;
}
