import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceStockMovementModel extends Model {
  static table = 'finance_stock_movements';

  @text('stock_item_id') stock_item_id!: string;
  @text('cycle_id') cycle_id!: string | null;
  @text('movement_type') movement_type!: string;
  @field('quantity_milli') quantity_milli!: number;
  @field('amount_mga') amount_mga!: number | null;
  @text('transaction_id') transaction_id!: string | null;
  @date('happened_at') happened_at!: Date;
  @field('sequence') sequence!: number;
  @text('reason') reason!: string | null;
}
