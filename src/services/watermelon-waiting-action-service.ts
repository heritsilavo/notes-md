import { database } from '../database/index';
import WaitingActionModel from '../models/WaitingActionModel';
import { Q } from '@nozbe/watermelondb';
import { WaitingActionDTO } from '../types/model/waiting-action';
import { RemoteNoteService } from './remote-notes-services';
import { WatermelonNoteService } from './watermelon-notes-service';
import { connectionService } from './conneciont-service';

function belongsToUser(action: WaitingActionModel, userId?: string): boolean {
  const note = action.note;
  const ownerIds = [note?.before?.user_id, note?.after?.user_id]
    .filter((ownerId): ownerId is string => !!ownerId && ownerId !== 'default-user-123');
  return !!userId && ownerIds.length > 0 && ownerIds.every(ownerId => ownerId === userId);
}


export const WatermelonWaitingActionService = {
  /**
   * Récupère toutes les actions en attente
   */
  async getAllWaitingAction(userId?: string): Promise<WaitingActionDTO[]> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');
    const waitingActions = (await waitingActionsCollection.query().fetch())
      .filter(action => belongsToUser(action, userId));

    return waitingActions.map(action => ({
      id: action.id,
      type_action: action.type_action,
      note: action.note,
      time: action.time.toISOString()
    }));
  },

  /**
   * Crée une nouvelle action en attente
   */
  async createWaitingAction(actionData: Omit<WaitingActionDTO, 'id'>): Promise<WaitingActionDTO> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');

    let newAction: WaitingActionModel;
    await database.write(async () => {
      newAction = await waitingActionsCollection.create(action => {
        action.type_action = actionData.type_action;
        action.note = actionData.note;
        action.time = new Date(actionData.time);
      });
    });

    return {
      id: newAction!.id,
      type_action: newAction!.type_action,
      note: newAction!.note,
      time: newAction!.time.toISOString()
    };
  },

  /**
   * Récupère une action en attente par son ID
   */
  async getById(id: string): Promise<WaitingActionDTO | null> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');

    try {
      const action = await waitingActionsCollection.find(id);

      if (!action) return null;

      return {
        id: action.id,
        type_action: action.type_action,
        note: action.note,
        time: action.time.toISOString()
      };
    } catch (error) {
      console.error('Error finding waiting action:', error);
      return null;
    }
  },

  /**
   * Applique une action en attente dans le contexte du compte propriétaire.
   */
  async applyAndDeleteOne(id: string, userId?: string): Promise<boolean> {
    if (!userId) return false;
    const action = await this.getById(id);
    if (!action || !belongsToUser({ note: action.note } as WaitingActionModel, userId)) return false;
    const result = await this.applyAndDeleteAll(userId, id);
    return result.applied > 0;
  },

  /**
 * Rejoue les actions appartenant au compte courant et retire seulement celles confirmées.
 */
  async applyAndDeleteAll(userId?: string, onlyActionId?: string): Promise<{ applied: number; failed: number, failureCauses: string[] }> {
    if (!userId) return { applied: 0, failed: 0, failureCauses: [] };
    if ((await RemoteNoteService.getAuthenticatedUserId()) !== userId || !(await connectionService.isConnected())) {
      return { applied: 0, failed: 0, failureCauses: [] };
    }

    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');
    const allActions = (await waitingActionsCollection.query().fetch())
      .filter(action => belongsToUser(action, userId) && (!onlyActionId || action.id === onlyActionId))
      .sort((a, b) => a.time.getTime() - b.time.getTime());

    let applied = 0;
    let failed = 0;
    const failureCauses: string[] = [];

    // Process actions sequentially to avoid conflicts
    for (const action of allActions) {
      try {
        switch (action.type_action) {
          case 'CREATE':
            const newNote = action.note.after;
            if (!(await connectionService.isConnected()) || (await RemoteNoteService.getAuthenticatedUserId()) !== userId) throw new Error('Account or connection changed');
            if (!newNote.supabase_id) throw new Error('Missing Supabase note ID');
            // Stable IDs make retries safe when the server write succeeded but local acknowledgement failed.
            const alreadyCreated = await RemoteNoteService.getBySupabaseId(newNote.supabase_id, userId);
            const duplicateTitle = alreadyCreated ? null : await RemoteNoteService.getByTitle(newNote.nom_note, userId);
            if (duplicateTitle && duplicateTitle.supabase_id !== newNote.supabase_id) {
              throw new Error('A note with this title already exists in this account.');
            }
            const createdRemoteNote = alreadyCreated || await RemoteNoteService.create(newNote, userId);
            if (!createdRemoteNote) throw new Error('Remote CREATE failed');
            const hasLaterCreateMutation = allActions.slice(allActions.indexOf(action) + 1)
              .some(next => next.note.id === action.note.id && (next.type_action === 'CREATE' || next.type_action === 'UPDATE'));
            await WatermelonNoteService.update(action.note.after.id, {
              synced: !hasLaterCreateMutation,
              status: hasLaterCreateMutation ? 'modified' : 'synced',
              supabase_id: newNote.supabase_id,
              date_sync: (new Date()).toISOString(),
            });
            applied++;
            break;
          case 'UPDATE':
            const updatedNote = action.note.after;
            if (!(await connectionService.isConnected()) || (await RemoteNoteService.getAuthenticatedUserId()) !== userId) throw new Error('Account or connection changed');
            const supabaseId = updatedNote.supabase_id || (await WatermelonNoteService.getById(action.note.id))?.supabase_id;
            if (!supabaseId) throw new Error('Missing Supabase note ID');
            const remoteNote = await RemoteNoteService.getBySupabaseId(supabaseId, userId);
            if (!remoteNote) {
              throw new Error('Remote note not found for this account');
            }
            const updatedRemoteNote = await RemoteNoteService.update(supabaseId, updatedNote, userId);
            if (!updatedRemoteNote) throw new Error('Remote UPDATE failed');
            const hasLaterUpdateMutation = allActions.slice(allActions.indexOf(action) + 1)
              .some(next => next.note.id === action.note.id && (next.type_action === 'CREATE' || next.type_action === 'UPDATE'));
            await WatermelonNoteService.update(action.note.after.id, {
              synced: !hasLaterUpdateMutation,
              status: hasLaterUpdateMutation ? 'modified' : 'synced',
              date_sync: (new Date()).toISOString(),
            });
            applied++;
            break;
          case 'DELETE':
            const noteToDelete = action.note.before;
            if (!noteToDelete.supabase_id) {
              // No remote identifier means nothing can exist remotely.
              applied++;
              break;
            }
            if (!(await connectionService.isConnected()) || (await RemoteNoteService.getAuthenticatedUserId()) !== userId) throw new Error('Account or connection changed');
            if (!(await RemoteNoteService.delete(noteToDelete.supabase_id, userId))) throw new Error('Remote DELETE failed');
            applied++;
            break;
        }
      } catch (error) {
        console.error(`Error applying action ${action.id}:`, error);
        failed++;
        failureCauses.push(error instanceof Error ? error.message : 'Synchronisation failed');
        continue;
      }
      await database.write(async () => {
        const current = await waitingActionsCollection.find(action.id).catch(() => null);
        if (current) await current.destroyPermanently();
      });
    }
    return { applied, failed, failureCauses };
  },

  /**
   * Supprime toutes les actions en attente sans les appliquer
   */
  async clearAll(): Promise<void> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');

    await database.write(async () => {
      const allActions = await waitingActionsCollection.query().fetch();
      for (const action of allActions) {
        await action.destroyPermanently();
      }
    });
  },

  async deleteMany(ids: string[], userId?: string): Promise<void> {
    if (ids.length === 0) return;
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');
    const actions = await Promise.all(ids.map(id => waitingActionsCollection.find(id).catch(() => null)));

    await database.write(async () => {
      for (const action of actions) {
        if (action && belongsToUser(action, userId)) await action.destroyPermanently();
      }
    });
  },

  /**
   * Compte le nombre d'actions en attente
   */
  async getCount(userId?: string): Promise<number> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');
    const actions = await waitingActionsCollection.query().fetch();
    return actions.filter(action => belongsToUser(action, userId)).length;
  },

  /**
   * Récupère les actions en attente par type
   */
  async getByType(type: 'CREATE' | 'UPDATE' | 'DELETE'): Promise<WaitingActionDTO[]> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');
    const actions = await waitingActionsCollection.query(
      Q.where('type_action', type)
    ).fetch();

    return actions.map(action => ({
      id: action.id,
      type_action: action.type_action,
      note: action.note,
      time: action.time.toISOString()
    }));
  },

  /**
   * Supprime une action en attente par son ID
   */
  async deleteWaitingAction(id: string, userId?: string): Promise<void> {
    const waitingActionsCollection = database.get<WaitingActionModel>('waiting_action');

    try {
      const action = await waitingActionsCollection.find(id);
      if (action && belongsToUser(action, userId)) {
        await database.write(async () => {
          await action.destroyPermanently();
        });
      } else {
        console.warn(`Waiting action with id ${id} not found`);
      }
    } catch (error) {
      console.error('Error deleting waiting action:', error);
    }
  }
};
