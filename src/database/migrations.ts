import { createTable, schemaMigrations } from '@nozbe/watermelondb/Schema/migrations'

// Conserver la définition historique v6 même si le schéma courant évolue.
export const migrations = schemaMigrations({
  migrations: [
    {
      toVersion: 6,
      steps: [
        createTable({
          name: 'roadmaps',
          columns: [
            { name: 'title', type: 'string' },
            { name: 'description', type: 'string' },
            { name: 'created_at', type: 'number' },
            { name: 'updated_at', type: 'number' },
          ],
        }),
        createTable({
          name: 'roadmap_nodes',
          columns: [
            { name: 'roadmap_id', type: 'string' },
            { name: 'title', type: 'string' },
            { name: 'description', type: 'string' },
            { name: 'order', type: 'number' },
            { name: 'status', type: 'string' },
            { name: 'created_at', type: 'number' },
            { name: 'updated_at', type: 'number' },
            { name: 'dependencies', type: 'string' },
          ],
        }),
      ],
    },
  ],
})
