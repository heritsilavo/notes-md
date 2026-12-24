# Audit du dépôt NoteMD pour l’intégration de Finance

Date : 22 décembre 2026
Branche auditée : codex/finance-audit
Commit après mise à jour : 21b1fde197ced06cc2ef670cc118a1d9aa403faa

## Résumé

Le dépôt contient déjà l’architecture nécessaire pour enregistrer Finance comme application métier : modules sous src/modules, registre central, routes typées et sélecteur d’application partagé. Notes et Roadmaps sont déjà séparés de cette façon. Finance n’est toutefois pas implémenté : aucun écran, modèle, service, table ou endpoint financier n’a été trouvé.

L’infrastructure locale est WatermelonDB/SQLite, base notesApp au schéma v6, avec quatre collections métier. La synchronisation actuelle concerne les notes et leur file d’attente. La session Supabase est restaurée depuis Keychain, mais aucune politique de synchronisation Finance n’existe. Le choix de protection des données financières au repos et la séparation des données entre profil local et comptes connectés sont à traiter avant P1.

## Périmètre vérifié

- Entrée React Native et composition : App.tsx, src/app/AppRoot.tsx, ApplicationProviders et ApplicationNavigator.
- Registre et navigation : AppModuleRegistry, appModules, modules Notes/Roadmaps, AppSwitcher, EnumRouteNames et RootStackParamList.
- Données : WatermelonDB, schéma, migrations, modèles, services locaux et DTO de note.
- Réseau et identité : NetInfo, AuthContext, AuthService, stockage sécurisé de session, services Supabase et migrations SQL versionnées.
- Configuration et validation : package.json, yarn.lock, package-lock.json, Jest, TypeScript, workflow Android et flavors.
- Documentation de référence : architecture, stockage, synchronisation, conventions, tests et décision 039.

Les quatre documents d’entrée de Finance ont été lus. La documentation existante a été confrontée au code et à la configuration présents ; les conclusions ci-dessous privilégient le code.

## Architecture et intégration UI

Le projet est une application React Native CLI 0.79.2 avec React 19, TypeScript 5, React Navigation 7 et React Native Paper. App.tsx importe les polyfills puis monte AppRoot. Le navigateur enregistre toutes les routes de modules depuis AppModuleRegistry ; les routes AUTH et biométrie restent transversales.

Le registre est assemblé dans src/app/modules/appModules.ts. Les modules Notes et Roadmaps exportent chacun une déclaration contenant identifiant, libellé, icône, route d’entrée et écrans. AppSwitcher et ApplicationNavigator consomment le même registre. Les routes restent globales et doivent être ajoutées à EnumRouteNames et RootStackParamList.

Conséquence : Finance peut être ajoutée comme src/modules/finance/module.ts et être déclarée dans appModules. Ses écrans devraient rester dans src/modules/finance, avec les noms d’écran PascalCase. Le registre ne fournit pas encore de couche de services ou de persistance propre à un module ; celle-ci reste à concevoir.

## Persistance et identité des données

src/database/index.ts configure WatermelonDB avec l’adaptateur SQLite et le nom de base notesApp. Le schéma courant est version 6 et comprend notes, waiting_action, roadmaps et roadmap_nodes. Les modèles et services correspondants sont au niveau racine. La migration enregistrée est la création des tables Roadmaps vers v6 ; aucune table Finance ni migration v7 n’existe.

Pour une note, l’identifiant WatermelonDB/SQLite est distinct de supabase_id. user_id représente le propriétaire distant. Les notes locales sans propriétaire existent également. Il ne faut pas réutiliser ces conventions implicitement pour Finance : un identifiant local stable, un éventuel propriétaire, une portée de profil local et un futur identifiant distant devront avoir un sens explicite.

Les écritures de notes passent par des services WatermelonDB et, pour le hors-ligne, par waiting_action. Certaines opérations associées sont réalisées dans un même database.write. Cette file sérialise des actions spécifiques aux notes ; elle ne constitue pas un mécanisme générique de synchronisation financière.

