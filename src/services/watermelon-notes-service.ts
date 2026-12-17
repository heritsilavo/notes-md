import { database } from '../database/index';
import NoteModel from '../models/NoteModel';
import { NoteDTO } from '../types/model/note';
import { Q } from '@nozbe/watermelondb';
import WaitingActionModel from '../models/WaitingActionModel';
import { generateRandomId } from './generate-id';

function modelToDTO(note: NoteModel): NoteDTO {
  return {
    id: note.id,
    supabase_id: note.supabase_id || '',
    nom_note: note.nom_note,
    contenu_note: note.contenu_note,
    date_creation: note.date_creation.toISOString(),
    categorie: note.categorie,
    synced: note.synced,
    date_sync: note.date_sync?.toISOString() || null,
    date_heure_note: note.date_heure_note.toISOString(),
    visible_pour_date_seulement: note.visible_pour_date_seulement,
    rappel: note.rappel?.toISOString() || null,
    typenote: note.typenote,
    user_id: note.user_id,
    status: note.status,
    date_modification: note.date_modification?.toISOString(),
    parents: note.parents,
    enfants: note.enfants,
  };
}

export const WatermelonNoteService = {
  async clearSyncedForUser(userId: string): Promise<number> {
    if (!userId) return 0;

    const notesCollection = database.get<NoteModel>('notes');
    const allNotes = await notesCollection.query().fetch();
    const cachedNotes = allNotes.filter(
      note => note.user_id === userId && note.synced && !!note.supabase_id,
    );
    if (cachedNotes.length === 0) return 0;

    const cachedIds = new Set(cachedNotes.map(note => note.id));
    const retainedNotes = allNotes.filter(note => !cachedIds.has(note.id));

    await database.write(async () => {
      for (const note of retainedNotes) {
        const parents = note.parents.filter(id => !cachedIds.has(id));
        const children = note.enfants.filter(id => !cachedIds.has(id));
        if (parents.length !== note.parents.length || children.length !== note.enfants.length) {
          await note.update(updated => {
            updated.parents = parents;
            updated.enfants = children;
          });
        }
      }

      for (const note of cachedNotes) {
        await note.destroyPermanently();
      }
    });

    return cachedNotes.length;
  },

  async getUnownedCount(): Promise<number> {
    const notesCollection = database.get<NoteModel>('notes');
    const notes = await notesCollection.query().fetch();
    return notes.filter(note => note.user_id === '' || note.user_id === 'default-user-123').length;
  },

  async claimUnownedNotes(userId: string): Promise<number> {
    if (!userId) return 0;
    const notesCollection = database.get<NoteModel>('notes');
    const actionsCollection = database.get<WaitingActionModel>('waiting_action');
    const notes = await notesCollection.query().fetch();
    const unownedNotes = notes.filter(note => (note.user_id === '' || note.user_id === 'default-user-123') && note.status !== 'deleted');
    const allActions = await actionsCollection.query().fetch();

    await database.write(async () => {
      for (const note of unownedNotes) {
        const updated = await note.update(updated => {
          updated.user_id = userId;
          updated.supabase_id = generateRandomId();
          updated.synced = false;
          updated.date_sync = null;
          updated.status = 'created';
        });
        for (const action of allActions.filter(item => item.note?.id === note.id)) {
          await action.destroyPermanently();
        }
        const dto: NoteDTO = {
          id: updated.id,
          supabase_id: updated.supabase_id || '',
          nom_note: updated.nom_note,
          contenu_note: updated.contenu_note,
          date_creation: updated.date_creation.toISOString(),
          categorie: updated.categorie,
          synced: false,
          date_sync: null,
          date_heure_note: updated.date_heure_note.toISOString(),
          visible_pour_date_seulement: updated.visible_pour_date_seulement,
          rappel: updated.rappel?.toISOString() || null,
          typenote: updated.typenote,
          user_id: userId,
          status: 'created',
          date_modification: updated.date_modification?.toISOString(),
          parents: updated.parents,
          enfants: updated.enfants,
        };
        await actionsCollection.create(action => {
          action.type_action = 'CREATE';
          action.note = { id: updated.id, before: dto, after: dto, changes: dto };
          action.time = new Date();
        });
      }
    });

    return unownedNotes.length;
  },

  /**
   * Récupère toutes les notes
   */
  async getAll(): Promise<NoteDTO[]> {
    const notesCollection = database.get<NoteModel>('notes');
    const notes = await notesCollection.query().fetch();

    return notes
      .filter(note => note.status !== 'deleted') // Exclure les notes supprimées
      .map(note => ({
        id: note.id,
        supabase_id: note.supabase_id || '',
        nom_note: note.nom_note,
        contenu_note: note.contenu_note,
        date_creation: note.date_creation.toISOString(),
        categorie: note.categorie,
        synced: note.synced,
        date_sync: note.date_sync?.toISOString() || null,
        date_heure_note: note.date_heure_note.toISOString(),
        visible_pour_date_seulement: note.visible_pour_date_seulement,
        rappel: note.rappel?.toISOString() || null,
        typenote: note.typenote,
        user_id: note.user_id,
        status: note.status,
        date_modification: note.date_modification?.toISOString() || undefined,
        parents: note.parents,
        enfants: note.enfants
      }));
  },

  /**
   * Récupère une note par son ID local
   */
  async getById(id: string): Promise<NoteDTO | null> {
    const notesCollection = database.get<NoteModel>('notes');
    const note = await notesCollection.find(id);

    if (!note) return null;

    return {
      id: note.id,
      supabase_id: note.supabase_id || '',
      nom_note: note.nom_note,
      contenu_note: note.contenu_note,
      date_creation: note.date_creation.toISOString(),
      categorie: note.categorie,
      synced: note.synced,
      date_sync: note.date_sync?.toISOString() || null,
      date_heure_note: note.date_heure_note.toISOString(),
      visible_pour_date_seulement: note.visible_pour_date_seulement,
      rappel: note.rappel?.toISOString() || null,
      typenote: note.typenote,
      user_id: note.user_id,
      status: note.status,
      date_modification: note.date_modification?.toISOString() || undefined,
      parents: note.parents,
      enfants: note.enfants
    };
  },

  /**
   * Crée une nouvelle note
   */
  async create(noteData: NoteDTO): Promise<NoteDTO> {
    const notesCollection = database.get<NoteModel>('notes');

    let newNote: NoteModel;
    await database.write(async () => {
      newNote = await notesCollection.create(note => {
        note.supabase_id = noteData.supabase_id || '';
        note.nom_note = noteData.nom_note;
        note.contenu_note = noteData.contenu_note;
        note.date_creation = new Date(noteData.date_creation);
        note.categorie = noteData.categorie;
        note.synced = noteData.synced ?? false;
        note.date_sync = noteData.date_sync ? new Date(noteData.date_sync) : null;
        note.date_heure_note = new Date(noteData.date_heure_note || Date.now());
        note.visible_pour_date_seulement = noteData.visible_pour_date_seulement;
        note.rappel = noteData.rappel ? new Date(noteData.rappel) : null;
        note.typenote = noteData.typenote;
        note.user_id = noteData.user_id;
        note.status = noteData.status || 'created';
        note.date_modification = noteData.date_modification ? new Date(noteData.date_modification) : null;
        note.parents = noteData.parents || [];
        note.enfants = noteData.enfants || [];
      });
    });

    return {
      id: newNote!.id,
      supabase_id: newNote!.supabase_id || '',
      nom_note: newNote!.nom_note,
      contenu_note: newNote!.contenu_note,
      date_creation: newNote!.date_creation.toISOString(),
      categorie: newNote!.categorie,
      synced: newNote!.synced,
      date_sync: newNote!.date_sync?.toISOString() || null,
      date_heure_note: newNote!.date_heure_note.toISOString(),
      visible_pour_date_seulement: newNote!.visible_pour_date_seulement,
      rappel: newNote!.rappel?.toISOString() || null,
      typenote: newNote!.typenote,
      user_id: newNote!.user_id,
      status: newNote!.status,
      date_modification: newNote!.date_modification?.toISOString() || undefined,
      parents: newNote!.parents,
      enfants: newNote!.enfants
    };
  },

  async createWithWaitingAction(noteData: NoteDTO): Promise<NoteDTO> {
    const notes = database.get<NoteModel>('notes');
    const actions = database.get<WaitingActionModel>('waiting_action');
    let created!: NoteModel;
    await database.write(async () => {
      created = await notes.create(note => {
        note.supabase_id = noteData.supabase_id || '';
        note.nom_note = noteData.nom_note;
        note.contenu_note = noteData.contenu_note;
        note.date_creation = new Date(noteData.date_creation);
        note.categorie = noteData.categorie;
        note.synced = false;
        note.date_sync = null;
        note.date_heure_note = new Date(noteData.date_heure_note || Date.now());
        note.visible_pour_date_seulement = noteData.visible_pour_date_seulement;
        note.rappel = noteData.rappel ? new Date(noteData.rappel) : null;
        note.typenote = noteData.typenote;
        note.user_id = noteData.user_id || '';
        note.status = 'created';
        note.date_modification = noteData.date_modification ? new Date(noteData.date_modification) : null;
        note.parents = noteData.parents || [];
        note.enfants = noteData.enfants || [];
      });
      const dto = modelToDTO(created);
      await actions.create(action => {
        action.type_action = 'CREATE';
        action.note = { id: created.id, before: dto, after: dto, changes: dto };
        action.time = new Date();
      });
    });
    return modelToDTO(created);
  },

  async queueCreateForSync(id: string, userId: string): Promise<NoteDTO> {
    const notes = database.get<NoteModel>('notes');
    const actions = database.get<WaitingActionModel>('waiting_action');
    let updated!: NoteModel;
    await database.write(async () => {
      const note = await notes.find(id);
      if (!userId || note.user_id !== userId) throw new Error('Cette note appartient à un autre compte.');
      updated = await note.update(current => {
        if (!current.supabase_id) current.supabase_id = generateRandomId();
        current.synced = false;
        current.status = 'created';
        current.date_sync = null;
      });
      const dto = modelToDTO(updated);
      const pending = (await actions.query().fetch()).find(action => action.note?.id === id && action.type_action === 'CREATE');
      if (pending) {
        await pending.update(action => {
          action.note = { id, before: dto, after: dto, changes: dto };
          action.time = new Date();
        });
      } else {
        await actions.create(action => {
          action.type_action = 'CREATE';
          action.note = { id, before: dto, after: dto, changes: dto };
          action.time = new Date();
        });
      }
    });
    return modelToDTO(updated);
  },

  async updateWithWaitingAction(id: string, updates: Partial<NoteDTO>): Promise<NoteDTO> {
    const notes = database.get<NoteModel>('notes');
    const actions = database.get<WaitingActionModel>('waiting_action');
    let updated!: NoteModel;
    await database.write(async () => {
      const note = await notes.find(id);
      const before = modelToDTO(note);
      updated = await note.update(current => {
        if (updates.nom_note !== undefined) current.nom_note = updates.nom_note;
        if (updates.contenu_note !== undefined) current.contenu_note = updates.contenu_note;
        if (updates.categorie !== undefined) current.categorie = updates.categorie;
        if (updates.date_heure_note !== undefined) current.date_heure_note = new Date(updates.date_heure_note);
        if (updates.visible_pour_date_seulement !== undefined) current.visible_pour_date_seulement = updates.visible_pour_date_seulement;
        if (updates.rappel !== undefined) current.rappel = updates.rappel ? new Date(updates.rappel) : null;
        if (updates.typenote !== undefined) current.typenote = updates.typenote;
        if (updates.supabase_id !== undefined) current.supabase_id = updates.supabase_id;
        current.synced = false;
        current.status = before.status === 'created' ? 'created' : 'modified';
        current.date_modification = new Date();
      });
      const after = modelToDTO(updated);
      const pending = (await actions.query().fetch()).find(action => action.note?.id === id && action.type_action === 'CREATE');
      if (pending) {
        await pending.update(action => {
          action.note = { id, before: after, after, changes: after };
          action.time = new Date();
        });
      } else {
        await actions.create(action => {
          action.type_action = 'UPDATE';
          action.note = { id, before, after, changes: updates };
          action.time = new Date();
        });
      }
    });
    return modelToDTO(updated);
  },

  async deleteWithWaitingAction(id: string): Promise<void> {
    const notes = database.get<NoteModel>('notes');
    const actions = database.get<WaitingActionModel>('waiting_action');
    await database.write(async () => {
      const note = await notes.find(id);
      const snapshot = modelToDTO(note);
      const related = (await actions.query().fetch()).filter(action => action.note?.id === id);
      for (const action of related) await action.destroyPermanently();
      if (snapshot.user_id && snapshot.user_id !== 'default-user-123' && snapshot.supabase_id) {
        await actions.create(action => {
          action.type_action = 'DELETE';
          action.note = { id, before: snapshot, after: snapshot, changes: {} };
          action.time = new Date();
        });
      }
      await note.markAsDeleted();
    });
  },

  /**
   * Met à jour une note existante
   */
  async update(id: string, noteData: Partial<NoteDTO>): Promise<NoteDTO> {
    const notesCollection = database.get<NoteModel>('notes');
    let updatedNote: NoteModel;

    await database.write(async () => {
      const note = await notesCollection.find(id);
      updatedNote = await note.update(updated => {
        if (noteData.nom_note !== undefined) updated.nom_note = noteData.nom_note;
        if (noteData.contenu_note !== undefined) updated.contenu_note = noteData.contenu_note;
        if (noteData.categorie !== undefined) updated.categorie = noteData.categorie;
        if (noteData.date_heure_note) updated.date_heure_note = new Date(noteData.date_heure_note);
        if (noteData.visible_pour_date_seulement !== undefined)
          updated.visible_pour_date_seulement = noteData.visible_pour_date_seulement;
        if (noteData.rappel !== undefined)
          updated.rappel = noteData.rappel ? new Date(noteData.rappel) : null;
        if (noteData.typenote) updated.typenote = noteData.typenote;
        if (noteData.supabase_id !== undefined) updated.supabase_id = noteData.supabase_id;
        if (noteData.status) updated.status = noteData.status;
        if (noteData.synced !== undefined) updated.synced = noteData.synced;
        if (noteData.date_sync !== undefined)
          updated.date_sync = noteData.date_sync ? new Date(noteData.date_sync) : null;
        if (noteData.date_modification !== undefined)
          updated.date_modification = noteData.date_modification ? new Date(noteData.date_modification) : null;
        if (noteData.parents) updated.parents = noteData.parents;
        if (noteData.enfants) updated.enfants = noteData.enfants;
      });
    });

    return {
      id: updatedNote!.id,
      supabase_id: updatedNote!.supabase_id || '',
      nom_note: updatedNote!.nom_note,
      contenu_note: updatedNote!.contenu_note,
      date_creation: updatedNote!.date_creation.toISOString(),
      categorie: updatedNote!.categorie,
      synced: updatedNote!.synced,
      date_sync: updatedNote!.date_sync?.toISOString() || null,
      date_heure_note: updatedNote!.date_heure_note.toISOString(),
      visible_pour_date_seulement: updatedNote!.visible_pour_date_seulement,
      rappel: updatedNote!.rappel?.toISOString() || null,
      typenote: updatedNote!.typenote,
      user_id: updatedNote!.user_id,
      status: updatedNote!.status,
      date_modification: updatedNote!.date_modification?.toISOString() || undefined,
      parents: updatedNote!.parents,
      enfants: updatedNote!.enfants
    };
  },

  /**
   * Supprime une note
   */
  async delete(id: string): Promise<void> {
    const notesCollection = database.get<NoteModel>('notes');

    await database.write(async () => {
      const note = await notesCollection.find(id);
      await note.markAsDeleted(); // Mark as deleted for sync
      // Pour une suppression immédiate sans sync: await note.destroyPermanently();
    });
  },

  /**
   * Supprime définitivement une note
   * @param id L'ID de la note à supprimer définitivement
   */
  async hardDelete(id: string): Promise<void> {
    const notesCollection = database.get<NoteModel>('notes');
    await database.write(async () => {
      const note = await notesCollection.find(id);
      await note.destroyPermanently(); // Supprime définitivement la note
    });
  },

  /**
   * Récupère les notes non synchronisées
   */
  async getUnsyncedNotes(): Promise<NoteDTO[]> {
    const notesCollection = database.get<NoteModel>('notes');
    const notes = await notesCollection.query(
      Q.where('synced', false)
    ).fetch();

    return notes.map(note => ({
      id: note.id,
      supabase_id: note.supabase_id || '',
      nom_note: note.nom_note,
      contenu_note: note.contenu_note,
      date_creation: note.date_creation.toISOString(),
      categorie: note.categorie,
      synced: note.synced,
      date_sync: note.date_sync?.toISOString() || null,
      date_heure_note: note.date_heure_note.toISOString(),
      visible_pour_date_seulement: note.visible_pour_date_seulement,
      rappel: note.rappel?.toISOString() || null,
      typenote: note.typenote,
      user_id: note.user_id,
      status: note.status,
      date_modification: note.date_modification?.toISOString() || undefined,
      parents: note.parents,
      enfants: note.enfants
    }));
  },

  /**
   * Récupère les notes par catégorie
   */
  async getByCategory(category: string): Promise<NoteDTO[]> {
    const notesCollection = database.get<NoteModel>('notes');
    const notes = await notesCollection.query().fetch();
    // Filtrer les notes dont le tableau categorie contient la catégorie recherchée
    const filtered = notes.filter(note => Array.isArray(note.categorie) && note.categorie.includes(category));
    return filtered.map(note => ({
      id: note.id,
      supabase_id: note.supabase_id || '',
      nom_note: note.nom_note,
      contenu_note: note.contenu_note,
      date_creation: note.date_creation.toISOString(),
      categorie: note.categorie,
      synced: note.synced,
      date_sync: note.date_sync?.toISOString() || null,
      date_heure_note: note.date_heure_note.toISOString(),
      visible_pour_date_seulement: note.visible_pour_date_seulement,
      rappel: note.rappel?.toISOString() || null,
      typenote: note.typenote,
      user_id: note.user_id,
      status: note.status,
      date_modification: note.date_modification?.toISOString() || undefined,
      parents: note.parents,
      enfants: note.enfants
    }));
  },

  /**
   * Mark all as deleted
   */
  async markAllAsDeleted(): Promise<void> {
    const notesCollection = database.get<NoteModel>('notes');

    await database.write(async () => {
      const allNotes = await notesCollection.query().fetch();
      for (const note of allNotes) {
        await note.markAsDeleted();
      }
    });
  },

  /**
   * Clear all notes
   */
  async clearAll(): Promise<void> {
    const notesCollection = database.get<NoteModel>('notes');

    await database.write(async () => {
      const allNotes = await notesCollection.query().fetch();
      for (const note of allNotes) {
        await note.destroyPermanently();
      }
    });
  }
};
