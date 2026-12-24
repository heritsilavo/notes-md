import {Model} from '@nozbe/watermelondb';
import {date, field, text} from '@nozbe/watermelondb/decorators';

export default class FinancialAccountModel extends Model {
  static table = 'financial_accounts';

  @text('name') name!: string;
  @text('kind') kind!: string;
  @field('opening_balance_mga') opening_balance_mga!: number | null;
  @date('opening_at') opening_at!: Date | null;
  @field('active') active!: boolean;
}
