import {Model} from '@nozbe/watermelondb';
import {text} from '@nozbe/watermelondb/decorators';

export default class FinanceCategoryModel extends Model {
  static table = 'finance_categories';

  @text('category_key') category_key!: string;
  @text('name') name!: string;
  @text('icon') icon!: string;
  @text('color') color!: string;
}