## Authentification, réseau et synchronisation

AuthContext expose session, utilisateur, verrou biométrique et actions d’authentification. Le stockage de session Supabase utilise react-native-keychain et migre une valeur historique depuis AsyncStorage. Le booléen de biométrie est conservé dans AsyncStorage. La navigation attend la restauration d’authentification et affiche le verrou biométrique avant les routes de l’application.

NetInfo est exposé par ConnectionStateProvider ; les services de notes vérifient également la connexion et l’utilisateur Supabase. Les migrations Supabase consultées protègent la table notes par RLS propriétaire et définissent l’envoi d’une copie de note. Le type Database et les services distants actuellement présents décrivent notes et fonctions associées, pas Finance.

La déconnexion purge des notes synchronisées du compte courant via WatermelonNoteService. Aucun comportement de purge, de conservation, de verrouillage ou de transfert de propriété n’est défini pour de futures données Finance. Ne pas brancher Finance sur la file note ou sur les endpoints notes.

## Sécurité observée et lacunes

- Aucun chiffrement applicatif de la base WatermelonDB/SQLite ni gestion de clé propre aux données financières n’a été observé dans la configuration actuelle.
- Le verrou biométrique masque l’interface ; il ne prouve pas à lui seul le chiffrement de la base locale.
- src/services/crypto-js.ts contient des journaux qui écrivent le contenu traité et la clé de chiffrement dans la console. C’est un risque préexistant à corriger avant toute donnée financière ; aucune valeur de clé n’est reproduite dans ce rapport.
- La configuration Supabase vient de variables d’environnement injectées par Babel. Les valeurs des fichiers .env n’ont pas été lues ni copiées dans les livrables.
- Les règles RLS existantes protègent notes, mais ne couvrent aucune table Finance.

La conformité du stockage actuel aux exigences de confidentialité Finance n’est pas établie. Il faut décider d’une protection au repos adaptée et vérifier les implications Android/iOS avant de stocker des données financières réelles.

## Configuration et validation

package.json déclare Yarn, Jest, ESLint et Android. La CI configure Node 22 et Yarn Classic, puis assemble les APK dev, uat et prod ; elle n’exécute pas Jest, ESLint ou TypeScript. Le projet contient aussi package-lock.json, tandis que yarn.lock est le lockfile utilisé dans la CI. Android déclare les flavors dev, uat et prod. iOS est présent dans le dépôt.

Les tests Jest existants couvrent notamment l’application, le registre de modules, les interactions Roadmap, le formatage de note, les préférences de liste et la présentation de la file d’attente. Aucun test Finance n’existe. Aucun test ni build n’a été exécuté pendant cet audit, conformément au périmètre demandé.

## Écarts entre documents et code

- Le guide Finance propose codex/finance en minuscules. Le dépôt contient déjà codex/FINANCE ; les livrables de cet audit utilisent ce dossier existant.
- Le contexte projet décrit déjà le registre modulaire et les fichiers de configuration actuels ; ce point est confirmé par le code.
- Les valeurs de budget, de salaire et le snapshot du 21 novembre 2026 sont des références métier uniquement. Aucun code observé ne les enregistre comme données.
- Les objectifs de synchronisation Finance, de sauvegarde et de chiffrement sont des exigences, pas des capacités actuelles.

## Conclusion et prérequis

Le chemin d’intégration UI est clair et ne requiert pas de remplacer Notes ou Roadmaps. Le principal travail P1 est le domaine financier et sa persistance locale versionnée. Avant la réalisation, il faut préciser le profil local et son rapport aux comptes authentifiés, décider de la protection des données au repos, et confirmer que la synchronisation distante est hors du MVP P1 ou définir une stratégie complète. Les questions métier restantes sont consignées dans le plan et le registre des risques.
