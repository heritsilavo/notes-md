# API distante

Client `@supabase/supabase-js` typé dans `src/services/supabase.ts`, avec stockage de session AsyncStorage, refresh configuré et polyfill URL. Paramètres `SUPABASE_URL`, `SUPABASE_KEY`, `CRYPTO_JS_KEY`. Le service distant lit, crée, modifie et supprime logiquement dans `notes`. Il a aussi des méthodes annexes, dont recherche par titre et hard delete. Le contenu Markdown passe par CryptoJS au franchissement de la frontière distante.

Le SQL et la documentation web décrivent les champs attendus. Les politiques et données réellement déployées restent à vérifier. Les roadmaps et la file n’ont pas d’API distante propre dans les parcours observés.
