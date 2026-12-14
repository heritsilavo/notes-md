import { Model } from '@nozbe/watermelondb'
import { field, date, text, json } from '@nozbe/watermelondb/decorators'

export default class RoadmapNodeModel extends Model {
  static table = 'roadmap_nodes'

  @text('roadmap_id') roadmap_id!: string
  @text('title') title!: string
  @text('description') description!: string | null
  @field('order') order!: number
  @text('status') status!: 'locked' | 'unlocked' | 'completed'
  @date('created_at') created_at!: Date
  @date('updated_at') updated_at!: Date | null
  @json('dependencies', (raw) => {
    try {
      const value = typeof raw === 'string' ? JSON.parse(raw) : raw
      return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : null
    } catch {
      return null
    }
  }) dependencies!: string[] | null
}
