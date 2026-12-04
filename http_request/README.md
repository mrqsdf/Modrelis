# Tests du stockage et de l’API

## Scénarios fonctionnels

Dans IntelliJ, lance chaque fichier `.http` de haut en bas contre un backend de test. Chaque scénario crée ses propres entités, conserve leurs UUID pour les requêtes suivantes et les supprime en fin de parcours.

Pour initialiser un schéma vide sur un serveur MySQL dont le moteur par défaut est différent, lance le backend de test avec `--spring.datasource.hikari.connection-init-sql=SET SESSION default_storage_engine=InnoDB` comme argument unique.

- `Project.http` et `CardType.http` vérifient que la description modifiée est relue par une requête distincte.
- `Card.http` effectue deux mises à jour du même fichier, lit le premier contenu pour alimenter le cache, puis vérifie que le second est visible après le rejet d’un update invalide.
- `CardField.http` couvre les définitions de champs stockées en base. Les valeurs d’une carte sont couvertes dans `Card.http`.

Les réponses HTTP vérifient le contenu visible par le client. Le test d’intégration vérifie aussi la présence des fichiers. Les requêtes de suppression retirent les entités de la base, et les JSON de scénario peuvent rester sur le disque.

## Tests Java

Depuis `ModrelisBackend`, lance les tests isolés de stockage et du dépôt Git local.

```powershell
.\gradlew.bat test --tests '*FileManagerTest' --tests '*GitRepositoryManagerTest'
```

Le test MySQL utilise un schéma dédié existant dont le nom commence par `modrelis_test_`. Sur un schéma vide, Flyway applique les migrations au démarrage du test. Le compte MySQL configuré dans le backend doit avoir accès à ce schéma.

```powershell
$env:MODRELIS_TEST_SCHEMA = 'modrelis_test_file_updates'
.\gradlew.bat test --tests '*FileUpdateIntegrationTest'
```

Le test d’intégration utilise un dossier temporaire pour les JSON. Il vérifie les noms de fichiers, le remplacement du fichier de carte et la relecture du contenu après chaque mise à jour.
