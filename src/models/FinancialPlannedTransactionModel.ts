import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinancialPlannedTransactionModel extends Model {
  static table = 'financial_planned_transactions';

  @date('due_at') due_at!: Date;
  @field('amount_mga') amount_mga!: number;
  @text('type') type!: string;
  @text('account_id') account_id!: string | null;
  @text('category_id') category_id!: string | null;
  @text('description') description!: string;
  @text('status') status!: string;
  @text('matched_transaction_id') matched_transaction_id!: string | null;
  @text('recurring_rule_id') recurring_rule_id!: string | null;
  @text('occurrence_key') occurrence_key!: string | null;
}
