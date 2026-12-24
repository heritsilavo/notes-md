import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceSettingsModel extends Model {
  static table = 'finance_settings';

  @text('singleton_key') singleton_key!: string;
  @field('pay_day') pay_day!: number;
  @text('time_zone') time_zone!: string;
  @field('salary_amount_mga') salary_amount_mga!: number | null;
  @text('salary_account_id') salary_account_id!: string | null;
  @field('essential_monthly_mga') essential_monthly_mga!: number | null;
}
