# dsh-data-quality

> 모델에게 표 암산을 맡기지 마세요 — 워크스페이스 데이터를 넣으면 감사 가능한 프로파일, 정제, 스키마 계약 검증 및 품질 보고서를 돌려받습니다.

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-data-quality
```

![dsh-data-quality 도구 결과 카드](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

## 개요

`dsh-data-quality`는 DeepSeek Harness용 결정론적 데이터 품질 플러그인입니다. 모든 통계, 중복 탐지, 스키마 계약 검증 및 6차원 DAMA 점수 계산을 호스트 프로세스 내 순수 TypeScript로 수행하며 4개 전용 도구, `/data-quality` 명령, `data-quality-workflow` 스킬, `ctx.dataQuality` 서비스, 오프라인 HTML 보고서 및 Web 도구 카드를 제공합니다.

## 빠른 시작

1. 대상 프로필에 플러그인을 설치합니다:

```sh
dsh plugin --profile web add dsh-data-quality
```

2. 해당 DSH 프로필을 재시작합니다.
3. 대화창에서 바로 실행합니다: `/data-quality Run data_profile on ./data/sales.csv to generate a 6-dimension DAMA scorecard and flag dirty rows`. 이후 필요에 따라 `data_clean`, `data_verify`, `data_report`를 이어서 실행합니다.

## 핵심 기능

- **결정론적 6차원 DAMA 스코어카드**: 완전성(completeness), 유일성(uniqueness), 유효성(validity), 일관성(consistency), 적시성(timeliness), 정확성(accuracy — 스키마 계약 미제공 시 미판정 표기)을 순수 TypeScript로 정확히 계산합니다.
- **다중 포맷 입력**: CSV, TSV, JSON, JSONL 및 `.gz` 압축 파일을 기본 지원하며 `ctx.officeKit`이 설치된 경우 `.xlsx` 통합 문서도 직접 읽습니다.
- **인용 검증 및 보고서 비교**: `ctx.dataQuality`로 `verifyCitations`, `verifyCitationsIn`, `compareReports`를 노출해 본문 수치와 원본 데이터의 일치 여부를 확인하고 정제 전후 품질 변화를 추적합니다.
- **추적 가능한 오프라인 보고서 및 Web 카드**: `data_report`는 근거 행 샘플을 포함한 오프라인 HTML 보고서를 생성하며 Web UI 구조화 도구 카드를 제공합니다.

## 작동 방식

![dsh-data-quality 워크플로 다이어그램](docs/assets/dsh-data-quality-flow-v5-light.svg)

`workspaceRoot`와 `allowedExtensions` 경계 내에서 데이터 파일을 파싱해 결정론적 지표 계산과 규칙 검증을 수행하며, 모든 문제 항목은 `evidenceRowLimit` 범위의 원본 행 근거를 보존합니다.

## 명령, 도구 및 UI

| 항목 | 유형 | 설명 |
|---|---|---|
| `data_profile` | 도구 | 컬럼 프로파일, 혼합 타입, 중복 행 및 6차원 DAMA 스코어카드 생성 |
| `data_clean` | 도구 | 명시적 규칙에 따라 결정론적 정제를 수행하고 새 데이터 파일 출력 |
| `data_verify` | 도구 | 스키마 계약과 품질 게이트 기준으로 데이터 적합성 검증 |
| `data_report` | 도구 | 추적 가능한 Markdown / 오프라인 HTML 품질 보고서 생성 |
| `/data-quality` | 슬래시 명령 | 빠른 데이터 품질 점검 및 저장된 보고서 조회 |
| `data-quality-workflow` | 스킬 | 「프로파일 → 검증 → 정제 → 재검증」 표준 절차 안내 |

## 구성

가장 자주 쓰는 핵심 7개 설정 키입니다. 전체 11개 키·타입·기본값은 [docs/configuration.md](docs/configuration.md)를 참조하세요.

| 키 | 타입 | 기본값 | 설명 |
|---|---|---|---|
| `enabled` | `boolean` | `true` | 데이터 품질 도구·명령·서비스 활성화 여부 |
| `maxRows` | `number` | `200000` | 데이터셋당 허용되는 최대 파싱 행 수 |
| `maxFileSizeMB` | `number` | `50` | 읽기 허용 단일 파일 최대 크기(MB) |
| `evidenceRowLimit` | `number` | `20` | 문제 유형별 보고서에 첨부할 최대 근거 행 수 |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | 읽기 허용 파일 확장자 화이트리스트 |
| `workspaceRoot` | `string` | `""` | 데이터 입출력 루트 디렉터리 경계(기본값: 현재 워크스페이스) |
| `storeReports` | `boolean` | `true` | 향후 `compareReports` 비교를 위해 보고서를 영구 저장할지 여부 |

## 보안 경계, 권한 및 알려진 제한

- **선언 권한**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **경로 및 크기 가드레일**: 읽기는 `workspaceRoot`와 `allowedExtensions` 내로 제한되며 `maxFileSizeMB` 또는 `maxRows` 초과 파일은 메모리 고갈 방지를 위해 조기 거부됩니다.
- **정확성 차원 전제**: 명시적 스키마 계약이나 기준 진리값이 없으면 `accuracy` 차원은 점수를 임의로 만들지 않고 미판정 상태를 유지합니다.

## 호환성

DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC 기본 모드 정렬: 읽기 전용 도구에 `isConcurrencySafe` 표시） · Node `^24.22.3 || >=26.13.1` · 프로토콜 `harness-profile` · 라이선스 `Apache-2.0`

## 확장 및 고급 사용

- **크로스 플러그인 인용 검증**: 보고서 작성 플러그인이 `ctx.dataQuality`를 주입받아 `verifyCitationsIn`으로 본문 통계 수치를 원본 테이블과 자동 대조할 수 있습니다.
- **Office 통합 문서 연동**: `ctx.officeKit`와 함께 사용하면 CSV 수동 변환 없이 `.xlsx` 시트를 바로 프로파일·검증할 수 있습니다.

## FAQ

**Q: `data_profile` 결과에서 `accuracy`가 미판정으로 표시되는 이유는 무엇인가요?**
정확성은 외부 스키마 계약이나 업무 규칙과의 대조가 필요하므로 계약을 전달해 `data_verify`를 호출해야 산출됩니다.

**Q: `data_clean`이 원본 데이터 파일을 덮어쓰나요?**
기본적으로 새 출력 경로에 저장하고 원본 파일을 보존하므로 `compareReports`로 정제 전후 지표를 비교할 수 있습니다.

## 생태계 및 상호운용성

`dsh-data-quality`는 PerryLink DSH 플러그인 제품군 구성원으로 `dsh-office-kit`, `dsh-param-repair` 등과 연계됩니다. 전체 카탈로그는 [docs/family.md](docs/family.md)에서 확인하세요.

## 개발 및 라이선스

```sh
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) 라이선스로 배포됩니다.
