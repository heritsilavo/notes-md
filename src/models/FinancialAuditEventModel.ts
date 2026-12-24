import {Model} from '@nozbe/watermelondb';
import {date, text} from '@nozbe/watermelondb/decorators';

export default class FinancialAuditEventModel extends Model {
  static table = 'financial_audit_events';

  @text('transaction_id') transaction_id!: string;
  @text('event_type') event_type!: string;
  @date('happened_at') happened_at!: Date;
  @text('reason') reason!: string | null;
  @text('before_json') before_json!: string | null;
  @text('after_json') after_json!: string | null;
}
