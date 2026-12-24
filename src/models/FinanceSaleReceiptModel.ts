import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceSaleReceiptModel extends Model {
  static table = 'finance_sale_receipts';

  @text('sale_id') sale_id!: string;
  @text('transaction_id') transaction_id!: string;
  @field('amount_mga') amount_mga!: number;
  @date('received_at') received_at!: Date;
}
