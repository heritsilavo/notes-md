import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceActivityModel extends Model {
  static table = 'finance_activities';

  @text('name') name!: string;
  @text('kind') kind!: string;
  @text('unit_name') unit_name!: string;
  @field('active') active!: boolean;
}
