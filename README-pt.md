# dsh-data-quality

> Pare de pedir ao modelo que faça contas de cabeça em tabelas: forneça dados do workspace e receba perfis auditáveis, limpeza, verificação, contratos de esquema e relatórios.

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)

```sh
dsh plugin --profile web add dsh-data-quality
```

> Plugin comunitário, sem afiliação com a DeepSeek. Repositório oficial: [PerryLink/dsh-data-quality](https://github.com/PerryLink/dsh-data-quality) ([espelho Gitee](https://gitee.com/perrylink/dsh-data-quality)).

![dsh-data-quality real tool result card: expanded data_profile arguments and six-dimension DAMA scorecard in DeepSeek Harness Web UI](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

*Captura real histórica (2026-12-13, DSH `dsh-v0.3.0-rc.1`): saída de `data_profile` em `fixtures/dirty-fund-holdings.csv` mostrando 10 linhas × 6 colunas, 10,0% de duplicidade, avisos de tipos mistos e cartão DAMA de 6 dimensões (completude 96,7%, unicidade 90,0%, validade 91,4%, consistência 87,9%, atualidade 100,0%, geral 93,2%).*

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **18,909** (2026-08-19 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-19:2026-12-21/dsh-data-quality); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Introdução

`dsh-data-quality` é um plugin determinístico de qualidade de dados para DeepSeek Harness. Todo o perfilamento, deduplicação, checagem de contratos de esquema e pontuação DAMA em 6 dimensões rodam em TypeScript puro dentro do processo host, oferecendo 4 ferramentas dedicadas, o comando `/data-quality`, a skill `data-quality-workflow`, o serviço `ctx.dataQuality`, exportação de relatórios HTML offline e cartões Web.

## Início rápido

1. Instale o plugin no seu perfil de destino:

```sh
dsh plugin --profile web add dsh-data-quality
```

2. Reinicie o perfil DSH.
3. Execute `/data-quality` ou peça ao modelo para invocar `data_profile` em um conjunto de dados do workspace e prossiga com `data_clean`, `data_verify` ou `data_report`.

## Principais recursos

- **Scorecard DAMA determinístico de 6 dimensões**: calcula completude, unicidade, validade, consistência, atualidade e acurácia em TypeScript puro (mantendo acurácia indeterminada quando nenhum contrato de esquema é fornecido).
- **Ingestão multiformato**: suporta CSV, TSV, JSON, JSONL e arquivos `.gz` nativamente, além de planilhas Office quando `ctx.officeKit` está instalado.
- **Verificação de citações e diff de relatórios**: expõe `verifyCitations`, `verifyCitationsIn` e `compareReports` em `ctx.dataQuality` para validar números citados em texto contra os dados de origem e medir ganhos antes/depois da limpeza.
- **Relatórios offline auditáveis e cartões Web**: `data_report` gera relatórios HTML offline autocontidos com amostras de linhas de evidência além de cartões estruturados na Web UI.

## Como funciona

![dsh-data-quality workflow: workspace files enter the pure TypeScript engine for profiling, cleaning, schema verification, and offline reporting while exposing ctx.dataQuality to peer plugins](docs/assets/dsh-data-quality-flow-v5-light.svg)

Os arquivos são analisados dentro dos limites de `workspaceRoot` e `allowedExtensions` por um motor TypeScript determinístico. Cada problema sinalizado retém linhas de evidência limitadas (`evidenceRowLimit`) e relatórios podem ser persistidos para comparações entre execuções.

## Comandos, ferramentas e interface

| Superfície | Tipo | Finalidade |
|---|---|---|
| `data_profile` | Ferramenta | Calcula perfis de coluna, tipos mistos, duplicatas e o scorecard DAMA de 6 dimensões |
| `data_clean` | Ferramenta | Aplica regras explícitas e determinísticas de limpeza e grava um arquivo limpo |
| `data_verify` | Ferramenta | Valida dados contra um contrato de esquema e portões de qualidade |
| `data_report` | Ferramenta | Produz relatórios rastreáveis de qualidade em Markdown ou HTML offline |
| `/data-quality` | Comando slash | Dispara verificações rápidas de conjuntos de dados e inspeciona relatórios salvos |
| `data-quality-workflow` | Skill | Guia o modelo por um ciclo perfilar → verificar → limpar → reverificar |

## Configuração

As 7 chaves de configuração mais comuns estão listadas abaixo. Para todas as 11 chaves, tipos e padrões, veja [docs/configuration.md](docs/configuration.md).

| Chave | Tipo | Padrão | Descrição |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Ativa ferramentas, comandos e serviço de qualidade de dados |
| `maxRows` | `number` | `200000` | Número máximo de linhas analisadas por conjunto de dados |
| `maxFileSizeMB` | `number` | `50` | Tamanho máximo de arquivo único em megabytes |
| `evidenceRowLimit` | `number` | `20` | Máximo de linhas de evidência de amostra por categoria de problema |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | Lista permitida de extensões de arquivo legíveis |
| `workspaceRoot` | `string` | `""` | Diretório raiz limite para acesso a dados (padrão: workspace ativo) |
| `storeReports` | `boolean` | `true` | Persiste relatórios gerados para comparações posteriores com `compareReports` |

## Limites de segurança, permissões e limitações conhecidas

- **Permissões declaradas**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **Barreiras de caminho e tamanho**: leituras ficam restritas a `workspaceRoot` e `allowedExtensions`, e arquivos acima de `maxFileSizeMB` ou `maxRows` são rejeitados cedo para evitar exaustão de memória.
- **Pré-condição de acurácia**: sem um contrato de esquema explícito ou referência de verdade, a dimensão `accuracy` permanece indeterminada em vez de inventar uma nota.

## Compatibilidade

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.22.3 || >=26.13.1` · Protocol `harness-profile` · License `Apache-2.0`
<!-- automd:compat -->

## Extensões e uso avançado

- **Verificação de citações entre plugins**: plugins de redação ou pesquisa podem injetar `ctx.dataQuality` e chamar `verifyCitationsIn` para conferir afirmações numéricas contra tabelas fonte antes de finalizar a saída.
- **Integração com planilhas Office**: com `ctx.officeKit` presente, planilhas `.xlsx` podem ser perfiladas e verificadas diretamente sem exportação manual para CSV.

## FAQ

**P: Por que `accuracy` aparece indeterminada em `data_profile`?**
Acurácia exige um contrato de esquema explícito ou conjunto de regras de referência; passe um contrato para `data_verify` para avaliá-la.

**P: `data_clean` sobrescreve o arquivo original?**
Por padrão ele grava em um novo caminho de saída e mantém o arquivo original intacto para que `compareReports` compare métricas antes e depois.

## Ecossistema e interoperabilidade

`dsh-data-quality` faz parte da família de plugins PerryLink DSH e compõe limpo com `dsh-office-kit` e `dsh-param-repair`. Veja o catálogo completo de 99 plugins em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```sh
pnpm install
pnpm run check
```

Licenciado sob [Apache-2.0](LICENSE).

<!-- automd:footer -->
