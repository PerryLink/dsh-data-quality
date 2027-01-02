# dsh-data-quality

> Ne demandez plus au modèle de calculer de tête sur des tableaux : fournissez des données d'espace de travail et obtenez des profils auditables, un nettoyage, une vérification par contrat de schéma et des rapports.

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-data-quality
```

![Carte résultat dsh-data-quality dans DSH Web UI](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

## Présentation

`dsh-data-quality` est un plugin déterministe de qualité des données pour DeepSeek Harness. Tous les calculs statistiques, déduplications, contrôles de contrat de schéma et scores DAMA à 6 dimensions s'exécutent en TypeScript pur dans le processus hôte — avec 4 outils dédiés, la commande `/data-quality`, la compétence `data-quality-workflow`, le service `ctx.dataQuality`, l'export HTML hors ligne et des cartes d'outils Web.

## Démarrage rapide

1. Installez le plugin dans le profil cible :

```sh
dsh plugin --profile web add dsh-data-quality
```

2. Redémarrez le profil DSH correspondant.
3. Lancez une première requête : `/data-quality Run data_profile on ./data/sales.csv to generate a 6-dimension DAMA scorecard and flag dirty rows`, puis enchaînez au besoin avec `data_clean`, `data_verify` ou `data_report`.

## Fonctionnalités principales

- **Grille DAMA déterministe à 6 dimensions** : Calcule en TypeScript pur la complétude, l'unicité, la validité, la cohérence, la fraîcheur et l'exactitude (`accuracy` reste non déterminée sans contrat de schéma).
- **Ingestion multi-formats** : Lit nativement CSV, TSV, JSON, JSONL et archives `.gz`, ainsi que les classeurs `.xlsx` lorsque `ctx.officeKit` est installé.
- **Vérification des citations et comparaison de rapports** : Expose `verifyCitations`, `verifyCitationsIn` et `compareReports` sur `ctx.dataQuality` pour recouper les chiffres cités dans un texte et mesurer les gains avant/après nettoyage.
- **Rapports hors ligne traçables et cartes Web** : `data_report` génère des rapports HTML autonomes accompagnés d'échantillons de lignes probantes et de cartes Web structurées.

## Fonctionnement

![Diagramme de flux dsh-data-quality](docs/assets/dsh-data-quality-flow-v5-light.svg)

Le moteur analyse les fichiers dans les limites de `workspaceRoot` et `allowedExtensions`, calcule les métriques déterministes, attache des lignes de preuve bornées par `evidenceRowLimit` et persiste les rapports au besoin.

## Commandes, outils et interface

| Entrée | Type | Rôle |
|---|---|---|
| `data_profile` | Outil | Calcule profils de colonnes, types mixtes, doublons et score DAMA 6 dimensions |
| `data_clean` | Outil | Applique des règles déterministes de nettoyage et écrit un nouveau fichier |
| `data_verify` | Outil | Valide les données face à un contrat de schéma et des seuils qualité |
| `data_report` | Outil | Génère un rapport qualité traçable en Markdown ou HTML hors ligne |
| `/data-quality` | Commande slash | Déclenche rapidement un contrôle qualité ou consulte les rapports |
| `data-quality-workflow` | Compétence | Guide la boucle « profilage → vérification → nettoyage → re-vérification » |

## Configuration

Les 7 clés principales figurent ci-dessous ; les 11 clés complètes sont détaillées dans [docs/configuration.md](docs/configuration.md).

| Clé | Type | Défaut | Description |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Active les outils, commandes et le service qualité |
| `maxRows` | `number` | `200000` | Nombre maximal de lignes analysées par jeu de données |
| `maxFileSizeMB` | `number` | `50` | Taille maximale autorisée par fichier (Mo) |
| `evidenceRowLimit` | `number` | `20` | Nombre maximal de lignes d'exemple par catégorie d'anomalie |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | Liste blanche des extensions lisibles |
| `workspaceRoot` | `string` | `""` | Répertoire racine autorisé pour les accès (par défaut l'espace de travail actif) |
| `storeReports` | `boolean` | `true` | Persiste les rapports générés pour les comparaisons `compareReports` |

## Limites de sécurité, permissions et restrictions connues

- **Permissions déclarées** : `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **Garde-fous de chemin et de taille** : Les lectures restent confinées à `workspaceRoot` et `allowedExtensions` ; les fichiers dépassant `maxFileSizeMB` ou `maxRows` sont rejetés en amont.
- **Prérequis d'exactitude** : Sans contrat de schéma explicite ni référence de vérité, la dimension `accuracy` demeure non déterminée au lieu d'inventer un score.

## Compatibilité

DSH `>=0.4.0-rc.1 <0.5.0-0` (aligné PTC `0.4.1-alpha.1` : outils en lecture seule marqués `isConcurrencySafe`) · Node `^24.22.3 || >=26.13.1` · Protocole `harness-profile` · Licence `Apache-2.0`

## Extensions et usage avancé

- **Vérification de citations inter-plugins** : Les plugins de rédaction peuvent injecter `ctx.dataQuality` et appeler `verifyCitationsIn` pour vérifier les chiffres avant publication.
- **Intégration Office** : Avec `ctx.officeKit`, les feuilles `.xlsx` sont analysées directement sans export CSV manuel.

## FAQ

**Q : Pourquoi `accuracy` apparaît-elle non déterminée dans `data_profile` ?**
L'exactitude nécessite un contrat de schéma ou des règles métier externes ; fournissez un contrat à `data_verify` pour la calculer.

**Q : `data_clean` écrase-t-il le fichier source sur place ?**
Par défaut il écrit dans un nouveau fichier de sortie afin de préserver la source pour `compareReports`.

## Écosystème et interopérabilité

`dsh-data-quality` appartient à la famille de plugins PerryLink DSH et se combine avec `dsh-office-kit` et `dsh-param-repair`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm install
pnpm run check
```

Publié sous licence [Apache-2.0](LICENSE).
