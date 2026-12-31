import { appSchema, tableSchema } from '@nozbe/watermelondb'

export const schema = appSchema({
  version: 11,
  tables: [
    tableSchema({
      name: 'notes',
      columns: [
        { name: 'supabase_id', type: 'string', isOptional: true },
        { name: 'nom_note', type: 'string' },
        { name: 'contenu_note', type: 'string' },
        { name: 'date_creation', type: 'number' },
        { name: 'categorie', type: 'string' }, // Stocker comme stringifié JSON
        { name: 'synced', type: 'boolean' },
        { name: 'date_sync', type: 'number', isOptional: true },
        { name: 'date_modification', type: 'number', isOptional: true },
        { name: 'date_heure_note', type: 'number' },
        { name: 'visible_pour_date_seulement', type: 'boolean' },
        { name: 'rappel', type: 'number', isOptional: true },
        { name: 'typenote', type: 'string' },
        { name: 'status', type: 'string' },
        { name: 'user_id', type: 'string' },
        { name: 'parents', type: 'string' }, // Stocker comme stringifié JSON
        { name: 'enfants', type: 'string' }  // Stocker comme stringifié JSON
      ]
    }),
    tableSchema({
      name: 'waiting_action',
      columns: [
        { name: 'type_action', type: 'string' },
        { name: 'note', type: 'string' }, // JSON stocké comme string
        { name: 'time', type: 'number' }   // Date stockée comme timestamp
      ]
    }),
    tableSchema({
      name: 'roadmaps',
      columns: [
        { name: 'title', type: 'string' },
        { name: 'description', type: 'string' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' }
      ]
    }),
    tableSchema({
      name: 'roadmap_nodes',
      columns: [
        { name: 'roadmap_id', type: 'string' },
        { name: 'title', type: 'string' },
        { name: 'description', type: 'string' },
        { name: 'order', type: 'number' },
        { name: 'status', type: 'string' }, // 'locked' | 'unlocked' | 'completed'
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
        { name: 'dependencies', type: 'string' } // Stocker les dépendances comme stringifié JSON
      ]
    }),
    tableSchema({
      name: 'financial_accounts',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'kind', type: 'string' },
        { name: 'opening_balance_mga', type: 'number', isOptional: true },
        { name: 'opening_at', type: 'number', isOptional: true },
        { name: 'active', type: 'boolean' },
      ],
    }),
    tableSchema({
      name: 'financial_transactions',
      columns: [
        { name: 'type', type: 'string' },
        { name: 'occurred_at', type: 'number' },
        { name: 'amount_mga', type: 'number' },
        { name: 'status', type: 'string' },
        { name: 'account_id', type: 'string', isOptional: true },
        { name: 'source_account_id', type: 'string', isOptional: true },
        { name: 'destination_account_id', type: 'string', isOptional: true },
        { name: 'direction', type: 'string', isOptional: true },
        { name: 'category_id', type: 'string', isOptional: true },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'justification', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'financial_planned_transactions',
      columns: [
        { name: 'due_at', type: 'number' },
        { name: 'amount_mga', type: 'number' },
        { name: 'type', type: 'string' },
        { name: 'account_id', type: 'string', isOptional: true },
        { name: 'category_id', type: 'string', isOptional: true },
        { name: 'description', type: 'string' },
        { name: 'status', type: 'string' },
        { name: 'matched_transaction_id', type: 'string', isOptional: true },
        { name: 'recurring_rule_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'occurrence_key', type: 'string', isOptional: true, isIndexed: true },
      ],
    }),
    tableSchema({
      name: 'finance_weekly_budgets',
      columns: [
        { name: 'week_start', type: 'string' },
        { name: 'category_id', type: 'string' },
        { name: 'allocated_mga', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'finance_cycle_budgets',
      columns: [
        { name: 'cycle_key', type: 'string', isIndexed: true },
        { name: 'category_id', type: 'string' },
        { name: 'allocated_mga', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'finance_settings',
      columns: [
        { name: 'singleton_key', type: 'string' },
        { name: 'pay_day', type: 'number' },
        { name: 'time_zone', type: 'string' },
        { name: 'salary_amount_mga', type: 'number', isOptional: true },
        { name: 'salary_account_id', type: 'string', isOptional: true },
        { name: 'essential_monthly_mga', type: 'number', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'financial_audit_events',
      columns: [
        { name: 'transaction_id', type: 'string' },
        { name: 'event_type', type: 'string' },
        { name: 'happened_at', type: 'number' },
        { name: 'reason', type: 'string', isOptional: true },
        { name: 'before_json', type: 'string', isOptional: true },
        { name: 'after_json', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'finance_savings_goals',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'kind', type: 'string' },
        { name: 'target_mga', type: 'number', isOptional: true },
        { name: 'target_date', type: 'number', isOptional: true },
        { name: 'active', type: 'boolean' },
      ],
    }),
    tableSchema({
      name: 'finance_savings_allocation_events',
      columns: [
        { name: 'goal_id', type: 'string', isIndexed: true },
        { name: 'account_id', type: 'string', isIndexed: true },
        { name: 'event_type', type: 'string' },
        { name: 'amount_mga', type: 'number' },
        { name: 'happened_at', type: 'number' },
        { name: 'group_id', type: 'string', isOptional: true },
        { name: 'related_transaction_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'reversal_of_event_id', type: 'string', isOptional: true },
        { name: 'reason', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'finance_planned_savings_allocations',
      columns: [
        { name: 'goal_id', type: 'string', isIndexed: true },
        { name: 'account_id', type: 'string', isIndexed: true },
        { name: 'amount_mga', type: 'number' },
        { name: 'due_on', type: 'number' },
        { name: 'status', type: 'string' },
        { name: 'reason', type: 'string' },
        { name: 'applied_event_id', type: 'string', isOptional: true, isIndexed: true },
      ],
    }),
    tableSchema({
      name: 'finance_recurring_rules',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'amount_mga', type: 'number', isOptional: true },
        { name: 'cadence', type: 'string' },
        { name: 'interval_count', type: 'number' },
        { name: 'anchor_day', type: 'number', isOptional: true },
        { name: 'next_due_on', type: 'string' },
        { name: 'account_id', type: 'string' },
        { name: 'category_id', type: 'string', isOptional: true },
        { name: 'description', type: 'string' },
        { name: 'active', type: 'boolean' },
      ],
    }),
    tableSchema({
      name: 'finance_categories',
      columns: [
        { name: 'category_key', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'icon', type: 'string' },
        { name: 'color', type: 'string' },
      ],
    }),
    tableSchema({
      name: 'finance_activities',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'kind', type: 'string' },
        { name: 'unit_name', type: 'string' },
        { name: 'active', type: 'boolean' },
      ],
    }),
    tableSchema({
      name: 'finance_activity_cycles',
      columns: [
        { name: 'activity_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'started_at', type: 'number' },
        { name: 'closed_at', type: 'number', isOptional: true },
        { name: 'status', type: 'string' },
        { name: 'description', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'finance_cycle_headcount_events',
      columns: [
        { name: 'cycle_id', type: 'string', isIndexed: true },
        { name: 'event_type', type: 'string' },
        { name: 'quantity', type: 'number' },
        { name: 'happened_at', type: 'number' },
        { name: 'sequence', type: 'number' },
        { name: 'reason', type: 'string', isOptional: true },
        { name: 'sale_id', type: 'string', isOptional: true, isIndexed: true },
      ],
    }),
    tableSchema({
      name: 'finance_cycle_sales',
      columns: [
        { name: 'cycle_id', type: 'string', isIndexed: true },
        { name: 'sold_at', type: 'number' },
        { name: 'quantity', type: 'number' },
        { name: 'amount_mga', type: 'number' },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'status', type: 'string' },
      ],
    }),
    tableSchema({
      name: 'finance_sale_receipts',
      columns: [
        { name: 'sale_id', type: 'string', isIndexed: true },
        { name: 'transaction_id', type: 'string', isIndexed: true },
        { name: 'amount_mga', type: 'number' },
        { name: 'received_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'finance_cycle_costs',
      columns: [
        { name: 'cycle_id', type: 'string', isIndexed: true },
        { name: 'cost_type', type: 'string' },
        { name: 'transaction_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'planned_transaction_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'description', type: 'string' },
      ],
    }),
    tableSchema({
      name: 'finance_stock_items',
      columns: [
        { name: 'activity_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'unit', type: 'string' },
        { name: 'active', type: 'boolean' },
      ],
    }),
    tableSchema({
      name: 'finance_stock_movements',
      columns: [
        { name: 'stock_item_id', type: 'string', isIndexed: true },
        { name: 'cycle_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'movement_type', type: 'string' },
        { name: 'quantity_milli', type: 'number' },
        { name: 'amount_mga', type: 'number', isOptional: true },
        { name: 'transaction_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'happened_at', type: 'number' },
        { name: 'sequence', type: 'number' },
        { name: 'reason', type: 'string', isOptional: true },
      ],
    }),
    tableSchema({
      name: 'finance_equipment',
      columns: [
        { name: 'activity_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'acquired_at', type: 'number', isOptional: true },
        { name: 'purchase_amount_mga', type: 'number', isOptional: true },
        { name: 'purchase_transaction_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'active', type: 'boolean' },
        { name: 'note', type: 'string', isOptional: true },
      ],
    }),
  ]
});
