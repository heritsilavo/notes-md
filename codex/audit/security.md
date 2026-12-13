# Sécurité

Suivre NMD-06, NMD-10, NMD-12 et NMD-14 dans le [catalogue](full-audit.md). Le contenu seul est chiffré pour les appels distants. Le titre et les métadonnées restent distincts. Les arguments injectés par Babel sont distribués dans le bundle. Confirmer le rôle de la clé Supabase et la portée du chiffrement. Une clé privilégiée doit rester côté serveur. La présence d’un paramètre nommé clé ne permet pas d’établir son rôle.

Android demande INTERNET et ACCESS_NETWORK_STATE. La sauvegarde Android est désactivée dans le manifeste principal. Examiner les réglages du manifeste fusionné et de l’ATS iOS lors de la validation. L’activité exportée est le launcher. Le Markdown passe par un composant natif de rendu. Contrôler la politique de liens et d’images sur appareil. Aucun flux WebView applicatif repéré.

La CI prépare ses fichiers d’environnement depuis les secrets GitHub et dispose de permissions d’écriture. Revoir les permissions selon push/PR et le comportement des forks. Aucune valeur privée copiée dans le rapport. Aucune conclusion sur l’absence de secrets dans tout l’historique.
