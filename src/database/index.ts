import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'
import { schema } from './schema'
import { migrations } from './migrations'
import NoteModel from '../models/NoteModel'
import { Platform } from 'react-native'
import WaitingActionModel from '../models/WaitingActionModel'
import RoadmapModel from '../models/RoadmapModel'
import RoadmapNodeModel from '../models/RoadmapNodeModel'
import FinancialAccountModel from '../models/FinancialAccountModel'
import FinancialTransactionModel from '../models/FinancialTransactionModel'
import FinancialPlannedTransactionModel from '../models/FinancialPlannedTransactionModel'
import FinanceWeeklyBudgetModel from '../models/FinanceWeeklyBudgetModel'
import FinanceCycleBudgetModel from '../models/FinanceCycleBudgetModel'
import FinanceSettingsModel from '../models/FinanceSettingsModel'
import FinancialAuditEventModel from '../models/FinancialAuditEventModel'
import FinanceSavingsGoalModel from '../models/FinanceSavingsGoalModel'
import FinanceSavingsAllocationEventModel from '../models/FinanceSavingsAllocationEventModel'
import FinancePlannedSavingsAllocationModel from '../models/FinancePlannedSavingsAllocationModel'
import FinanceRecurringRuleModel from '../models/FinanceRecurringRuleModel'
import FinanceActivityModel from '../models/FinanceActivityModel'
import FinanceActivityCycleModel from '../models/FinanceActivityCycleModel'
import FinanceCycleHeadcountEventModel from '../models/FinanceCycleHeadcountEventModel'
import FinanceCycleSaleModel from '../models/FinanceCycleSaleModel'
import FinanceSaleReceiptModel from '../models/FinanceSaleReceiptModel'
import FinanceCycleCostModel from '../models/FinanceCycleCostModel'
import FinanceStockItemModel from '../models/FinanceStockItemModel'
import FinanceStockMovementModel from '../models/FinanceStockMovementModel'
import FinanceEquipmentModel from '../models/FinanceEquipmentModel'
import FinanceCategoryModel from '../models/FinanceCategoryModel'

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  dbName: 'notesApp',
  jsi: Platform.OS === 'ios'
})

export const database = new Database({
  adapter,
  modelClasses: [
    NoteModel,
    WaitingActionModel,
    RoadmapModel,
    RoadmapNodeModel,
    FinancialAccountModel,
    FinancialTransactionModel,
    FinancialPlannedTransactionModel,
    FinanceWeeklyBudgetModel,
    FinanceCycleBudgetModel,
    FinanceSettingsModel,
    FinancialAuditEventModel,
    FinanceSavingsGoalModel,
    FinanceSavingsAllocationEventModel,
    FinancePlannedSavingsAllocationModel,
    FinanceRecurringRuleModel,
    FinanceActivityModel,
    FinanceActivityCycleModel,
    FinanceCycleHeadcountEventModel,
    FinanceCycleSaleModel,
    FinanceSaleReceiptModel,
    FinanceCycleCostModel,
    FinanceStockItemModel,
    FinanceStockMovementModel,
    FinanceEquipmentModel,
    FinanceCategoryModel,
  ]
})
