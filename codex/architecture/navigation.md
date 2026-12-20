# Navigation

Native Stack unique dans App. Home est le premier écran. Les routes et payloads sont définis dans `enum-route-names.ts` et `root-stack-param-list.ts`.

La pile métier est composée depuis `AppModuleRegistry` (`src/app/modules/appModules.ts`). Chaque `src/modules/<id>/module.ts` déclare le libellé, l’icône, la route d’entrée et ses écrans. AppSwitcher lit les modules via `AppModuleContext`, et la navigation enregistre leurs écrans. AUTH reste une route transversale enregistrée à part. Une nouvelle route doit être ajoutée aux types partagés et à la déclaration de son module. Les noms de routes sont globaux et uniques.

| Route | Paramètres |
|---|---|
| Home | `refresh_note?` |
| NoteEditor | `note`, `isEditing`, `isExistingNote` |
| CompareNoteScreen | `noteTitle`, `id`, `supabase_id` |
| WaitingActions | Aucun |
| RoadmapList | Aucun |
| RoadmapCreate | Aucun |
| RoadmapDetail | `roadmapId`, `roadmap` |

Plusieurs écrans élargissent le type navigation à `ParamListBase`. Le retour combine les contrôles UI et la pile native. Aucun deep link ou mécanisme de restauration d’état de navigation identifié. Vérifier le retour matériel et la présence de brouillons non enregistrés.
