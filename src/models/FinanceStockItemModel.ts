import {Model} from '@nozbe/watermelondb';
import {field, text} from '@nozbe/watermelondb/decorators';

export default class FinanceStockItemModel extends Model {
  static table = 'finance_stock_items';

  @text('activity_id') activity_id!: string;
  @text('name') name!: string;
  @text('unit') unit!: string;
  @field('active') active!: boolean;
}
