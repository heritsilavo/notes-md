import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinancialTransactionModel extends Model {
  static table = 'financial_transactions';

  @text('type') type!: string;
  @date('occurred_at') occurred_at!: Date;
  @field('amount_mga') amount_mga!: number;
  @text('status') status!: string;
  @text('account_id') account_id!: string | null;
  @text('source_account_id') source_account_id!: string | null;
  @text('destination_account_id') destination_account_id!: string | null;
  @text('direction') direction!: string | null;
  @text('category_id') category_id!: string | null;
  @text('description') description!: string | null;
  @text('justification') justification!: string | null;
}
