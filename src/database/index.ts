import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'
import { schema } from './schema'
import { migrations } from './migrations'
import NoteModel from '../models/NoteModel'
import { Platform } from 'react-native'
import WaitingActionModel from '../models/WaitingActionModel'
import RoadmapModel from '../models/RoadmapModel'
import RoadmapNodeModel from '../models/RoadmapNodeModel'

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  dbName: 'notesApp',
  jsi: Platform.OS === 'ios'
})

export const database = new Database({
  adapter,
  modelClasses: [NoteModel, WaitingActionModel, RoadmapModel, RoadmapNodeModel]
})
