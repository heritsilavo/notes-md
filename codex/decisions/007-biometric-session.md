# 007 — Stockage sécurisé et verrou biométrique

Décision du 15 décembre 2026 : les valeurs de session Supabase sont désormais stockées dans le Keychain/Android Keystore via `react-native-keychain`. Les anciennes valeurs présentes dans AsyncStorage sont migrées une seule fois lors de leur lecture, puis supprimées de l'ancien stockage.

L'empreinte est facultative. Lorsqu'elle est activée depuis l'écran Compte, un marqueur protégé par biométrie est créé dans le stockage natif. Au prochain démarrage avec une session persistée, NoteMD affiche un écran de verrouillage et demande l'empreinte avant de rendre la navigation accessible. Le repli par mot de passe demande le mot de passe du compte déjà ouvert, le vérifie auprès de Supabase et ne déverrouille qu'après succès ; il ne ferme pas la session et ne purge pas le cache. La réauthentification par mot de passe nécessite Internet. L'utilisateur peut aussi désactiver l'empreinte depuis l'écran Compte.

Le mode local reste disponible sans session. La biométrie ne transmet aucune donnée à Supabase et aucun mot de passe n'est enregistré par NoteMD.

Le fonctionnement de l'empreinte a été confirmé par l'utilisateur en production. Le nouveau parcours de repli par mot de passe doit encore être vérifié dans un build Android avant publication ; iOS reste à vérifier lors de la préparation de cette plateforme.
