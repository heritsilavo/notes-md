import { Model } from '@nozbe/watermelondb'
import { field, date, text, readonly } from '@nozbe/watermelondb/decorators'

export default class RoadmapModel extends Model {
  static table = 'roadmaps'

  @text('title') title!: string
  @text('description') description!: string | null
  @date('created_at') created_at!: Date
  @date('updated_at') updated_at!: Date | null
}
