# dsh-data-quality

> Deja de pedir al modelo que haga cálculos mentales sobre tablas: introduce datos del espacio de trabajo y obtén perfiles auditables, limpieza, verificación, contratos de esquema e informes.

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)

```sh
dsh plugin --profile web add dsh-data-quality
```

> Plugin comunitario, sin afiliación con DeepSeek. Repositorio oficial: [PerryLink/dsh-data-quality](https://github.com/PerryLink/dsh-data-quality) ([espejo Gitee](https://gitee.com/perrylink/dsh-data-quality)).

![dsh-data-quality real tool result card: expanded data_profile arguments and six-dimension DAMA scorecard in DeepSeek Harness Web UI](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

*Captura real histórica (2026-12-13, DSH `dsh-v0.3.0-rc.1`): salida de `data_profile` sobre `fixtures/dirty-fund-holdings.csv` mostrando 10 filas × 6 columnas, 10.0% de duplicados, advertencias de tipos mixtos y tarjeta DAMA de 6 dimensiones (completitud 96.7%, unicidad 90.0%, validez 91.4%, consistencia 87.9%, actualidad 100.0%, global 93.2%).*

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **18,909** (2026-08-19 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-19:2026-12-21/dsh-data-quality); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Introducción

`dsh-data-quality` es un plugin determinista de calidad de datos para DeepSeek Harness. Todo el perfilado, deduplicación, validación de contratos de esquema y puntuación DAMA en 6 dimensiones se ejecutan en TypeScript puro dentro del proceso host, ofreciendo 4 herramientas dedicadas, el comando `/data-quality`, la habilidad `data-quality-workflow`, el servicio `ctx.dataQuality`, exportación de informes HTML sin conexión y tarjetas Web.

## Inicio rápido

1. Instala el plugin en tu perfil de destino:

```sh
dsh plugin --profile web add dsh-data-quality
```

2. Reinicia el perfil de DSH.
3. Ejecuta `/data-quality` o pide al modelo invocar `data_profile` sobre un conjunto de datos del espacio de trabajo y continúa con `data_clean`, `data_verify` o `data_report`.

## Capacidades principales

- **Tarjeta DAMA determinista de 6 dimensiones**: calcula completitud, unicidad, validez, consistencia, actualidad y exactitud en TypeScript puro (dejando exactitud indeterminada si no se proporciona un contrato de esquema).
- **Ingesta multiformato**: admite CSV, TSV, JSON, JSONL y archivos `.gz` comprimidos de forma nativa, además de libros Office cuando `ctx.officeKit` está instalado.
- **Verificación de citas y comparación de informes**: expone `verifyCitations`, `verifyCitationsIn` y `compareReports` en `ctx.dataQuality` para contrastar cifras citadas en texto frente a los datos fuente y medir mejoras antes/después de la limpieza.
- **Informes sin conexión auditables y tarjetas Web**: `data_report` genera informes HTML autónomos sin conexión con filas de evidencia junto con tarjetas estructuradas en la Web UI.

## Cómo funciona

![dsh-data-quality workflow: workspace files enter the pure TypeScript engine for profiling, cleaning, schema verification, and offline reporting while exposing ctx.dataQuality to peer plugins](docs/assets/dsh-data-quality-flow-v5-light.svg)

Los archivos se analizan dentro de los límites de `workspaceRoot` y `allowedExtensions` mediante un motor TypeScript determinista. Cada incidencia señalada conserva filas de evidencia acotadas (`evidenceRowLimit`) y los informes pueden persistirse para comparaciones entre ejecuciones.

## Comandos, herramientas e interfaz

| Superficie | Tipo | Propósito |
|---|---|---|
| `data_profile` | Herramienta | Calcula perfiles de columna, tipos mixtos, duplicados y la tarjeta DAMA de 6 dimensiones |
| `data_clean` | Herramienta | Aplica reglas explícitas y deterministas de limpieza y escribe un archivo limpio |
| `data_verify` | Herramienta | Valida datos frente a un contrato de esquema y puertas de calidad |
| `data_report` | Herramienta | Genera informes de calidad trazables en Markdown o HTML sin conexión |
| `/data-quality` | Comando de barra | Lanza comprobaciones rápidas de conjuntos de datos e inspecciona informes guardados |
| `data-quality-workflow` | Habilidad | Guía al modelo por un ciclo perfilar → verificar → limpiar → volver a verificar |

## Configuración

A continuación se listan las 7 claves de configuración más comunes. Para las 11 claves, tipos y valores predeterminados, consulta [docs/configuration.md](docs/configuration.md).

| Clave | Tipo | Predeterminado | Descripción |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Activa las herramientas, comandos y servicio de calidad de datos |
| `maxRows` | `number` | `200000` | Número máximo de filas analizadas por conjunto de datos |
| `maxFileSizeMB` | `number` | `50` | Tamaño máximo por archivo en megabytes |
| `evidenceRowLimit` | `number` | `20` | Máximo de filas de evidencia de muestra adjuntas por categoría de incidencia |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | Lista blanca de extensiones de archivo legibles |
| `workspaceRoot` | `string` | `""` | Directorio raíz límite para acceso a datos (por defecto el espacio de trabajo activo) |
| `storeReports` | `boolean` | `true` | Persiste informes generados para comparaciones posteriores con `compareReports` |

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos declarados**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **Controles de ruta y tamaño**: las lecturas se restringen a `workspaceRoot` y `allowedExtensions`, rechazando tempranamente archivos que superen `maxFileSizeMB` o `maxRows` para evitar agotamiento de memoria.
- **Condición previa de exactitud**: sin un contrato de esquema explícito o referencia de verdad, la dimensión `accuracy` permanece indeterminada en lugar de inventar una puntuación.

## Compatibilidad

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.22.3 || >=26.13.1` · Protocol `harness-profile` · License `Apache-2.0`
<!-- automd:compat -->

## Extensiones y uso avanzado

- **Comprobación de citas entre plugins**: los plugins de redacción o investigación pueden inyectar `ctx.dataQuality` y llamar a `verifyCitationsIn` para verificar cifras frente a las tablas fuente antes de emitir el resultado final.
- **Integración con libros Office**: cuando `ctx.officeKit` está presente, las hojas `.xlsx` pueden perfilarse y verificarse directamente sin exportar manualmente a CSV.

## FAQ

**P: ¿Por qué `accuracy` aparece indeterminada en `data_profile`?**
La exactitud requiere un contrato de esquema explícito o un conjunto de reglas de referencia; pasa un contrato a `data_verify` para evaluarla.

**P: ¿`data_clean` sobrescribe el archivo original?**
Por defecto escribe en una nueva ruta de salida y mantiene intacto el archivo original para que `compareReports` pueda comparar métricas antes y después.

## Ecosistema e interoperabilidad

`dsh-data-quality` forma parte de la familia de plugins PerryLink DSH y se integra limpiamente con `dsh-office-kit` y `dsh-param-repair`. Consulta el catálogo completo de 99 plugins en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```sh
pnpm install
pnpm run check
```

Licencia [Apache-2.0](LICENSE).

<!-- automd:footer -->
