# 007 — Stockage sécurisé et verrou biométrique

Décision du 15 décembre 2026 : les valeurs de session Supabase sont désormais stockées dans le Keychain/Android Keystore via `react-native-keychain`. Les anciennes valeurs présentes dans AsyncStorage sont migrées une seule fois lors de leur lecture, puis supprimées de l'ancien stockage.

L'empreinte est facultative. Lorsqu'elle est activée depuis l'écran Compte, un marqueur protégé par biométrie est créé dans le stockage natif. Au prochain démarrage avec une session persistée, NoteMD affiche un écran de verrouillage et demande l'empreinte avant de rendre la navigation accessible. L'utilisateur peut annuler et revenir à la connexion classique, ou désactiver l'empreinte depuis l'écran Compte.

Le mode local reste disponible sans session. La biométrie ne transmet aucune donnée à Supabase et aucun mot de passe n'est enregistré par NoteMD.

La disponibilité et le comportement final doivent encore être vérifiés sur un appareil Android avec une empreinte réellement configurée, ainsi que sur iOS lors de la préparation de cette plateforme.
