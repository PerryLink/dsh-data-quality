<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-tool-card-2026-12-13.png" width="100%" alt="Cartão real do resultado de dsh-data-quality: a chamada data_profile expandida na interface web do DeepSeek Harness, com os argumentos de entrada e a saída real">

<sub>Captura real histórica (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>, capturada antes dos cartões Web integrados): a interface web renderiza o resultado de <code>data_profile</code> sobre o fixture incluído <code>fixtures/dirty-fund-holdings.csv</code> — 10 linhas x 6 colunas, 1 linha duplicada (10,0%), notas de tipos mistos em nav/nav_date/holding_value e o scorecard DAMA de seis dimensões (completeness 96,7%, uniqueness 90,0%, validity 91,4%, consistency 87,9%, timeliness 100,0%, accuracy indeterminado). A sessão é um fixture v4 validado pelo host e construído com a saída real da ferramenta, não um mockup.</sub>

# dsh-data-quality

Versão atual `0.3.38`.

**Pare de fazer o modelo calcular: entregue um CSV e receba um perfil, um dataset limpo e um relatório que você pode reabrir.**

Um plugin determinista de qualidade de dados para o DeepSeek Harness: quatro ferramentas, contratos de tabela personalizados e quality gates, perfilagem/limpeza/verificação deterministas, um scorecard DAMA de seis dimensões, relatórios rastreáveis identificados por workspace, comando/skill/cartões Web opcionais e entradas gzip/Office — tudo calculado em TypeScript puro dentro do processo do harness.

Última verificação: DeepSeek Harness `dsh-v0.3.0-rc.3` (2026-12-16).

