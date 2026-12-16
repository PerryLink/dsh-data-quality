<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-tool-card-2026-12-13.png" width="100%" alt="Tarjeta real del resultado de dsh-data-quality: la llamada data_profile expandida en la interfaz web de DeepSeek Harness, con sus argumentos de entrada y la salida real">

<sub>Captura real histórica (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>, capturada antes de las tarjetas Web integradas del cliente): la interfaz web renderiza el resultado de <code>data_profile</code> sobre el fixture incluido <code>fixtures/dirty-fund-holdings.csv</code> — 10 filas × 6 columnas, 1 fila duplicada (10,0%), notas de tipos mixtos en nav/nav_date/holding_value y la tarjeta DAMA de seis dimensiones (completeness 96,7%, uniqueness 90,0%, validity 91,4%, consistency 87,9%, timeliness 100,0%, accuracy sin determinar). La sesión es un fixture v4 validado por el host y construido con la salida real, no un mockup.</sub>

# dsh-data-quality

Versión actual `0.3.37`.

**Deja de hacer que el modelo calcule: dale un CSV y recibe un perfil, un dataset limpio y un informe que puedes reabrir.**

Un plugin determinista de calidad de datos para DeepSeek Harness: cuatro herramientas, contratos de tabla personalizados y compuertas de calidad, perfilado/limpieza/verificación deterministas, un scorecard DAMA de seis dimensiones, informes rastreables identificados por workspace, comando/skill/tarjetas Web opcionales y entradas gzip/Office — todo calculado en TypeScript puro dentro del proceso del harness.

Última verificación: DeepSeek Harness `dsh-v0.3.0-rc.3` (2026-12-16).

