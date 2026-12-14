# Diagrammes

```mermaid
flowchart LR
  A[MainActivity ou AppDelegate] --> I[index.js et AppRegistry]
  I --> P[App et providers]
  P --> H[Home]
  H --> E[NoteEditor]
  E --> C[CompareNoteScreen]
  H --> W[WaitingActions]
  H --> R[RoadmapList]
  R --> N[RoadmapCreate]
  R --> D[RoadmapDetail]
  N --> D
```

```mermaid
flowchart LR
  UI[Écrans et hooks] --> L[Services WatermelonDB]
  L --> DB[(notesApp SQLite)]
  UI --> R[RemoteNoteService]
  L -->|Rejeu| R
  R --> AES[Conversion et chiffrement du contenu]
  AES --> S[(Supabase notes)]
  UI --> NET[NetInfo]
  UI -->|Roadmaps et étapes| L
```

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant E as NoteEditor
  participant L as SQLite
  participant S as Supabase
  U->>E: Enregistrer une nouvelle note
  alt Connexion et réponse valide
    E->>S: Créer
    E->>L: Persister le DTO
    E->>S: Renseigner l'identifiant local
  else Hors ligne
    E->>L: Persister note et action par écritures séparées
    U->>L: Confirmer le rejeu depuis Home
    L->>S: Appliquer les actions
  end
```