[Instalar](#instalação-em-três-passos) · [Configuração](#configuração) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.2--0%20%3C0.4.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibilidade)
[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=flat-square&labelColor=2B3245)](#compatibilidade)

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

<sub>Plugin comunitário, sem vínculo com a DeepSeek. Repositório canônico: <https://github.com/PerryLink/dsh-data-quality> (o Gitee é um espelho).</sub>

## O que é

Entregue ao modelo um dataset do workspace (CSV/TSV/JSON/JSONL, suas variantes `.gz`, ou workbooks do Office pela OfficeKit opcional) e o `dsh-data-quality` o lê como um dataset estruturado e calcula com funções puras tudo o que você deveria saber: linhas e colunas, quais colunas são de tipo misto, quanto falta, quanto está duplicado, como são as distribuições numéricas, de datas e de texto — e no fim um scorecard DAMA de seis dimensões. Limpeza, verificação e contratos de schema são expressos declarativamente; cada execução persiste um relatório rastreável no domínio de armazenamento `data_quality` e devolve um `reportKey`, então cada número que o modelo mostra pode ser reaberto em vez de "sentido". Todo o cálculo é TypeScript dentro do processo do harness: sem rede, sem credenciais, sem chamadas ao modelo; a conversão Office, quando habilitada, é delegada ao serviço OfficeKit do host.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-light.svg" width="100%" alt="Estrutura do dsh-data-quality: um dataset somente leitura (.csv/.tsv/.json/.jsonl com maxRows 200000 e maxFileSizeMB 64) se abre em leque para os instrumentos determinísticos profile, clean e verify; clean também grava o perfil clean-diff antes/depois e entrega sua tabela de saída ao verify; todas as execuções convergem no livro de relatórios do domínio data_quality com o reportKey determinístico, o data_report reabre ou exporta relatórios, e o fio de releitura confronta as citações com o snapshot: verified / mismatch / not-found / unverifiable">
</picture>

## Instalação em três passos

1. **Instalar** (escolha um canal):

   ```sh
   # canal git (main mais recente; equivale a git+https://github.com/PerryLink/dsh-data-quality.git)
   dsh plugin --profile web add github:PerryLink/dsh-data-quality
   # canal npm (versões publicadas)
   dsh plugin --profile web add dsh-data-quality
   # canal tarball: pnpm pack neste repo e depois
   dsh plugin --profile web add ./dsh-data-quality-<version>.tgz
   ```

   O primeiro `add` pelo canal git falha porque o pnpm bloqueia o build `prepare` do pacote. Copie a chave exata que o pnpm imprime para o `pnpm-workspace.yaml` do perfil e execute de novo:

   ```yaml
   allowBuilds:
     'dsh-data-quality': true
   ```

   Reinicie o perfil após instalar (os bundles ativam no reinício).

2. **Configuração mínima** (os padrões já funcionam; suba as proteções se precisar):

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

   Depois, num workspace com um CSV, peça ao agente:

   > Faça o perfil de `holdings.csv`, limpe aparando espaços, deduplicando por `fund_code` e normalizando as unidades 万/亿 da coluna `holding_value`; por fim verifique que `fund_code` é único e não nulo.

**Desinstalar**: `dsh plugin --profile web remove dsh-data-quality` (ou remova a linha do patch do perfil).

## Capacidades principais

- **Serviço `ctx.dataQuality`** — um serviço Cordis que outros plugins podem consumir opcionalmente (`inject = ['dataQuality']`). Implementa o contrato congelado `verifyCitations(request)` e o companheiro `verifyCitationsIn(workspace, request, options?)`, que resolve pelo workspace (números/strings citados num documento são comparados com um snapshot do dataset, com comparação numérica por tolerância relativa e estados `verified` / `mismatch` / `not-found` / `unverifiable`). Também expõe as operações de profile/clean/verify por trás das ferramentas, `getReport` / `listReports` (filtrar/ordenar/paginar), `renderReportHtml` / `exportReportHtml` e `compareReports`.
- **Ferramenta `data_profile`** — contagens de linhas/colunas, tipos de coluna inferidos, taxas de ausentes, contagens de únicos, distribuições numéricas (incluindo `sum` e o `stddev` populacional), outliers IQR, resumos de intervalo/formato de datas, resumos de comprimento/espaços em branco de strings, suspeitas de sentinelas de valores ausentes, identidade da origem codificada em hex e deteção de linhas duplicadas por hash sha256 do conteúdo de toda a tabela. Inclui um scorecard DAMA determinista de seis dimensões (completeness, uniqueness, validity, consistency, timeliness, accuracy); accuracy fica undetermined sem schema declarado e nunca é inventada. Passe `industryPreset`, um `schema` inline ou um contrato de tabela `schemaPath` para tornar a accuracy determinável; a accuracy passa então a pontuar as verificações do schema (presença, tipo, nullable, único, intervalo, padrão, enum) em vez de só a concordância de tipos de coluna. Amostragem sistemática determinista opcional.
- **Ferramenta `data_clean`** — regras declarativas de limpeza em ordem: `dedupe`, `fill-missing`, `coerce-type`, `normalize-unit`, `trim`, `map-values` (booleanos são convertidos em booleanos reais e os logs contam apenas células que realmente mudam). Devolve um log de auditoria por regra, um resumo de contrato antes da entrega e uma prévia limitada; só grava quando `outputPath` é dado, nunca sobrescreve a origem, suporta `ifExists: "fail"|"overwrite"` e relata `replaced`. A saída limpa pode ser `.csv`/`.tsv`/`.json`/`.jsonl`, opcionalmente `.gz`; saída Office é rejeitada.
- **Ferramenta `data_verify`** — regras declarativas de linha (`not-null`, `unique`, `range`, `regex`, `enum`, `cross-column`, `freshness`), verificações opcionais de schema de tabela (`schema` ou `schemaPath`; as regras podem ser omitidas para um gate só de schema) e expectativas de métricas sobre `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount` e `schemaConformance`. As expectativas aceitam igualdade com tolerância relativa ou limiares `<=`/`>=`/`<`/`>`; uma regra/gate que falha é um resultado normal `passed: false`, nunca um erro de ferramenta.
- **Ferramenta `data_report`** — lê relatórios persistidos de volta: pela `reportKey` exata, ou por `kind` com filtros `workspace`/`dataset`/`since`, ordenação e paginação `limit`/`offset`. A renderização HTML offline cobre relatórios profile, clean, verify e citations; dê `outputPath` para gravar um arquivo atômico no workspace e devolver `htmlPath`/`htmlBytes` em vez de colocar o documento no contexto do modelo.
- **Relatórios duráveis e rastreáveis** — cada execução de profile/clean/verify/citation persiste no domínio de armazenamento `data_quality` com `workspace`, `sourceSha256`/`sourceBytes`, `schemaVersion` (todos os tipos de relatório), `schemaSha256` quando relevante e um `sequence` por provider; a chave do relatório incorpora a identidade de workspace/origem/sequência, então colisões no mesmo milissegundo e entre múltiplos workspaces deixam de sobrescrever relatórios. Relatórios de limpeza também persistem a prévia limitada e o resumo de contrato; cada limpeza persiste adicionalmente um relatório `clean-diff` de perfil antes/depois. A retenção opcional `maxReportsPerKind` mantém os N mais recentes por tipo.
- **Amplitude de entrada e integração opcional com o host** — datasets de texto gzip e saída; workbooks do Office (`.xls`/`.xlsx`/`.ods`) pela ponte opcional `ctx.officeKit` (xlsx→csv, `sheet` opcional). Os caminhos do workspace seguem `ctx.workingDirectory`; as gravações passam pelo provider opcional `ctx.fs` com a sandbox policy da sessão e um fallback atômico. Um comando `/data-quality` (list/latest/show/html/diff) e o skill `data-quality-workflow` montam apenas quando `ctx.commands` / `ctx.skills` existem. O bundle opcional de Web client registra quatro cartões `tool.call.toolview` indexados pelo nome da ferramenta, usando `presentationMeta` durável.
- **Eventos de sessão** — em hosts que os suportam com segurança, as execuções acrescentam eventos `data-quality/profile` / `data-quality/clean` / `data-quality/verify` (com a marca `ignorable` onde é admitida). Na linha publicada `0.3.0-rc.3`, um plugin externo ainda não consegue marcar com segurança eventos de sessão desconhecidos como ignoráveis, por isso o append é omitido por design — o relatório do domínio de armazenamento é sempre a cópia durável (ver «Limitações conhecidas»).

```text
holdings.csv ──data_profile──▶ relatório ──data_clean──▶ outputPath
                   │                                       │
                   └──── domínio data_quality · reportKey ──┴──data_verify──▶ passed / linhas de evidência
```

### Ferramentas e superfícies

#### `data_profile({ path, sample?, industryPreset?, schema?, schemaPath?, sheet? })`

Faz o perfil de um dataset do workspace. `path` é relativo ao workspace (`.csv`/`.tsv`/`.json`/`.jsonl` e suas variantes `.gz`, além de `.xlsx`/`.xls`/`.ods` pela `officeKit` opcional; JSON deve ser um array de objetos planos; `sheet` seleciona uma planilha Office). `sample` toma cada `ceil(N/sample)`-ésima linha para os cartões de coluna (determinista; as contagens de linhas continuam exatas). `industryPreset` (`retail`/`saas`/`fund`/`real-estate`/`e-commerce`/`healthcare`/`logistics`/`manufacturing`/`energy`) injeta as colunas esperadas dessa indústria; um `schema` inline ou um contrato JSON `schemaPath` no workspace dá um contrato mais forte e explícito (são mutuamente exclusivos com `industryPreset` e entre si). Presets desconhecidos, schemas malformados e regex inseguras falham ruidosamente. Devolve o relatório estruturado — contagens de linhas/colunas, taxa de duplicados e índices limitados de linhas duplicadas, distribuições numéricas (agora incluindo `sum`/`stddev`), intervalos e contagens de formato de datas, comprimento/espaços em branco de strings, suspeitas de sentinelas de valores ausentes, `encoding` do arquivo, hash do workspace/origem, identidade do schema e o scorecard DAMA ponderado de seis dimensões — e renderiza um resumo legível por coluna mais o scorecard.

#### `data_clean({ path, rules, outputPath?, dryRun?, sheet?, ifExists? })`

Aplica `rules` na ordem do array; cada regra vê a saída da anterior. Referência de regras:

| Regra | Campos extra | Semântica |
|---|---|---|
| `dedupe` | `columns?` | Remove linhas cuja combinação de colunas-chave duplica uma linha anterior (a primeira é mantida; todas as colunas se omitido). |
| `fill-missing` | `column`, `strategy`, `value?` | Preenche ausentes: `constant` (exige `value`), `mean`/`median` (colunas numéricas), `forward` (valor anterior não ausente). |
| `coerce-type` | `column`, `to` | Converte para `number`/`date` (ISO)/`boolean`; falhas viram ausentes e são contadas no log. |
| `normalize-unit` | `column`, `factors` | Remove o sufixo de unidade e multiplica (`{"万": 10000, "亿": 100000000}`); numéricos simples também convertem. |
| `trim` | `columns?` | Apara espaços de células de texto (todas as colunas se omitido). |
| `map-values` | `column`, `map`, `else?` | Mapeamento por correspondência exata; valores não mapeados ficam (`keep`, padrão) ou viram `missing`. |

O mapa de unidades é um objeto simples de sufixo para multiplicador — o exemplo do fixture:

```json
{"万": 10000, "亿": 100000000}
```

O arquivo de origem **nunca** é sobrescrito. Com `outputPath` o dataset limpo é gravado ali (confinado ao workspace, formato pela extensão, opcionalmente `.gz`; saída Office é rejeitada); sem ele a execução é só prévia. Saídas existentes só falham com `ifExists: "fail"`; o padrão é uma sobrescrita atômica e o resultado relata `replaced`. Com `dryRun: true` nenhum arquivo é gravado e nada é persistido — o resultado devolve o plano de limpeza por coluna e o `contract`/`diffPreview` esperados. O resultado também carrega um resumo de `contract` antes da entrega, hashes de origem/saída, e um relatório de perfil `clean-diff` antes/depois persistido no domínio de armazenamento. A conversão de booleano produz booleanos reais, e contagens por regra incluem apenas células que realmente mudaram.

#### `data_report({ key?, kind?, format?, workspace?, dataset?, since?, limit?, offset?, order?, includeReports?, outputPath? })`

Lê relatórios persistidos do domínio de armazenamento. Passe `key` (a `reportKey` exata devolvida por uma execução anterior) para obter um relatório, ou `kind` (`profile`/`clean`/`clean-diff`/`verify`/`citations`) para listar relatórios; exige-se exatamente um de `key`/`kind`. As listagens aceitam filtros de workspace/dataset, um `since` ISO, `order` (`asc`/`desc`) e `limit`/`offset`; chaves/consultas malformadas falham ruidosamente. `format: html` (com `key`) renderiza relatórios profile, clean, verify ou citations como documentos HTML offline autocontidos — CSS/JS inline, sem pedidos externos, scorecards, tabelas de evidência e verificações de schema. Com `outputPath`, o HTML é gravado atomicamente no workspace e devolvido como `htmlPath`/`htmlBytes`; sem ele, o documento é devolvido inline. A comparação de schema/share entre relatórios usa `ctx.dataQuality.compareReports` e `/data-quality diff`.

#### `data_verify({ path, rules?, expectations?, schema?, schemaPath?, sheet? })`

Avalia regras de verificação. Referência de regras:

| Regra | Campos extra | Semântica |
|---|---|---|
| `not-null` | `column` | Falham células ausentes (null/vazio/só espaços). |
| `unique` | `columns` | Falha cada linha cuja combinação-chave se repete (ausentes participam). |
| `range` | `column`, `min?`, `max?` | Falham células ausentes/não parseáveis e valores fora dos limites inclusivos (pelo menos um limite é obrigatório). |
| `regex` | `column`, `pattern`, `flags?` | Falham células ausentes ou que não correspondem (regex JS limitada; quantificadores aninhados inseguros são rejeitados). |
| `enum` | `column`, `values` | Falham células cujo texto aparado não está na lista. |
| `cross-column` | `left`, `op`, `rightColumn?`, `value?` | Compara por linha: numérico se ambos os lados parseiam, datas como épocas, strings só para `==`/`!=` (exatamente um de `rightColumn`/`value`). |
| `freshness` | `column`, `maxAgeDays`, `asOf?` | Falham datas mais antigas que `maxAgeDays` antes de `asOf` (padrão: agora); não parseável/ausente falha. |

`expectations` reconcilia métricas deterministas com valores esperados: `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount` e `schemaConformance` (cada um com `column` exceto onde não há coluna, mais `expected` e `tolerance` relativa opcional em [0, 1] ou um comparador `<=`/`>=`/`<`/`>`). Cada expectativa produz `passed` mais `actual`/`expected`/`tolerance`; uma discrepância é um veredicto normal `passed: false`, nunca um erro de ferramenta. `tolerance` aplica-se apenas à igualdade; métricas inválidas, colunas ausentes e tolerâncias fora de faixa falham ruidosamente. Um contrato `schema`/`schemaPath` é verificado por linha e reportado com evidência por verificação; as regras podem ser omitidas quando um schema é fornecido.

Uma célula ausente faz falhar toda regra que a lê. A evidência é limitada a `evidenceRowLimit` linhas falhas por regra.

#### `ctx.dataQuality` (para outros plugins)

```ts
const result = await ctx.dataQuality.verifyCitations({
  dataset: 'holdings.csv',          // resolvido contra workspaceRoot
  citations: [
    { id: 'c1', path: 'rows[3].nav', value: 1.234, tolerance: 0.01 },
    { id: 'c2', path: 'summary.annualReturn', value: '12.34%' },
  ],
})
// result.results[i] = { id, status: 'verified' | 'mismatch' | 'not-found' | 'unverifiable', actual?, note? }
```

Os localizadores percorrem o documento do dataset: CSV/TSV carregam como `{ columns, rows }` (por isso `rows[3].nav` resolve), JSON é o valor parseado, JSONL o array de linhas parseadas. Números comparam com tolerância relativa (`|a-b| <= tolerance * max(|a|, |b|)`); uma célula de texto CSV que parseia numericamente compara como número; strings comparam exatas; pares de tipos incomparáveis são `unverifiable`. `verifyCitationsIn(workspace, request, { sheet? })` resolve contra um workspace explícito em vez do `workspaceRoot` do serviço. O serviço também expõe as operações profile/clean/verify (as mesmas implementações que as ferramentas chamam), `listReports`/`getReport`, `renderReportHtml`/`exportReportHtml` e `compareReports`.

### Exemplos

![dsh-data-quality: mockup ilustrativo (saída real renderizada) de terminal](https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-demo.gif)

*Mockup ilustrativo: quadros animados renderizados a partir da saída real do comando neste repositório (não é uma captura de tela).*

São os pontos de entrada reais do plugin; instale uma vez e chame um deles.

**Exemplo detalhado** — comando `data_profile`, entrada:

```sh
data_profile({ path: "dirty-fund-holdings.csv" })
```

Saída:

```text
Profile of dirty-fund-holdings.csv: 10 rows x 6 columns
Duplicate rows: 1 (10.0%); sample row indexes: 8
- nav: mixed; missing 1 (10.0%); unique 7; note: mixed types among 9 present values: 8 numeric, 1 string
Scorecard (overall 93.2%, weighted 93.2%):
```

*Observado em `README.md:147-149; test/profile.spec.ts:130-132; test/loader.spec.ts:98-99; src/profile.ts:311-315`*

**Ramo de falha** — entrada:

```text
{"path":"dirty-fund-holdings.csv","rules":[{"rule":"dedupe","columns":["nope"]}]}
```

Saída:

```text
isError=true; error.message=rule 0: unknown column "nope" (columns: fund_code, fund_name, nav, nav_date, holding_value, currency)
```

*Observado em `plugins/dsh-data-quality/src/clean.ts:66-68; plugins/dsh-data-quality/fixtures/dirty-fund-holdings.csv; exercised through plugins/dsh-data-quality/test/harness.ts`*

**Exemplos breves**: `data_clean` · `data_verify`

## Dados medidos

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-dark.webp">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-light.webp" width="100%" alt="Scorecard DAMA de seis dimensões do dsh-data-quality: completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%; accuracy indeterminada">
</picture>

Medido sobre o fixture do próprio repo, `fixtures/dirty-fund-holdings.csv` (10 linhas x 6 colunas): completeness 96.7% · uniqueness 90.0% · validity 91.4% · consistency 87.9% · timeliness 100.0%, total ponderado 93.2%; a sexta dimensão, accuracy, é reportada como undetermined sem schema declarado (fica determinável com um `industryPreset` ou um schema de tabela inline/em arquivo). Não é um benchmark de exatidão: é uma leitura determinista e recalculável sobre os mesmos dados sujos. Os dados vêm da execução medida registrada em `docs/assets/dsh-data-quality-evidence.png` (o motor do próprio repo sobre o seu próprio fixture, generatedAt 2026-10-09 UTC) e podem ser reproduzidos com `node scripts/loader-runner.mjs` (sem chave de API).

## Configuração

Todas as chaves são opcionais (mostram-se os padrões); valores inválidos falham ruidosamente ao carregar. Cada chave pode ser alterada no `cordis.yml` (o bundle traz `cordis.patch.yml` com os mesmos padrões). Uma sobreposição por id substitui a linha inteira — repita todas as chaves de que precisa.

Chaves mais usadas:

| Chave | Padrão | Descrição |
|---|---|---|
| `enabled` | `true` | Interruptor mestre; `false` não monta nada. |
| `maxRows` | `200000` | Teto rígido de linhas por carga; entradas maiores são rejeitadas ruidosamente (use o parâmetro `sample` da ferramenta). |
| `maxFileSizeMB` | `64` | Teto rígido de tamanho de arquivo em MiB por carga. |
| `evidenceRowLimit` | `20` | Teto de linhas de evidência (verify) e de prévia (clean) num resultado. |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | Extensões aceitas como datasets; `.gz` é descomprimido e formatos Office exigem a ponte opcional `officeKit`. |
| `workspaceRoot` | `""` | Raiz absoluta para chamadas de nível de SERVIÇO (p. ex. `verifyCitations`) sem workspace de sessão; vazio = diretório de arranque do processo do harness. As ferramentas usam sempre o cwd do workspace da sessão. |
| `storeReports` | `true` | Persistir os relatórios no domínio de armazenamento `data_quality` e devolver `reportKey`. |

<details>
<summary>Tabela de configuração completa (11 chaves)</summary>

| Chave | Padrão | Descrição |
|---|---|---|
| `enabled` | `true` | Interruptor mestre; `false` não monta nada. |
| `maxRows` | `200000` | Teto rígido de linhas por carga; entradas maiores são rejeitadas ruidosamente (use o parâmetro `sample` da ferramenta). |
| `maxFileSizeMB` | `64` | Teto rígido de tamanho de arquivo em MiB por carga. |
| `defaultTolerance` | `1e-9` | Tolerância relativa padrão para comparação numérica de citações quando a citação omite `tolerance`. |
| `evidenceRowLimit` | `20` | Teto de linhas de evidência (verify) e de prévia (clean) num resultado. |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | Extensões aceitas como datasets; `.gz` é descomprimido e formatos Office exigem a ponte opcional `officeKit`. |
| `workspaceRoot` | `""` | Raiz absoluta para chamadas de nível de SERVIÇO (p. ex. `verifyCitations`) sem workspace de sessão; vazio = diretório de arranque do processo do harness. As ferramentas usam sempre o cwd do workspace da sessão. |
| `storeReports` | `true` | Persistir os relatórios no domínio de armazenamento `data_quality` e devolver `reportKey`. |
| `scorecardWeights` | tudo 1 (igual) | Pesos por dimensão (completeness/uniqueness/validity/consistency/timeliness/accuracy) para o total ponderado do scorecard; cada peso deve ser um número não negativo. |
| `maxReportsPerKind` | `0` | Manter no máximo este número de relatórios persistidos por tipo (os mais antigos são removidos primeiro); `0` desativa a retenção. |
| `timelinessMaxAgeDays` | `0` | Células de data mais antigas que este número de dias contam como fora de prazo no scorecard; `0` sinaliza apenas células com data futura. |

</details>

Exemplo de sobreposição no patch do perfil:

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
<summary>Onde ficam os dados? Podem sair da máquina?</summary>

Lê arquivos de dataset do workspace (apenas extensões permitidas) e grava: o arquivo de saída do `data_clean` e o HTML de relatório opcional quando caminhos de saída explícitos são fornecidos (confinados ao workspace; o arquivo de entrada nunca é sobrescrito), e relatórios no domínio de armazenamento `data_quality` sob o diretório de dados do harness. **Sem rede e sem credenciais**; todo o parsing e a estatística são TypeScript em processo. Os workbooks do Office são convertidos pela integração opcional OfficeKit do host quando ela está montada, portanto o motor de conversão faz parte desse serviço do host. Os relatórios podem conter valores de célula de amostra dos seus datasets (limitados por `evidenceRowLimit` e pelo truncamento de exibição); o log de sessão registra argumentos e resultados de ferramentas como de costume. Os cartões opcionais do Web client leem apenas `tool/result.meta` e não realizam I/O no host.

</details>

<details>
<summary>O que acontece num perfil nu ou num host sem eventos de sessão?</summary>

O plugin injeta de forma dura `tools` e `storageDomain`: os perfis oficiais (web/headless/sdk/acp) compõem a pilha de armazenamento (`dsh-storage` + `dsh-storage-json` + `dsh-storage-domain`) via `dsh-base`, então um perfil nu precisa compô-la por conta própria ou o plugin não monta. Os eventos de sessão são adaptativos: quando o host não conhece o vocabulário `data-quality/*` e o `Session.append` não consegue marcar `ignorable`, o append é omitido (nunca corrompe o log de sessão) e o relatório do domínio `data_quality` continua a ser a cópia durável.

</details>

<details>
<summary>Concorre com outros plugins por chaves de serviço, nomes de ferramenta ou slots?</summary>

Não. Não registra nenhum listener waterfall, publica uma única chave de serviço com espaço de nomes (`dataQuality`), nomeia as quatro ferramentas com o prefixo `data_`, e não registra prefixo `webServer` nem global; o patch do bundle apenas faz `insert` da sua própria linha. O Web client opcional adiciona quatro entradas `tool.call.toolview` indexadas pelos nomes das suas ferramentas e um namespace de locale `data-quality`; perfis só de host simplesmente não o carregam. A argumentação ponto a ponto está em «Interoperabilidade com outros plugins DSH».

</details>

<details>
<summary>Qual é o custo de desempenho? E com arquivos grandes?</summary>

Parsing e estatística são TypeScript em processo sem dependências: sem inferência, sem rede, sem chamadas ao modelo, então um CSV típico custa uma leitura de arquivo mais uma varredura linear. As proteções são rígidas: `maxRows` (200000 por padrão) e `maxFileSizeMB` (64 por padrão) rejeitam entradas sobredimensionadas ruidosamente, o parâmetro `sample` do `data_profile` dá amostragem sistemática determinista, e os sinais de aborto cancelam cargas longas a meio caminho.

</details>

<details>
<summary>O modelo pode errar as contas?</summary>

Não — o modelo não faz aritmética aqui. Contagens de linhas, taxas de ausentes, quantis, outliers IQR, taxas de duplicados, o scorecard e os veredictos de verificação são produzidos por funções deterministas; mesma entrada, mesma saída, e o único relógio é o injetado para os padrões de `freshness` e os timestamps de relatório. O modelo escolhe a ferramenta e as regras, e narra o resultado.

</details>

## Limites de segurança

- **Confinamento de caminho** — caminhos de dataset, schema e de saída devem resolver dentro do workspace da sessão (`verifyCitations` usa `workspaceRoot`, `verifyCitationsIn` um workspace explícito); escapes `..` e caminhos absolutos fora da raiz são rejeitados, ambos os lados são normalizados antes da comparação (seguro com barras do Windows) e a raiz e o destino passam por uma nova verificação com `realpath`, de modo que um link simbólico plantado não consegue ler nem gravar fora do workspace.
- **Neutralização de fórmulas** — ao gravar CSV/TSV, o `data_clean` prefixa `'` às células de texto (incluindo cabeçalhos) que começam por `=`, `+`, `-`, `@`, tabulação, CR ou LF para que o Excel/WPS não as avalie (CWE-1236); números, booleanos e texto numérico simples como `-1.5` ficam inalterados.
- **Trabalho limitado** — as guardas `maxRows` / `maxFileSizeMB` rejeitam entradas sobredimensionadas ruidosamente; sinais de aborto cancelam cargas longas a meio caminho.
- **Sem sobrescrita da entrada / saída atômica** — o `data_clean` recusa um `outputPath` igual ao caminho de entrada. Outros arquivos de saída existentes são substituídos atomicamente por padrão apenas quando o chamador passa um caminho de saída explícito; `ifExists: "fail"` recusa em vez disso. As gravações passam pelo provider opcional `ctx.fs` com a sandbox policy resolvida da sessão (sessões somente leitura são recusadas), despacham o gate `fs/write-intent` do host antes de gravar, emitem `fs/observed` após o sucesso ou usam um fallback local de arquivo temporário + rename; ficam confinadas ao workspace.
- **Regex limitada** — padrões fornecidos pelo usuário em regras/schema têm comprimento limitado e quantificadores aninhados como `(a+)+$` são rejeitados antes da avaliação.
- **Cálculo determinista** — mesma entrada, mesma saída; o único relógio é o injetado para os padrões de `freshness` e os timestamps de relatório.
- **Registar é um effect** — o registo de ferramentas e o fecho do domínio de armazenamento são effects do Cordis, removidos ao parar/recarregar a quente.

## Permissões e dados

- **Lê** arquivos de dataset do workspace (apenas extensões permitidas), além de alvos explícitos de schema/exportação HTML no workspace.
- **Grava** apenas: o arquivo de saída do `data_clean` e o arquivo HTML opcional do `data_report` (`outputPath` explícito, confinado ao workspace, nunca a entrada), mais relatórios no domínio de armazenamento `data_quality` sob o diretório de dados do harness.
- **Sem rede, sem credenciais** — todo o parsing e a estatística são TypeScript em processo. A conversão Office é delegada à `officeKit` opcional do host; sem ela, as extensões Office são rejeitadas.
- Os relatórios podem conter valores de célula de amostra dos seus datasets (limitados por `evidenceRowLimit` e pelo truncamento de exibição); o log de sessão registra argumentos e resultados de ferramentas como de costume.

## Limitações conhecidas

- **Os eventos de sessão são adaptativos.** Na linha publicada `0.3.0-rc.3`, um plugin externo ainda não consegue registrar um novo vocabulário de eventos de sessão nem marcar com `ignorable` eventos desconhecidos, então acrescentar `data-quality/*` arriscaria uma restauração ilegível. Por isso o plugin só acrescenta quando o host conhece o vocabulário ou suporta a flag segura `ignorable`; na linha atual, o relatório do domínio de armazenamento é o registro durável.
- **Execução apenas local.** As quatro ferramentas leem/escrevem o workspace e o sistema de arquivos do host; uma sessão configurada para um host de execução não local não é suportada nesta versão.
- **Integrações opcionais degradam claramente.** Sem `ctx.officeKit`, as entradas Office falham com `OFFICE_UNAVAILABLE`; sem `ctx.workingDirectory`, `ctx.fs`, `ctx.sandboxPolicy`, `ctx.commands` ou `ctx.skills`, a funcionalidade correspondente é omitida, o cwd imutável da sessão é usado, ou o gravador local de fallback é usado. Os cartões Web são uma projeção resumida; a evidência completa permanece no texto da ferramenta e no HTML offline.
- **A fidelidade do Office** segue a conversão OfficeKit/LibreOffice instalada (semântica de fórmulas/sistema de datas/planilhas ocultas). O plugin valida e faz o perfil do CSV que a ponte devolve.
- **Dialeto CSV** — vírgula/tab com aspas RFC-4180, linha de cabeçalho obrigatória, linhas em branco ignoradas; sem autodeteção de delimitador nem linhas de comentário; uma aspa não fechada no fim do arquivo falha ruidosamente; a gravação aplica a neutralização de fórmulas acima.
- **Codificação** — só UTF-8 (BOM opcional) e GBK/GB18030 são aceitos; GBK é transcodificado para UTF-8 e reportado como `encoding.sourceEncoding: "gbk"`; UTF-16, Big5 e outras codificações falham ruidosamente em vez de gravar caracteres de substituição U+FFFD na saída.
- **O parsing de tipos é estrito** — números sem separadores de milhares; datas são `YYYY-MM-DD` / `YYYY/MM/DD` / datetimes estilo ISO (UTC); booleanos são `true/false/yes/no/1/0`. Tudo o resto faz perfil como `string`/`mixed` — limpe com `coerce-type` se for intencional.
- **JSON tem de ser tabular para as ferramentas** (array de objetos planos); `verifyCitations` percorre documentos JSON arbitrários.
- **Sem deteção de anomalias por ML, sem mascaramento de PII, sem bases de dados, sem SQL** — apenas notas de suspeita baseadas em regras.

## Interoperabilidade com outros plugins DSH

Verificado contra o corredor de host que este repositório declara (`>=0.2.2-0 <0.4.0-0`) e o contrato de plugins do `dsh-plugin-guide`.

Este plugin **não interfere** com outros plugins:

- **Sem contenção de listeners.** Não registra nenhum listener waterfall (nem `agent/pre-step` nem `tools/post-execute`), por isso não pode esfomear nem curto-circuitar a cadeia de outro plugin.
- **Chave de serviço com espaço de nomes.** Publica exatamente uma chave de serviço, `dataQuality`, e não ocupa nenhuma chave embutida ou de terceiros; os consumidores declaram a dependência com `inject = ['dataQuality']`.
- **Sem colisão de nomes de ferramenta.** Os quatro nomes `data_profile` / `data_clean` / `data_verify` / `data_report` levam o prefixo `data_` e não tomam nenhum nome nu de ferramenta embutida ou de outro plugin.
- **Sem colisão de rota HTTP; chaves de UI opcionais têm namespace.** O Web client opcional registra quatro chaves `tool.call.toolview` (`data_profile`/`data_clean`/`data_verify`/`data_report`) e nenhum prefixo `webServer`; composições só de host não carregam metade cliente.
- **Sem colisão de camada de patch.** O patch do bundle apenas faz `insert` da sua própria linha; nunca sobrescreve o `config` de uma linha embutida.
- **Isolamento do domínio de armazenamento.** Grava apenas o seu próprio domínio `data_quality` (backend JSON) e não toca no de outros plugins.
- **Sem mutação global.** Não altera protótipos, não reescreve `process.env`, não substitui o dispatcher global de fetch; sem pedidos de rede e sem subprocessos próprios do plugin (a conversão Office opcional corre pelo serviço OfficeKit do host).

Evidência estática: o emblema histórico de verificação do `dsh-plugin-doctor` neste repositório ([relatório](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章)).

## Compatibilidade

| Superfície | Estado |
|---|---|
| Harness | Atual `engines.dsh >=0.2.2-0 <0.4.0-0`; as faixas peer de DSH cobrem `0.1.x`, `0.2.x` e `0.3.x` (`0.4` é rejeitado pelo limite superior; faixas exatas em `docs/compatibility.md`); verificado no DeepSeek Harness `dsh-v0.3.0-rc.3` (2026-12-16): três réguas de typecheck, suite completa de testes, build e verificação de artefatos passam. Nesta linha, um plugin externo ainda não consegue marcar com segurança eventos de sessão desconhecidos como ignoráveis, então a porta adaptativa de append continua a omitir e o relatório do domínio de armazenamento continua a ser a cópia durável. |
| Node | `^24.22.3 \|\| >=26.13.1` |
| Gestor de pacotes | `pnpm@11.7.0` |
| Plataforma | Windows / macOS / Linux (plugin de host; cartões opcionais de Web client em perfis Web) |
| Modelo | Modelos de texto totalmente suportados; sem capacidade extra de modelo |

## Ecossistema e qualidade

- [Espelho no Gitee](https://gitee.com/perrylink/dsh-data-quality) (espelho sincronizado; o GitHub é canónico)
- [Página no dshfind](https://dshfind.com/plugins/PerryLink/dsh-data-quality) (instalações e ranking)
- [Relatório OpenSSF Scorecard](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-data-quality) (movido por [.github/workflows/scorecard.yml](.github/workflows/scorecard.yml))
- [Emblema de verificação do dsh-plugin-doctor](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章) (histórico)
- [DSH Market](https://dsh.market/) (listado)
- **Canal da loja 1024**: `npm i -g dsh1024` uma vez e depois `dsh1024 plugin --profile web add dsh-data-quality` (conta para o ranking de instalações de [deepseek1024.com](https://deepseek1024.com))
- [Base de conhecimento do ecossistema](https://perrylink.github.io/dsh-plugin-guide/): dados medidos, não marketing — guia de desenvolvimento · dados de seleção · critérios de manutenção

## Desenvolvimento

```sh
pnpm install                                                     # node ^24.22.3 || >=26.13.1
pnpm run typecheck && pnpm run typecheck:ci && pnpm run typecheck:checkout
pnpm test                                                        # vitest
pnpm run build                                                   # saída do tsdown + ajustes de d.ts
pnpm run verify:self-contained && pnpm run verify:artifacts     # specs de dependências + arquivos publicados
node scripts/check-readme-sync.mjs                               # consistência dos README em cinco idiomas
pnpm pack
```

- Os testes usam vitest: os fluxos de integração rodam sobre os serviços reais `Context`/`Session`/`ToolRuntime`/domínio de armazenamento, com specs de motor puras e pequenos substitutos para a ponte opcional OfficeKit e o gravador de fallback local; cada regra de limpeza/verificação tem casos positivos e negativos e `verifyCitations` cobre os quatro estados.
- `scripts/loader-runner.mjs` arranca a composição real do Loader e executa a cadeia perfil → limpeza → verificação contra `fixtures/` sem chave de API.
- Release: `node scripts/release.mjs <x.y.z>` (nunca faz push; a tag dispara `release.yml`).
- As imagens do README são geradas programaticamente por [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python + Pillow): heroes webp claro/escuro (o radar DAMA de seis eixos), um SVG de estrutura escrito à mão em duas peles e webp claro/escuro para o gráfico medido; pode ser reexecutado.

O hero do README é uma **captura real histórica do cartão de resultado da ferramenta**, <code>docs/assets/dsh-data-quality-tool-card-2026-12-13.png</code>: a sessão fixture é construída a partir da saída real da ferramenta com <code>make-session.mjs</code>, validada pelo leitor v4 do host, renderizada pela interface web do DSH <code>dsh-v0.3.0-rc.1</code> num <code>DSH_HOME</code> isolado e capturada com Playwright a 1440×900 (2026-12-13; pipeline de captura: <a href="https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md"><code>00-live/fleet-2026-12-13/assets/toolview-capture/README.md</code></a>). A base da entrada construída fica registada em <code>capture.json</code> em <code>input_constructed</code>/<code>input_construction</code>; os banners hero antigos gerados, o diagrama de fluxo e as imagens de demonstração permanecem em <code>docs/assets/</code> para ligações externas. Esta captura é anterior aos cartões Web personalizados opcionais; o registro do cliente e os metadados dos cartões são cobertos pela suite de testes e pela verificação de artefatos do build.


Topics: `dsh`, `dsh-plugin`, `deepseek-harness`, `cordis`, `data-quality`, `data-cleaning`, `data-profiling`, `data-verification`

## Família e agradecimentos

Este projeto faz parte da família de plugins DeepSeek Harness do [PerryLink](https://github.com/PerryLink) (todos Apache-2.0). Se for útil, **uma estrela ajuda a próxima pessoa a encontrá-lo** — nada fica bloqueado por trás disso.

- [@PerryLink](https://github.com/PerryLink) — manutenção e releases (`0.1.2`/`0.1.3`), atualizações de peer-dependencies, os emblemas npm version/downloads/CI e correções recentes.
- **dsh-data-quality contributors** — o scaffold inicial, o seam `ctx.dataQuality` e o contrato congelado `verifyCitations`, a camada de datasets determinista e os motores puros, os relatórios do domínio `data_quality`, a suite vitest com serviços reais, os fluxos CI/compat/release e os README em cinco idiomas.

<details>
<summary>Expandir todos os plugins</summary>

| Plugin | Status |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRADO — ver o README do repositório |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** |  |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 CONGELADO — ver o README do repositório |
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
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 CONGELADO — ver o README do repo |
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
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 CONGELADO — ver o README do repo |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRADO — ver o README do repositório |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRADO — ver o README do repositório |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## Licença

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-data-quality contributors

<p align="center"><sub>Apache-2.0 · Plugin comunitário, sem vínculo com a DeepSeek.</sub></p>
