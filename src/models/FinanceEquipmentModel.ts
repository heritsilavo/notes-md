import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceEquipmentModel extends Model {
  static table = 'finance_equipment';

  @text('activity_id') activity_id!: string;
  @text('name') name!: string;
  @date('acquired_at') acquired_at!: Date | null;
  @field('purchase_amount_mga') purchase_amount_mga!: number | null;
  @text('purchase_transaction_id') purchase_transaction_id!: string | null;
  @field('active') active!: boolean;
  @text('note') note!: string | null;
}
