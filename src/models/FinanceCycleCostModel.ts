import {Model} from '@nozbe/watermelondb';
import {text} from '@nozbe/watermelondb/decorators';

export default class FinanceCycleCostModel extends Model {
  static table = 'finance_cycle_costs';

  @text('cycle_id') cycle_id!: string;
  @text('cost_type') cost_type!: string;
  @text('transaction_id') transaction_id!: string | null;
  @text('planned_transaction_id') planned_transaction_id!: string | null;
  @text('description') description!: string;
}