[Instalar](#instalación-en-tres-pasos) · [Configuración](#configuración) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.2--0%20%3C0.4.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibilidad)
[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=flat-square&labelColor=2B3245)](#compatibilidad)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-data-quality?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/PerryLink/dsh-data-quality/badge)](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-data-quality)
[![DSH Market](https://img.shields.io/badge/DSH_Market-listed-4B67B4?style=flat-square&labelColor=2B3245)](https://dsh.market/)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-data-quality)

```sh
dsh plugin --profile <name> add dsh-data-quality
```

</div>

<sub>Plugin comunitario, no afiliado a DeepSeek. Repositorio canónico: <https://github.com/PerryLink/dsh-data-quality> (Gitee es un espejo).</sub>

## Qué es

Dale al modelo un dataset del workspace (CSV/TSV/JSON/JSONL, sus variantes `.gz` u hojas de cálculo de Office mediante el OfficeKit opcional) y `dsh-data-quality` lo lee como un dataset estructurado y calcula con funciones puras todo lo que deberías saber: filas y columnas, qué columnas son de tipo mixto, cuánto falta, cuánto está duplicado, cómo son las distribuciones numéricas, de fechas y de cadenas — y al final un scorecard DAMA de seis dimensiones. La limpieza, la verificación y los contratos de schema se expresan de forma declarativa; cada ejecución persiste un informe trazable en el dominio de almacenamiento `data_quality` y devuelve un `reportKey`, así que cada número que muestra el modelo se puede reabrir en vez de "sentirse". Todo el cálculo es TypeScript dentro del proceso del harness: sin red, sin credenciales, sin llamadas al modelo; la conversión de Office, cuando está habilitada, se delega al servicio OfficeKit del host.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-light.svg" width="100%" alt="Estructura de dsh-data-quality: un dataset de solo lectura (.csv/.tsv/.json/.jsonl con maxRows 200000 y maxFileSizeMB 64) se abre en abanico a los instrumentos deterministas profile, clean y verify; clean además escribe el perfil clean-diff antes/después y entrega su tabla de salida a verify; todas las ejecuciones confluyen en el libro de informes del dominio data_quality con el reportKey determinista, data_report reabre o exporta informes, y el cable de relectura contrasta las citas con la instantánea: verified / mismatch / not-found / unverifiable">
</picture>

## Instalación en tres pasos

1. **Instalar** (elige un canal):

   ```sh
   # canal git (main más reciente; equivale a git+https://github.com/PerryLink/dsh-data-quality.git)
   dsh plugin --profile web add github:PerryLink/dsh-data-quality
   # canal npm (versiones publicadas)
   dsh plugin --profile web add dsh-data-quality
   # canal tarball: pnpm pack en este repo y luego
   dsh plugin --profile web add ./dsh-data-quality-<version>.tgz
   ```

   El primer `add` por el canal git falla porque pnpm bloquea la compilación `prepare` del paquete. Copia la clave exacta que imprime pnpm en el `pnpm-workspace.yaml` del perfil y vuelve a ejecutar:

   ```yaml
   allowBuilds:
     'dsh-data-quality': true
   ```

   Reinicia el perfil tras instalar (los bundles se activan al reiniciar).

2. **Configuración mínima** (los valores por defecto ya corren; sube las protecciones si hace falta):

   ```yaml
   - insert:
       - id: dsh-data-quality
         name: dsh-data-quality
         config:
           maxRows: 200000
           maxFileSizeMB: 64
   ```

3. **Verificar que está montado**:

   ```sh
   dsh --profile web --dump-config | grep -A2 'id: dsh-data-quality'
   ```

   Luego, en un workspace que contenga un CSV, pide al agente:

   > Perfila `holdings.csv`, luego límpialo recortando espacios, deduplicando por `fund_code` y normalizando las unidades 万/亿 de la columna `holding_value`; finalmente verifica que `fund_code` sea único y no nulo.

**Desinstalar**: `dsh plugin --profile web remove dsh-data-quality` (o borra la fila del patch del perfil).

## Capacidades clave

- **Servicio `ctx.dataQuality`** — un servicio Cordis que otros plugins pueden consumir opcionalmente (`inject = ['dataQuality']`). Implementa el contrato congelado `verifyCitations(request)` y el complemento consciente del workspace `verifyCitationsIn(workspace, request, options?)`: los números/cadenas citados en un documento se contrastan con una instantánea del dataset con comparación numérica por tolerancia relativa y estados `verified` / `mismatch` / `not-found` / `unverifiable`. También expone las operaciones profile/clean/verify detrás de las herramientas, `getReport` / `listReports` (filtrar/ordenar/paginar), `renderReportHtml` / `exportReportHtml` y `compareReports`.
- **Herramienta `data_profile`** — conteos de filas/columnas, tipos de columna inferidos, tasas de faltantes, conteos de únicos, distribuciones numéricas (incluidos `sum` y `stddev` poblacional), atípicos IQR, resúmenes de rangos/formato de fechas, resúmenes de longitud/espacios de cadenas, supuestos centinelas de valores faltantes, identidad de la fuente codificada en hexadecimal y detección de filas duplicadas por hash sha256 de contenido de la tabla completa. Incluye un scorecard DAMA determinista de seis dimensiones (completeness, uniqueness, validity, consistency, timeliness, accuracy); accuracy se informa como undetermined sin un schema declarado y nunca se inventa. Pasa `industryPreset`, un `schema` en línea o un contrato de tabla `schemaPath` para que accuracy sea determinable; accuracy entonces puntúa las comprobaciones de schema (presencia, tipo, nullable, único, rango, patrón, enum) en lugar de solo la concordancia de tipo de columna. Muestreo sistemático determinista opcional.
- **Herramienta `data_clean`** — reglas declarativas de limpieza en orden: `dedupe`, `fill-missing`, `coerce-type`, `normalize-unit`, `trim`, `map-values` (los booleanos se convierten a booleanos reales y los registros cuentan solo las celdas que realmente cambian). Devuelve un registro de auditoría por regla, un resumen de contrato previo a la entrega y una vista previa acotada; solo escribe cuando se indica `outputPath`, nunca sobrescribe el origen, admite `ifExists: "fail"|"overwrite"` e informa `replaced`. La salida limpia puede ser `.csv`/`.tsv`/`.json`/`.jsonl`, opcionalmente `.gz`; la salida de Office se rechaza.
- **Herramienta `data_verify`** — reglas declarativas de fila (`not-null`, `unique`, `range`, `regex`, `enum`, `cross-column`, `freshness`), comprobaciones opcionales de schema de tabla (`schema` o `schemaPath`; las reglas pueden omitirse para una compuerta solo de schema) y expectativas de métricas sobre `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount` y `schemaConformance`. Las expectativas admiten igualdad con tolerancia relativa o umbrales `<=`/`>=`/`<`/`>`; una regla o compuerta que falla es un resultado normal `passed: false`, nunca un error de herramienta.
- **Herramienta `data_report`** — lee informes persistidos: por `reportKey` exacto, o por `kind` con filtros `workspace`/`dataset`/`since`, ordenación y paginación `limit`/`offset`. La representación HTML offline cubre informes de profile, clean, verify y citations; indica `outputPath` para escribir un archivo atómicamente en el workspace y devolver `htmlPath`/`htmlBytes` en lugar de poner el documento en el contexto del modelo.
- **Informes duraderos y trazables** — cada ejecución de profile/clean/verify/citations se persiste en el dominio de almacenamiento `data_quality` con `workspace`, `sourceSha256`/`sourceBytes`, `schemaVersion` (en todos los tipos de informe), `schemaSha256` cuando corresponde y un `sequence` por proveedor; la clave del informe incorpora la identidad de workspace/origen/secuencia, así que las colisiones del mismo milisegundo y de múltiples workspaces ya no sobrescriben informes. Los informes de clean también persisten la vista previa acotada y el resumen de contrato; cada ejecución de clean persiste además un informe de perfil `clean-diff` antes/después. La retención opcional `maxReportsPerKind` conserva los N más recientes por tipo.
- **Amplitud de entrada e integración opcional con el host** — datasets de texto gzip y salida; hojas de cálculo de Office (`.xls`/`.xlsx`/`.ods`) mediante el puente opcional `ctx.officeKit` (xlsx→csv, `sheet` opcional). Las rutas del workspace siguen `ctx.workingDirectory`; las escrituras pasan por el proveedor opcional `ctx.fs` con la política de sandbox de la sesión y un respaldo atómico. Un comando `/data-quality` (list/latest/show/html/diff) y la skill `data-quality-workflow` se montan solo cuando existen `ctx.commands` / `ctx.skills`. El bundle opcional del cliente Web registra cuatro tarjetas `tool.call.toolview` indexadas usando `presentationMeta` duradero.
- **Eventos de sesión** — en hosts que pueden transportarlos con seguridad, las ejecuciones añaden eventos `data-quality/profile` / `data-quality/clean` / `data-quality/verify` (con la marca `ignorable` donde se admite). En la línea publicada `0.3.0-rc.3`, un plugin externo todavía no puede estampar de forma segura eventos de sesión desconocidos como ignorables, así que el append se omite por diseño — el informe del dominio de almacenamiento es siempre la copia duradera (véase «Limitaciones conocidas»).

```text
holdings.csv ──data_profile──▶ informe ──data_clean──▶ outputPath
                   │                                    │
                   └──── dominio data_quality · reportKey ──┴──data_verify──▶ passed / filas de evidencia
```

### Herramientas y superficies

#### `data_profile({ path, sample?, industryPreset?, schema?, schemaPath?, sheet? })`

Perfila un dataset del workspace. `path` es relativo al workspace (`.csv`/`.tsv`/`.json`/`.jsonl` y sus variantes `.gz`, además de `.xlsx`/`.xls`/`.ods` mediante el `officeKit` opcional; JSON debe ser un array de objetos planos; `sheet` selecciona una hoja de Office). `sample` toma cada `ceil(N/sample)`-ésima fila para las tarjetas de columna (determinista; los conteos de filas siguen siendo exactos). `industryPreset` (`retail`/`saas`/`fund`/`real-estate`/`e-commerce`/`healthcare`/`logistics`/`manufacturing`/`energy`) inyecta las columnas esperadas de esa industria; un `schema` en línea o un contrato JSON en `schemaPath` del workspace da un contrato más fuerte y explícito (son mutuamente excluyentes con `industryPreset` y entre sí). Los presets desconocidos, los schemas malformados y las regex inseguras fallan ruidosamente. Devuelve el informe estructurado — conteos de filas/columnas, tasa de duplicados e índices acotados de filas, distribuciones numéricas (ahora con `sum`/`stddev`), rangos de fechas y conteos de formato, longitudes/espacios de cadenas, supuestos centinelas faltantes, `encoding` del archivo, hash de workspace/origen, identidad del schema y el scorecard DAMA ponderado de seis dimensiones — y renderiza un resumen legible por columna más el scorecard.

#### `data_clean({ path, rules, outputPath?, dryRun?, sheet?, ifExists? })`

Aplica `rules` en orden de array; cada regla ve la salida de la anterior. Referencia de reglas:

| Regla | Campos extra | Semántica |
|---|---|---|
| `dedupe` | `columns?` | Elimina filas cuya combinación de columnas clave duplica una fila anterior (se conserva la primera; todas las columnas si se omite). |
| `fill-missing` | `column`, `strategy`, `value?` | Rellena faltantes: `constant` (requiere `value`), `mean`/`median` (columnas numéricas), `forward` (valor anterior no faltante). |
| `coerce-type` | `column`, `to` | Convierte a `number`/`date` (ISO)/`boolean`; los fallos quedan como faltantes y se cuentan en el registro. |
| `normalize-unit` | `column`, `factors` | Quita el sufijo de unidad y multiplica (`{"万": 10000, "亿": 100000000}`); los numéricos planos también se convierten. |
| `trim` | `columns?` | Recorta espacios en celdas de texto (todas las columnas si se omite). |
| `map-values` | `column`, `map`, `else?` | Mapeo por coincidencia exacta; los valores no mapeados se conservan (`keep`, por defecto) o quedan `missing`. |

El mapa de unidades es un objeto plano sufijo→multiplicador — el ejemplo del fixture:

```json
{"万": 10000, "亿": 100000000}
```

El archivo de origen **nunca** se sobrescribe. Con `outputPath` el dataset limpio se escribe allí (confinado al workspace, formato por extensión, opcionalmente `.gz`; la salida de Office se rechaza); sin él la ejecución es solo vista previa. Las salidas existentes fallan solo con `ifExists: "fail"`; el valor por defecto es una escritura atómica con sobrescritura y el resultado informa `replaced`. Con `dryRun: true` no se escribe ningún archivo ni se persiste nada — el resultado devuelve el plan de limpieza por columna y el `contract`/`diffPreview` esperados. El resultado también lleva un resumen de `contract` previo a la entrega, hashes de origen/salida y un informe de perfil `clean-diff` antes/después persistido en el dominio de almacenamiento. La coerción booleana produce booleanos reales, y los conteos de filas afectadas por regla incluyen solo las celdas que realmente cambiaron.

#### `data_report({ key?, kind?, format?, workspace?, dataset?, since?, limit?, offset?, order?, includeReports?, outputPath? })`

Lee informes persistidos del dominio de almacenamiento. Pasa `key` (el `reportKey` exacto que devolvió una ejecución anterior) para obtener un informe, o `kind` (`profile`/`clean`/`clean-diff`/`verify`/`citations`) para listar informes; se requiere exactamente uno de `key`/`kind`. Los listados aceptan un filtro de workspace/dataset, un `since` ISO, `order` (`asc`/`desc`) y `limit`/`offset`; las claves/consultas malformadas fallan ruidosamente. `format: html` (con `key`) renderiza informes de profile, clean, verify o citations como documentos HTML offline autocontenidos — CSS/JS en línea, sin peticiones externas, scorecards, tablas de evidencia y comprobaciones de schema. Con `outputPath`, el HTML se escribe atómicamente en el workspace y se devuelve como `htmlPath`/`htmlBytes`; sin él, el documento se devuelve en línea. La comparación de schema y participación entre informes usa `ctx.dataQuality.compareReports` y `/data-quality diff`.

#### `data_verify({ path, rules?, expectations?, schema?, schemaPath?, sheet? })`

Evalúa reglas de verificación. Referencia de reglas:

| Regla | Campos extra | Semántica |
|---|---|---|
| `not-null` | `column` | Fallan las celdas faltantes (null/vacío/solo espacios). |
| `unique` | `columns` | Falla cada fila cuya combinación clave se repite (los faltantes participan). |
| `range` | `column`, `min?`, `max?` | Fallan celdas faltantes/no parseables y valores fuera de los límites inclusivos (se requiere al menos un límite). |
| `regex` | `column`, `pattern`, `flags?` | Fallan celdas faltantes o que no coinciden (regex JS acotada; se rechazan los cuantificadores anidados inseguros). |
| `enum` | `column`, `values` | Fallan celdas cuyo texto recortado no está en la lista. |
| `cross-column` | `left`, `op`, `rightColumn?`, `value?` | Compara por fila: numérico si ambos lados parsean, fechas como épocas, cadenas solo para `==`/`!=` (exactamente uno de `rightColumn`/`value`). |
| `freshness` | `column`, `maxAgeDays`, `asOf?` | Fallan fechas más viejas que `maxAgeDays` antes de `asOf` (por defecto: ahora); no parseable/faltante falla. |

`expectations` reconcilia métricas deterministas con valores esperados: `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount` y `schemaConformance` (cada uno con `column` salvo cuando no tiene columna, más `expected` y `tolerance` opcional en [0, 1] o un comparador `<=`/`>=`/`<`/`>`). Cada expectativa produce `passed` más `actual`/`expected`/`tolerance`; una discrepancia es un veredicto normal `passed: false`, nunca un error de herramienta. `tolerance` aplica solo a la igualdad; métricas inválidas, columnas ausentes y tolerancias fuera de rango fallan ruidosamente. Un contrato `schema`/`schemaPath` se comprueba por fila y se informa con evidencia por comprobación; las reglas pueden omitirse cuando se proporciona un schema.

Una celda faltante hace fallar toda regla que la lee. La evidencia se limita a `evidenceRowLimit` filas fallidas por regla.

#### `ctx.dataQuality` (para otros plugins)

```ts
const result = await ctx.dataQuality.verifyCitations({
  dataset: 'holdings.csv',          // se resuelve contra workspaceRoot
  citations: [
    { id: 'c1', path: 'rows[3].nav', value: 1.234, tolerance: 0.01 },
    { id: 'c2', path: 'summary.annualReturn', value: '12.34%' },
  ],
})
// result.results[i] = { id, status: 'verified' | 'mismatch' | 'not-found' | 'unverifiable', actual?, note? }
```

Los localizadores recorren el documento del dataset: CSV/TSV cargan como `{ columns, rows }` (así `rows[3].nav` resuelve), JSON es el valor parseado, JSONL el array de líneas parseadas. Los números comparan con tolerancia relativa (`|a-b| <= tolerance * max(|a|, |b|)`); una celda de texto CSV que parsea numéricamente compara como número; las cadenas comparan exactas; los pares de tipos incomparables son `unverifiable`. `verifyCitationsIn(workspace, request, { sheet? })` resuelve contra un workspace explícito en lugar de la raíz `workspaceRoot` del servicio. El servicio también expone las operaciones profile/clean/verify (las mismas implementaciones que llaman las herramientas), `listReports`/`getReport`, `renderReportHtml`/`exportReportHtml` y `compareReports`.

### Ejemplos

![dsh-data-quality: mockup ilustrativo (salida real renderizada) de terminal](https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-demo.gif)

*Mockup ilustrativo: fotogramas animados renderizados a partir de la salida real del comando en este repositorio (no es una captura de pantalla).*

Estos son los puntos de entrada reales del plugin; instálalo una vez y llama a uno.

**Ejemplo detallado** — comando `data_profile`, entrada:

```sh
data_profile({ path: "dirty-fund-holdings.csv" })
```

Salida:

```text
Profile of dirty-fund-holdings.csv: 10 rows x 6 columns
Duplicate rows: 1 (10.0%); sample row indexes: 8
- nav: mixed; missing 1 (10.0%); unique 7; note: mixed types among 9 present values: 8 numeric, 1 string
Scorecard (overall 93.2%, weighted 93.2%):
```

*Observado en `README.md:147-149; test/profile.spec.ts:130-132; test/loader.spec.ts:98-99; src/profile.ts:311-315`*

**Rama de fallo** — entrada:

```text
{"path":"dirty-fund-holdings.csv","rules":[{"rule":"dedupe","columns":["nope"]}]}
```

Salida:

```text
isError=true; error.message=rule 0: unknown column "nope" (columns: fund_code, fund_name, nav, nav_date, holding_value, currency)
```

*Observado en `plugins/dsh-data-quality/src/clean.ts:66-68; plugins/dsh-data-quality/fixtures/dirty-fund-holdings.csv; exercised through plugins/dsh-data-quality/test/harness.ts`*

**Ejemplos breves**: `data_clean` · `data_verify`

## Datos medidos

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-dark.webp">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-light.webp" width="100%" alt="Scorecard DAMA de seis dimensiones de dsh-data-quality: completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%; accuracy sin determinar">
</picture>

Medido sobre el fixture propio del repo, `fixtures/dirty-fund-holdings.csv` (10 filas x 6 columnas): completeness 96.7% · uniqueness 90.0% · validity 91.4% · consistency 87.9% · timeliness 100.0%, total ponderado 93.2%; la sexta dimensión, accuracy, se informa como undetermined sin un schema declarado (se vuelve determinable con un `industryPreset` o un schema de tabla en línea/en archivo). No es un benchmark de exactitud: es una lectura determinista y recalculable sobre los mismos datos sucios. Los datos provienen de la ejecución medida registrada en `docs/assets/dsh-data-quality-evidence.png` (el motor propio del repo sobre su propio fixture, generatedAt 2026-10-09 UTC) y se reproducen con `node scripts/loader-runner.mjs` (sin clave de API).

## Configuración

Todas las claves son opcionales (se muestran los valores por defecto); los valores inválidos fallan ruidosamente al cargar. Cada clave se puede cambiar desde `cordis.yml` (el bundle incluye `cordis.patch.yml` con los mismos valores). Una sobrescritura dirigida por id reemplaza la fila entera: repite todas las claves que necesites.

Claves más usadas:

| Clave | Por defecto | Descripción |
|---|---|---|
| `enabled` | `true` | Interruptor maestro; `false` no monta nada. |
| `maxRows` | `200000` | Tope duro de filas por carga; entradas mayores se rechazan ruidosamente (usa el parámetro `sample` de la herramienta). |
| `maxFileSizeMB` | `64` | Tope duro de tamaño de archivo en MiB por carga. |
| `evidenceRowLimit` | `20` | Tope de filas de evidencia (verify) y de vista previa (clean) en un resultado. |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | Extensiones aceptadas como datasets; `.gz` se descomprime y los formatos de Office requieren el puente opcional `officeKit`. |
| `workspaceRoot` | `""` | Raíz absoluta para llamadas a nivel de SERVICIO (p. ej. `verifyCitations`) sin workspace de sesión; vacío = directorio de arranque del proceso del harness. Las herramientas siempre usan el cwd del workspace de la sesión. |
| `storeReports` | `true` | Persistir los informes en el dominio de almacenamiento `data_quality` y devolver `reportKey`. |

<details>
<summary>Tabla de configuración completa (11 claves)</summary>

| Clave | Por defecto | Descripción |
|---|---|---|
| `enabled` | `true` | Interruptor maestro; `false` no monta nada. |
| `maxRows` | `200000` | Tope duro de filas por carga; entradas mayores se rechazan ruidosamente (usa el parámetro `sample` de la herramienta). |
| `maxFileSizeMB` | `64` | Tope duro de tamaño de archivo en MiB por carga. |
| `defaultTolerance` | `1e-9` | Tolerancia relativa por defecto para la comparación numérica de citas cuando la cita omite `tolerance`. |
| `evidenceRowLimit` | `20` | Tope de filas de evidencia (verify) y de vista previa (clean) en un resultado. |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | Extensiones aceptadas como datasets; `.gz` se descomprime y los formatos de Office requieren el puente opcional `officeKit`. |
| `workspaceRoot` | `""` | Raíz absoluta para llamadas a nivel de SERVICIO (p. ej. `verifyCitations`) sin workspace de sesión; vacío = directorio de arranque del proceso del harness. Las herramientas siempre usan el cwd del workspace de la sesión. |
| `storeReports` | `true` | Persistir los informes en el dominio de almacenamiento `data_quality` y devolver `reportKey`. |
| `scorecardWeights` | todo 1 (igual) | Ponderaciones por dimensión (completeness/uniqueness/validity/consistency/timeliness/accuracy) para el total ponderado del scorecard; cada peso debe ser un número no negativo. |
| `maxReportsPerKind` | `0` | Conserva como máximo esta cantidad de informes persistidos por tipo (se eliminan primero los más antiguos); `0` desactiva la retención. |
| `timelinessMaxAgeDays` | `0` | Las celdas de fecha con antigüedad mayor que este número de días se consideran no oportunas en el scorecard; `0` solo marca las celdas con fecha futura. |

</details>

Ejemplo de sobrescritura en el patch del perfil:

```yaml
- insert:
    - id: dsh-data-quality
      name: dsh-data-quality
      config:
        maxRows: 50000
        evidenceRowLimit: 10
        scorecardWeights:
          completeness: 2
          uniqueness: 1
```

## FAQ

<details>
<summary>¿Dónde viven los datos? ¿Pueden salir de la máquina?</summary>

Lee archivos de dataset del workspace (solo extensiones permitidas) y escribe: el archivo de salida de `data_clean` y el HTML de informe opcional cuando se indican rutas de salida explícitas (confinados al workspace; el archivo de entrada nunca se sobrescribe), y los informes del dominio de almacenamiento `data_quality` en el directorio de datos del harness. **Sin red y sin credenciales**; todo el parseo y la estadística son TypeScript en proceso. Los libros de Office los convierte la integración OfficeKit opcional del host cuando está montada, así que su motor de conversión forma parte de ese servicio del host. Los informes pueden contener valores de celda de muestra de tus datasets (acotados por `evidenceRowLimit` y el truncado de presentación); el registro de sesión registra argumentos y resultados de herramientas como siempre. Las tarjetas opcionales del cliente Web solo leen `tool/result.meta` y no realizan I/O en el host.

</details>

<details>
<summary>¿Qué pasa en un perfil desnudo o en un host sin eventos de sesión?</summary>

El plugin inyecta de forma dura `tools` y `storageDomain`: los perfiles oficiales (web/headless/sdk/acp) componen el stack de almacenamiento (`dsh-storage` + `dsh-storage-json` + `dsh-storage-domain`) mediante `dsh-base`, así que un perfil desnudo debe componerlo por su cuenta o el plugin no se monta. Los eventos de sesión son adaptativos: cuando el host no conoce el vocabulario `data-quality/*` y `Session.append` no puede estampar `ignorable`, el append se omite (nunca corrompe el registro de sesión) y el informe del dominio `data_quality` sigue siendo la copia duradera.

</details>

<details>
<summary>¿Compite con otros plugins por claves de servicio, nombres de herramienta o slots?</summary>

No. No registra ningún listener waterfall, publica una única clave de servicio con espacio de nombres (`dataQuality`), nombra las cuatro herramientas con el prefijo `data_`, no registra ningún prefijo `webServer` ni global; el patch del bundle solo hace `insert` de su propia fila. El cliente Web opcional añade cuatro entradas `tool.call.toolview` indexadas por sus propios nombres de herramienta y un espacio de nombres de locale `data-quality`; los perfiles solo-host simplemente no lo cargan. La argumentación punto por punto está en «Interoperabilidad con otros plugins DSH».

</details>

<details>
<summary>¿Cuánto cuesta en rendimiento? ¿Y con archivos grandes?</summary>

El parseo y la estadística son TypeScript en proceso sin dependencias: sin inferencia, sin red, sin llamadas al modelo, así que un CSV típico cuesta una lectura de archivo más un escaneo lineal. Las protecciones son duras: `maxRows` (200000 por defecto) y `maxFileSizeMB` (64 por defecto) rechazan entradas sobredimensionadas ruidosamente, el parámetro `sample` de `data_profile` ofrece muestreo sistemático determinista, y las señales de aborto cancelan cargas largas a mitad de camino.

</details>

<details>
<summary>¿Puede el modelo equivocarse en las cuentas?</summary>

No: el modelo no hace aritmética aquí. Conteos de filas, tasas de faltantes, cuantiles, atípicos IQR, tasas de duplicados, el scorecard y los veredictos de verificación los producen funciones deterministas; misma entrada, misma salida, y el único reloj es el inyectado para los valores por defecto de `freshness` y las marcas de tiempo de informes. El modelo elige la herramienta y las reglas, y narra el resultado.

</details>

## Límites de seguridad

- **Confinamiento de rutas** — las rutas de dataset, schema y salida deben resolverse dentro del workspace de sesión (`verifyCitations` usa `workspaceRoot`, `verifyCitationsIn` un workspace explícito); se rechazan escapes `..` y rutas absolutas fuera de la raíz, ambos lados se normalizan antes de comparar (seguro con barras de Windows) y la raíz y el destino se re-verifican con `realpath`, de modo que un enlace simbólico plantado no puede leer ni escribir fuera del workspace.
- **Neutralización de fórmulas** — al escribir CSV/TSV, `data_clean` antepone `'` a las celdas de texto (incluidas las cabeceras) que empiezan por `=`, `+`, `-`, `@`, tabulador, CR o LF para que Excel/WPS no las evalúe (CWE-1236); los números, los booleanos y el texto numérico plano como `-1.5` no cambian.
- **Trabajo acotado** — las guardas `maxRows` / `maxFileSizeMB` rechazan entradas sobredimensionadas ruidosamente; las señales de aborto cancelan cargas largas a mitad de camino.
- **Sin sobrescritura de la entrada / salida atómica** — `data_clean` rechaza un `outputPath` igual a la ruta de entrada. Otros archivos de salida existentes se reemplazan atómicamente por defecto solo cuando el llamador pasa una ruta de salida explícita; `ifExists: "fail"` los rechaza en su lugar. Las escrituras pasan por el proveedor opcional `ctx.fs` con la política de sandbox resuelta de la sesión (las sesiones de solo lectura se rechazan), despachan el gate `fs/write-intent` del host antes de escribir, emiten `fs/observed` tras el éxito o usan un respaldo local de archivo temporal + renombrado; quedan confinadas al workspace.
- **Regex acotada** — los patrones de reglas/schema proporcionados por el usuario tienen longitud limitada y los cuantificadores anidados como `(a+)+$` se rechazan antes de evaluarse.
- **Cálculo determinista** — misma entrada, misma salida; el único reloj es el inyectado para los valores por defecto de `freshness` y las marcas de tiempo de informes.
- **Registrar es un effect** — el registro de herramientas y el cierre del dominio de almacenamiento son effects de Cordis, y se retiran al parar o recargar en caliente.

## Permisos y datos

- **Lee** archivos de dataset del workspace (solo extensiones permitidas), además de los destinos de schema/exportación HTML nombrados explícitamente en el workspace.
- **Escribe** solo: el archivo de salida de `data_clean` y el archivo HTML opcional de `data_report` (`outputPath` explícito, confinado al workspace, nunca la entrada), además de los informes del dominio de almacenamiento `data_quality` en el directorio de datos del harness.
- **Sin red, sin credenciales** — todo el parseo y la estadística son TypeScript en proceso. La conversión de Office se delega al `officeKit` opcional del host; sin él se rechazan las extensiones de Office.
- Los informes pueden contener valores de celda de muestra de tus datasets (acotados por `evidenceRowLimit` y el truncado de presentación); el registro de sesión registra argumentos y resultados de herramientas como siempre.

## Limitaciones conocidas

- **Los eventos de sesión son adaptativos.** En la línea publicada `0.3.0-rc.3`, un plugin externo todavía no puede registrar un vocabulario nuevo de eventos de sesión ni estampar la marca `ignorable` en eventos desconocidos, así que añadir `data-quality/*` podría dejar el registro ilegible al restaurarlo. Por eso el plugin solo añade cuando el host conoce el vocabulario o soporta el flag `ignorable` seguro; en la línea actual el informe del dominio de almacenamiento es el registro duradero.
- **Solo ejecución local.** Las cuatro herramientas leen/escriben el workspace y el sistema de archivos del host; una sesión configurada para un host de ejecución no local no está soportada en esta pasada.
- **Las integraciones opcionales degradan de forma clara.** Sin `ctx.officeKit`, las entradas de Office fallan con `OFFICE_UNAVAILABLE`; sin `ctx.workingDirectory`, `ctx.fs`, `ctx.sandboxPolicy`, `ctx.commands` o `ctx.skills`, la función correspondiente se omite, se usa el cwd inmutable de la sesión o se usa el escritor local de respaldo. Las tarjetas Web son una proyección resumida; la evidencia completa permanece en el texto de la herramienta y en el HTML offline.
- **La fidelidad de Office** sigue la conversión instalada de OfficeKit/LibreOffice (semántica de fórmulas/sistema de fechas/hojas ocultas). El plugin valida y perfila el CSV que devuelve el puente.
- **Dialecto CSV** — coma/tab con comillas RFC-4180, fila de cabecera obligatoria, líneas en blanco omitidas; sin autodetección de delimitador ni líneas de comentario; una comilla sin cerrar al final del archivo falla ruidosamente; la escritura aplica la neutralización de fórmulas anterior.
- **Codificación** — solo se aceptan UTF-8 (BOM opcional) y GBK/GB18030; GBK se transcodifica a UTF-8 y se informa como `encoding.sourceEncoding: "gbk"`; UTF-16, Big5 y otras codificaciones fallan ruidosamente en vez de escribir caracteres de reemplazo U+FFFD en la salida.
- **El parseo de tipos es estricto** — los números no llevan separadores de miles; las fechas son `YYYY-MM-DD` / `YYYY/MM/DD` / datetimes estilo ISO (UTC); los booleanos son `true/false/yes/no/1/0`. Todo lo demás se perfila como `string`/`mixed` — límpialo con `coerce-type` si es intencionado.
- **JSON debe ser tabular para las herramientas** (array de objetos planos); `verifyCitations` recorre documentos JSON arbitrarios.
- **Sin detección de anomalías por ML, sin enmascarado de PII, sin bases de datos, sin SQL** — solo notas de sospecha basadas en reglas.

## Interoperabilidad con otros plugins DSH

Verificado contra el corredor de host que este repositorio declara (`>=0.2.2-0 <0.4.0-0`) y el contrato de plugins de `dsh-plugin-guide`.

Este plugin **no interfiere** con otros plugins:

- **Sin contención de listeners.** No registra ningún listener waterfall (ni `agent/pre-step` ni `tools/post-execute`), así que no puede ni matar de hambre ni cortocircuitar la cadena de otro plugin.
- **Clave de servicio con espacio de nombres.** Publica exactamente una clave de servicio, `dataQuality`, y no ocupa ninguna clave integrada ni de terceros; los consumidores declaran la dependencia con `inject = ['dataQuality']`.
- **Sin colisión de nombres de herramienta.** Los cuatro nombres `data_profile` / `data_clean` / `data_verify` / `data_report` llevan el prefijo `data_` y no toman ningún nombre desnudo de una herramienta incluida ni de otro plugin.
- **Sin colisión de rutas HTTP; las claves UI opcionales tienen espacio de nombres.** El cliente Web opcional registra cuatro claves `tool.call.toolview` (`data_profile`/`data_clean`/`data_verify`/`data_report`) y ningún prefijo `webServer`; las composiciones solo-host no cargan mitad de cliente.
- **Sin colisión de capa de patch.** El patch del bundle solo hace `insert` de su propia fila; nunca sobrescribe el `config` de una fila integrada.
- **Aislamiento del dominio de almacenamiento.** Escribe solo su propio dominio `data_quality` (backend JSON) y no toca el de otros plugins.
- **Sin mutación global.** No parchea prototipos, no reescribe `process.env`, no reemplaza el dispatcher global de fetch; sin peticiones de red ni subprocesos propios del plugin (la conversión opcional de Office se ejecuta a través del servicio OfficeKit del host).

Evidencia estática: la insignia histórica de verificación de `dsh-plugin-doctor` en este repositorio ([informe](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章)).

## Compatibilidad

| Superficie | Estado |
|---|---|
| Harness | Actual `engines.dsh >=0.2.2-0 <0.4.0-0`; los rangos peer de DSH cubren `0.1.x`, `0.2.x` y `0.3.x` (`0.4` queda rechazado por el límite superior; rangos exactos en `docs/compatibility.md`); verificado en DeepSeek Harness `dsh-v0.3.0-rc.3` (2026-12-16): tres reglas de typecheck, suite completa de pruebas, build y verificación de artefactos en verde. En esta línea un plugin externo todavía no puede estampar de forma segura eventos de sesión desconocidos como ignorables, así que la puerta adaptativa de append sigue omitiendo y el informe del dominio de almacenamiento sigue siendo la copia duradera. |
| Node | `^24.22.3 \|\| >=26.13.1` |
| Gestor de paquetes | `pnpm@11.7.0` |
| Plataforma | Windows / macOS / Linux (plugin de host; tarjetas Web opcionales en perfiles Web) |
| Modelo | Modelos de texto totalmente soportados; sin capacidad de modelo adicional |

## Ecosistema y calidad

- [Espejo en Gitee](https://gitee.com/perrylink/dsh-data-quality) (espejo sincronizado; GitHub es canónico)
- [Página de dshfind](https://dshfind.com/plugins/PerryLink/dsh-data-quality) (instalaciones y ranking)
- [Informe OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-data-quality) (impulsado por [.github/workflows/scorecard.yml](.github/workflows/scorecard.yml))
- [Insignia de verificación de dsh-plugin-doctor](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章) (histórica)
- [DSH Market](https://dsh.market/) (listado)
- **Canal de la tienda 1024**: `npm i -g dsh1024` una vez y luego `dsh1024 plugin --profile web add dsh-data-quality` (cuenta para el ranking de instalaciones de [deepseek1024.com](https://deepseek1024.com))
- [Base de conocimiento del ecosistema](https://perrylink.github.io/dsh-plugin-guide/): datos medidos, no marketing — guía de desarrollo · datos de selección · criterios de mantenimiento

## Desarrollo

```sh
pnpm install                                                     # node ^24.22.3 || >=26.13.1
pnpm run typecheck && pnpm run typecheck:ci && pnpm run typecheck:checkout
pnpm test                                                        # vitest
pnpm run build                                                   # salida de tsdown + ajustes de d.ts
pnpm run verify:self-contained && pnpm run verify:artifacts     # specs de dependencias + archivos publicados
node scripts/check-readme-sync.mjs                               # consistencia de los README en cinco idiomas
pnpm pack
```

- Las pruebas usan vitest: los flujos de integración se ejecutan contra los servicios reales `Context`/`Session`/`ToolRuntime`/dominio de almacenamiento, con specs de motor puros y pequeños sustitutos para el puente opcional OfficeKit y el escritor de respaldo local; cada regla de limpieza/verificación tiene casos positivos y negativos y `verifyCitations` cubre los cuatro estados.
- `scripts/loader-runner.mjs` arranca la composición real del Loader y ejecuta la cadena perfilar → limpiar → verificar contra `fixtures/` sin clave de API.
- Release: `node scripts/release.mjs <x.y.z>` (nunca hace push; el tag dispara `release.yml`).
- Las imágenes del README se generan programáticamente con [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python + Pillow): heroes webp claro/oscuro (el radar DAMA de seis ejes), un SVG de estructura escrito a mano en dos pieles y webp claro/oscuro para el gráfico medido; se puede volver a ejecutar.

El hero del README es una **captura real histórica de la tarjeta de resultado de la herramienta**, <code>docs/assets/dsh-data-quality-tool-card-2026-12-13.png</code>: la sesión fixture se construye a partir de la salida real de la herramienta con <code>make-session.mjs</code>, se valida con el lector v4 del host, la renderiza la interfaz web de DSH <code>dsh-v0.3.0-rc.1</code> en un <code>DSH_HOME</code> aislado y se captura con Playwright a 1440×900 (2026-12-13; tubería de captura: <a href="https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md"><code>00-live/fleet-2026-12-13/assets/toolview-capture/README.md</code></a>). La base de la entrada construida queda registrada en <code>capture.json</code> en <code>input_constructed</code>/<code>input_construction</code>; los banners hero antiguos generados, el diagrama de flujo y las imágenes de demostración permanecen en <code>docs/assets/</code> para enlaces externos. Esta captura es anterior a las tarjetas Web personalizadas opcionales; el registro del cliente y los metadatos de las tarjetas están cubiertos por la suite de pruebas y por la comprobación del artefacto de compilación.


Topics: `dsh`, `dsh-plugin`, `deepseek-harness`, `cordis`, `data-quality`, `data-cleaning`, `data-profiling`, `data-verification`

## Familia y agradecimientos

Este proyecto forma parte de la familia de plugins de DeepSeek Harness de [PerryLink](https://github.com/PerryLink) (todos Apache-2.0). Si te resulta útil, **una estrella ayuda a que la siguiente persona lo encuentre** — no desbloquea nada.

- [@PerryLink](https://github.com/PerryLink) — mantenimiento y releases (`0.1.2`/`0.1.3`), mejoras de peer-dependencies, las insignias de npm version/downloads/CI, y correcciones recientes.
- **dsh-data-quality contributors** — el scaffold inicial, el seam `ctx.dataQuality` y el contrato congelado `verifyCitations`, la capa de datasets determinista y los motores puros, los informes del dominio `data_quality`, la suite vitest con servicios reales, los flujos CI/compat/release, y los README en cinco idiomas.

<details>
<summary>Expandir todos los plugins</summary>

| Plugin | Estado |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** |  |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## Licencia

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-data-quality contributors

<p align="center"><sub>Apache-2.0 · Plugin comunitario, no afiliado a DeepSeek.</sub></p>
