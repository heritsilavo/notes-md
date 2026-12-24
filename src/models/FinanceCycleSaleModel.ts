import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceCycleSaleModel extends Model {
  static table = 'finance_cycle_sales';

  @text('cycle_id') cycle_id!: string;
  @date('sold_at') sold_at!: Date;
  @field('quantity') quantity!: number;
  @field('amount_mga') amount_mga!: number;
  @text('description') description!: string | null;
  @text('status') status!: string;
}
