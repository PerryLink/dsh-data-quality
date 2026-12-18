<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-tool-card-2026-12-13.png" width="100%" alt="dsh-data-quality का वास्तविक टूल-परिणाम कार्ड: DeepSeek Harness Web UI में data_profile कॉल खुला हुआ, उसके इनपुट आर्ग्युमेंट और टूल का वास्तविक आउटपुट">

<sub>ऐतिहासिक वास्तविक स्क्रीनशॉट (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>, अंतर्निहित Web क्लाइंट कार्ड से पहले कैप्चर किया गया): Web UI शामिल <code>fixtures/dirty-fund-holdings.csv</code> पर <code>data_profile</code> टूल का परिणाम रेंडर करता है — 10 पंक्तियाँ × 6 स्तंभ, 1 डुप्लिकेट पंक्ति (10.0%), nav/nav_date/holding_value स्तंभों के लिए मिश्रित-प्रकार संकेत, और छह-आयामी DAMA स्कोरकार्ड (completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%, accuracy अनिर्धारित)। सत्र टूल के वास्तविक आउटपुट से बना होस्ट-सत्यापित v4 fixture है, कोई mockup नहीं।</sub>

# dsh-data-quality

वर्तमान संस्करण `0.3.39`।

**मॉडल से हिसाब कराना बंद करें — एक CSV दें और ऐसा प्रोफ़ाइल, साफ़ डेटासेट व रिपोर्ट पाएँ जिसे आप दोबारा खोल सकें।**

DeepSeek Harness के लिए निर्धारणात्मक डेटा-गुणवत्ता प्लगइन: चार टूल, कस्टम टेबल schema अनुबंध और quality gates, निर्धारणात्मक प्रोफ़ाइलिंग/सफाई/सत्यापन, छह-आयामी DAMA स्कोरकार्ड, टिकाऊ workspace-पहचानी रिपोर्ट, वैकल्पिक कमांड/skill/Web कार्ड और gzip/Office इनपुट — सारी गणना harness प्रक्रिया के भीतर शुद्ध TypeScript में।

अंतिम सत्यापन: DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[इंस्टॉल](#तीन-चरणों-में-शुरुआत) · [कॉन्फ़िगरेशन](#कॉन्फ़िगरेशन) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.2--0%20%3C0.4.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#संगतता)
[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=flat-square&labelColor=2B3245)](#संगतता)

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

<sub>सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं। एकमात्र रेपो: <https://github.com/PerryLink/dsh-data-quality> (Gitee मिरर है)।</sub>

## यह क्या है

मॉडल को एक वर्कस्पेस डेटासेट दें (CSV/TSV/JSON/JSONL, उनके `.gz` रूप, या वैकल्पिक OfficeKit के माध्यम से Office वर्कबुक) — `dsh-data-quality` उसे संरचित डेटासेट में पढ़ता है और शुद्ध फ़ंक्शनों से वह सब निकालता है जो आपको जानना चाहिए: कितनी पंक्तियाँ-स्तंभ, कौन-से स्तंभ मिश्रित प्रकार के हैं, कितना अनुपस्थित है, कितना डुप्लिकेट है, संख्यात्मक/तिथि/स्ट्रिंग वितरण और IQR आउटलायर कैसे हैं — और अंत में छह-आयामी DAMA स्कोरकार्ड। क्लीनिंग, सत्यापन और schema अनुबंध घोषणात्मक रूप में व्यक्त किए जाते हैं; हर रन `data_quality` स्टोरेज डोमेन में एक ट्रेस करने योग्य रिपोर्ट सहेजता है और `reportKey` लौटाता है, इसलिए मॉडल जो भी संख्या दिखाए वह "अनुमान" नहीं बल्कि दोबारा खोली जा सकने वाली रिपोर्ट है। सारी गणना harness प्रक्रिया के भीतर TypeScript है: कोई नेटवर्क नहीं, कोई क्रेडेंशियल नहीं, कोई मॉडल कॉल नहीं; Office रूपांतरण, जब सक्षम हो, होस्ट की OfficeKit सेवा को सौंपा जाता है।

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-flow-v5-light.svg" width="100%" alt="dsh-data-quality संरचना: एक रीड-ओनली डेटासेट (.csv/.tsv/.json/.jsonl, maxRows 200000 और maxFileSizeMB 64) profile, clean और verify तीन निर्धारणात्मक इंस्ट्रूमेंट में फैलता है; clean अलग से clean-diff पहले/बाद प्रोफ़ाइल लिखता है और अपनी आउटपुट तालिका verify को देता है; सभी रन data_quality रिपोर्ट लेजर में जुड़ते हैं जिसकी कुंजी निर्धारणात्मक reportKey है, data_report रिपोर्ट दोबारा खोलता या निर्यात करता है, और रीड-बैक तार उद्धरणों को स्नैपशॉट से मिलाता है: verified / mismatch / not-found / unverifiable">
</picture>

## तीन चरणों में शुरुआत

1. **इंस्टॉल** (तीन में से एक चैनल):

   ```sh
   # git चैनल (नवीनतम main; git+https://github.com/PerryLink/dsh-data-quality.git के समान)
   dsh plugin --profile web add github:PerryLink/dsh-data-quality
   # npm चैनल (प्रकाशित संस्करण)
   dsh plugin --profile web add dsh-data-quality
   # tarball चैनल: इस रेपो में pnpm pack के बाद
   dsh plugin --profile web add ./dsh-data-quality-<version>.tgz
   ```

   git चैनल पर पहला `add` विफल होगा क्योंकि pnpm पैकेज का `prepare` बिल्ड रोकता है। pnpm द्वारा छपी सटीक कुंजी को प्रोफ़ाइल की `pnpm-workspace.yaml` में कॉपी करके फिर चलाएँ:

   ```yaml
   allowBuilds:
     'dsh-data-quality': true
   ```

   इंस्टॉल के बाद प्रोफ़ाइल पुनः आरंभ करें (bundle पुनः आरंभ पर सक्रिय होते हैं)।

2. **न्यूनतम कॉन्फ़िगरेशन** (डिफ़ॉल्ट से ही चलता है; ज़रूरत पर सीमाएँ बढ़ाएँ):

   ```yaml
   - insert:
       - id: dsh-data-quality
         name: dsh-data-quality
         config:
           maxRows: 200000
           maxFileSizeMB: 64
   ```

3. **सत्यापित करें कि माउंट हुआ**:

   ```sh
   dsh --profile web --dump-config | grep -A2 'id: dsh-data-quality'
   ```

   फिर CSV वाले वर्कस्पेस में एजेंट से कहें:

   > `holdings.csv` को प्रोफ़ाइल करें, फिर व्हाइटस्पेस छाँटकर, `fund_code` पर डुप्लिकेट हटाकर और `holding_value` कॉलम की 万/亿 इकाइयाँ सामान्य करके क्लीन करें; अंत में सत्यापित करें कि `fund_code` अद्वितीय और गैर-रिक्त है।

**अनइंस्टॉल**: `dsh plugin --profile web remove dsh-data-quality` (या प्रोफ़ाइल patch से वह पंक्ति हटाएँ)।

## मुख्य क्षमताएँ

- **`ctx.dataQuality` सेवा** — एक Cordis सेवा जिसे अन्य प्लगिन वैकल्पिक रूप से उपभोग कर सकते हैं (`inject = ['dataQuality']`)। यह जमा हुआ `verifyCitations(request)` अनुबंध और वर्कस्पेस-सापेक्ष `verifyCitationsIn(workspace, request, options?)` साथी विधि लागू करती है (दस्तावेज़ में उद्धृत संख्याएँ/स्ट्रिंग डेटासेट स्नैपशॉट से सापेक्ष-सहिष्णुता तुलना के साथ मिलाई जाती हैं; स्थितियाँ `verified` / `mismatch` / `not-found` / `unverifiable` हैं)। यह टूल्स के पीछे की profile/clean/verify क्रियाएँ, `getReport` / `listReports` (फ़िल्टर/क्रम/पृष्ठांकन), `renderReportHtml` / `exportReportHtml` और `compareReports` भी उपलब्ध कराती है।
- **`data_profile` टूल** — पंक्ति/स्तंभ गिनती, अनुमानित स्तंभ प्रकार, अनुपस्थिति दर, अद्वितीय संख्याएँ, संख्यात्मक वितरण (`sum` और जनसंख्या `stddev` सहित), IQR आउटलायर, तिथि-श्रेणी/प्रारूप सारांश, स्ट्रिंग लंबाई/व्हाइटस्पेस सारांश, संदिग्ध अनुपस्थित-मान संकेत, hex-एन्कोडेड स्रोत पहचान, और पूरी तालिका के sha256 सामग्री-हैश से डुप्लिकेट पंक्ति पहचान। निर्धारणात्मक DAMA छह-आयामी स्कोरकार्ड (completeness, uniqueness, validity, consistency, timeliness, accuracy) शामिल है; schema घोषित न हो तो accuracy undetermined होती है और कभी गढ़ी नहीं जाती। `industryPreset`, inline `schema`, या `schemaPath` तालिका अनुबंध देने पर accuracy निर्धारणीय हो जाती है और तब accuracy स्तंभ-प्रकार मेल के बजाय schema जाँचों (उपस्थिति, प्रकार, nullable, unique, range, pattern, enum) को अंक देती है। बड़ी फ़ाइलों के लिए वैकल्पिक निर्धारणात्मक व्यवस्थित प्रतिचयन।
- **`data_clean` टूल** — क्रमबद्ध घोषणात्मक क्लीनिंग नियम: `dedupe`, `fill-missing`, `coerce-type`, `normalize-unit`, `trim`, `map-values` (boolean वास्तविक boolean में बदलते हैं और लॉग केवल उन्हीं सेल गिनते हैं जो वास्तव में बदले)। प्रति-नियम ऑडिट लॉग, डिलीवरी-पूर्व अनुबंध सारांश और सीमित पूर्वावलोकन लौटाता है; केवल `outputPath` देने पर लिखता है, मूल फ़ाइल कभी अधिलेखित नहीं करता, `ifExists: "fail"|"overwrite"` समर्थित है और `replaced` रिपोर्ट करता है। साफ़ आउटपुट `.csv`/`.tsv`/`.json`/`.jsonl`, वैकल्पिक रूप से `.gz` हो सकता है; Office आउटपुट अस्वीकार्य है।
- **`data_verify` टूल** — घोषणात्मक पंक्ति नियम (`not-null`, `unique`, `range`, `regex`, `enum`, `cross-column`, `freshness`), वैकल्पिक तालिका-schema जाँचें (`schema` या `schemaPath`; केवल-schema गेट के लिए नियम छोड़े जा सकते हैं), और `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount`, `schemaConformance` पर मीट्रिक अपेक्षाएँ। अपेक्षाएँ समानता (सापेक्ष सहिष्णुता सहित) या `<=`/`>=`/`<`/`>` थ्रेशोल्ड का समर्थन करती हैं; विफल नियम/गेट सामान्य `passed: false` परिणाम होता है, कभी टूल त्रुटि नहीं।
- **`data_report` टूल** — सहेजी रिपोर्ट वापस पढ़ता है: सटीक `reportKey` से, या `kind` से `workspace`/`dataset`/`since` फ़िल्टर, क्रम और limit/offset पृष्ठांकन के साथ। ऑफ़लाइन HTML रेंडरिंग profile, clean, verify और citations रिपोर्ट को कवर करती है; `outputPath` देने पर HTML को वर्कस्पेस में परमाणु रूप से लिखकर `htmlPath`/`htmlBytes` लौटाता है, पूरा दस्तावेज़ मॉडल संदर्भ में नहीं डालता।
- **टिकाऊ, ट्रेस करने योग्य रिपोर्ट** — हर profile/clean/verify/citation रन `data_quality` स्टोरेज डोमेन में `workspace`, `sourceSha256`/`sourceBytes`, `schemaVersion` (सभी रिपोर्ट प्रकार), जहाँ प्रासंगिक हो `schemaSha256`, और provider-स्तर `sequence` के साथ सहेजा जाता है; report key में वर्कस्पेस/स्रोत/क्रम पहचान शामिल है, इसलिए एक ही मिलिसेकंड और कई वर्कस्पेस अब रिपोर्ट अधिलेखित नहीं करते। clean रिपोर्ट सीमित पूर्वावलोकन और अनुबंध सारांश भी सहेजती हैं; हर clean रन अतिरिक्त रूप से `clean-diff` पहले/बाद प्रोफ़ाइल रिपोर्ट भी सहेजता है। वैकल्पिक `maxReportsPerKind` प्रति प्रकार नवीनतम N रखता है।
- **इनपुट व्याप्ति और वैकल्पिक होस्ट एकीकरण** — gzip टेक्स्ट डेटासेट और आउटपुट; Office वर्कबुक (`.xls`/`.xlsx`/`.ods`) वैकल्पिक `ctx.officeKit` ब्रिज से (xlsx→csv, वैकल्पिक `sheet`)। वर्कस्पेस पथ `ctx.workingDirectory` का पालन करते हैं; लिखाई वैकल्पिक `ctx.fs` provider और सत्र sandbox policy के माध्यम से होती है, अनुपस्थित होने पर परमाणु fallback। `/data-quality` कमांड (list/latest/show/html/diff) और `data-quality-workflow` skill केवल तब माउंट होते हैं जब `ctx.commands` / `ctx.skills` मौजूद हों। वैकल्पिक Web क्लाइंट bundle टिकाऊ `presentationMeta` का उपयोग करके चार keyed `tool.call.toolview` कार्ड पंजीकृत करता है।
- **सत्र ईवेंट** — जिन होस्ट पर उन्हें सुरक्षित रूप से ढोना संभव है, वहाँ रन `data-quality/profile` / `data-quality/clean` / `data-quality/verify` ईवेंट जोड़ते हैं (जहाँ समर्थित हो वहाँ `ignorable` चिह्न सहित)। प्रकाशित `0.3.0-rc.4` लाइन पर एक बाहरी प्लगिन अभी भी अज्ञात सत्र ईवेंट को सुरक्षित रूप से ignorable नहीं बना सकता, इसलिए append जानबूझकर छोड़ा जाता है — स्टोरेज-डोमेन रिपोर्ट हमेशा टिकाऊ प्रति होती है (देखें «ज्ञात सीमाएँ»)।

```text
holdings.csv ──data_profile──▶ रिपोर्ट ──data_clean──▶ outputPath
                   │                                    │
                   └──── data_quality डोमेन · reportKey ──┴──data_verify──▶ passed / साक्ष्य पंक्तियाँ
```

### उपकरण और सतहें

#### `data_profile({ path, sample?, industryPreset?, schema?, schemaPath?, sheet? })`

वर्कस्पेस डेटासेट को प्रोफ़ाइल करता है। `path` वर्कस्पेस-सापेक्ष है (`.csv`/`.tsv`/`.json`/`.jsonl` और उनके `.gz` रूप, साथ में वैकल्पिक `officeKit` के माध्यम से `.xlsx`/`.xls`/`.ods`; JSON फ़्लैट ऑब्जेक्ट का array होना चाहिए; `sheet` Office वर्कशीट चुनता है)। `sample` हर `ceil(N/sample)`-वीं पंक्ति कॉलम कार्ड के लिए लेता है (निर्धारणात्मक; पंक्ति गिनती सटीक रहती है)। `industryPreset` (`retail`/`saas`/`fund`/`real-estate`/`e-commerce`/`healthcare`/`logistics`/`manufacturing`/`energy`) उस उद्योग के अपेक्षित स्तंभ जोड़ता है; inline `schema` या वर्कस्पेस `schemaPath` JSON अनुबंध अधिक मज़बूत, स्पष्ट अनुबंध देता है (ये `industryPreset` और एक-दूसरे के साथ परस्पर अनन्य हैं)। अज्ञात प्रीसेट, विकृत schema और असुरक्षित regex स्पष्ट रूप से विफल होते हैं। संरचित रिपोर्ट लौटाता है — पंक्ति/स्तंभ गिनती, डुप्लिकेट दर और सीमित पंक्ति सूचकांक, संख्यात्मक वितरण (अब `sum`/`stddev` सहित), तिथि श्रेणियाँ और प्रारूप गिनती, स्ट्रिंग लंबाई/व्हाइटस्पेस, संदिग्ध अनुपस्थित-मान संकेत, फ़ाइल `encoding`, workspace/source hash, schema पहचान, और भारित छह-आयामी DAMA स्कोरकार्ड — और मानव-पठनीय प्रति-स्तंभ सारांश व स्कोरकार्ड प्रस्तुत करता है।

#### `data_clean({ path, rules, outputPath?, dryRun?, sheet?, ifExists? })`

`rules` को array क्रम में लागू करता है; हर नियम पिछले नियम का आउटपुट देखता है। नियम संदर्भ:

| नियम | अतिरिक्त फ़ील्ड | अर्थ |
|---|---|---|
| `dedupe` | `columns?` | जिन पंक्तियों का कुंजी-स्तंभ संयोजन पहले की पंक्ति से दोहराता है उन्हें हटाएँ (पहली रखी जाती है; छोड़ने पर सभी स्तंभ)। |
| `fill-missing` | `column`, `strategy`, `value?` | अनुपस्थित सेल भरें: `constant` (`value` आवश्यक), `mean`/`median` (संख्यात्मक स्तंभ), `forward` (पिछला गैर-अनुपस्थित मान)। |
| `coerce-type` | `column`, `to` | `number`/`date` (ISO)/`boolean` में बदलें; विफलताएँ अनुपस्थित बनती हैं और लॉग में गिनी जाती हैं। |
| `normalize-unit` | `column`, `factors` | इकाई प्रत्यय हटाकर गुणक लगाएँ (`{"万": 10000, "亿": 100000000}`); सादे संख्यात्मक भी बदलते हैं। |
| `trim` | `columns?` | स्ट्रिंग सेल के आगे-पीछे के व्हाइटस्पेस हटाएँ (छोड़ने पर सभी स्तंभ)। |
| `map-values` | `column`, `map`, `else?` | सटीक मिलान मैपिंग; बिना मैप वाले मान रहते हैं (`keep`, डिफ़ॉल्ट) या `missing` बन जाते हैं। |

इकाई मैप सादा प्रत्यय-से-गुणक ऑब्जेक्ट है — fixture का उदाहरण:

```json
{"万": 10000, "亿": 100000000}
```

मूल फ़ाइल **कभी** अधिलेखित नहीं होती। `outputPath` देने पर साफ़ डेटासेट वहाँ लिखा जाता है (वर्कस्पेस-सीमित, एक्सटेंशन से प्रारूप, वैकल्पिक रूप से `.gz`; Office आउटपुट अस्वीकार्य); बिना उसके रन केवल पूर्वावलोकन है। मौजूदा आउटपुट केवल `ifExists: "fail"` पर विफल होते हैं; डिफ़ॉल्ट परमाणु अधिलेखन है और परिणाम `replaced` रिपोर्ट करता है। `dryRun: true` पर कोई फ़ाइल नहीं लिखी जाती और कुछ सहेजा नहीं जाता — परिणाम प्रति-स्तंभ क्लीनिंग योजना और अपेक्षित `contract`/`diffPreview` लौटाता है। परिणाम में डिलीवरी-पूर्व `contract` सारांश, source/output hashes, और स्टोरेज डोमेन में सहेजी `clean-diff` पहले/बाद प्रोफ़ाइल रिपोर्ट भी होती है। boolean coercion वास्तविक boolean बनाता है, और प्रति-नियम affected-row गिनती केवल वास्तव में बदले सेल गिनती है।

#### `data_report({ key?, kind?, format?, workspace?, dataset?, since?, limit?, offset?, order?, includeReports?, outputPath? })`

स्टोरेज डोमेन से सहेजी रिपोर्ट पढ़ता है। `key` (पहले के रन द्वारा लौटाई सटीक `reportKey`) देकर एक रिपोर्ट लें, या `kind` (`profile`/`clean`/`clean-diff`/`verify`/`citations`) देकर रिपोर्ट सूचीबद्ध करें; `key`/`kind` में से ठीक एक आवश्यक है। सूची में workspace/dataset फ़िल्टर, ISO `since`, `order` (`asc`/`desc`), और `limit`/`offset` स्वीकार्य हैं; विकृत keys/queries स्पष्ट विफल होते हैं। `format: html` (`key` के साथ) profile, clean, verify या citations रिपोर्ट को स्व-निहित ऑफ़लाइन HTML दस्तावेज़ के रूप में प्रस्तुत करता है — इनलाइन CSS/JS, कोई बाहरी अनुरोध नहीं, स्कोरकार्ड, साक्ष्य तालिकाएँ और schema जाँचें। `outputPath` के साथ HTML वर्कस्पेस में परमाणु रूप से लिखा जाता है और `htmlPath`/`htmlBytes` लौटता है; बिना उसके दस्तावेज़ inline लौटता है। क्रॉस-रिपोर्ट schema/share comparison `ctx.dataQuality.compareReports` और `/data-quality diff` से होता है।

#### `data_verify({ path, rules?, expectations?, schema?, schemaPath?, sheet? })`

सत्यापन नियमों का मूल्यांकन करता है। नियम संदर्भ:

| नियम | अतिरिक्त फ़ील्ड | अर्थ |
|---|---|---|
| `not-null` | `column` | अनुपस्थित सेल (null/खाली/केवल स्पेस) विफल। |
| `unique` | `columns` | जिस पंक्ति का कुंजी संयोजन दोहराता है वह विफल (अनुपस्थित मान भाग लेते हैं)। |
| `range` | `column`, `min?`, `max?` | अनुपस्थित/अपार्सनीय सेल और समावेशी सीमा के बाहर के मान विफल (कम से कम एक सीमा आवश्यक)। |
| `regex` | `column`, `pattern`, `flags?` | अनुपस्थित या बिना मेल वाले सेल विफल (सीमित JS regex; असुरक्षित नेस्टेड quantifiers अस्वीकृत)। |
| `enum` | `column`, `values` | जिन सेल का ट्रिम किया हुआ टेक्स्ट सूची में नहीं है वे विफल। |
| `cross-column` | `left`, `op`, `rightColumn?`, `value?` | प्रति-पंक्ति तुलना: दोनों पक्ष संख्यात्मक पार्स हों तो संख्यात्मक, तिथियाँ epoch के रूप में, स्ट्रिंग केवल `==`/`!=` के लिए (`rightColumn`/`value` में से ठीक एक)। |
| `freshness` | `column`, `maxAgeDays`, `asOf?` | `asOf` (डिफ़ॉल्ट: अब) से `maxAgeDays` दिन से पुरानी तिथियाँ विफल; अपार्सनीय/अनुपस्थित विफल। |

`expectations` निर्धारणात्मक मीट्रिक को अपेक्षित मानों से मिलाता है: `rowCount`, `columnCount`, `columnSum`, `columnMean`, `uniqueCount`, `nullCount`, `missingRate`, `duplicateRate`, `distinctCount`, और `schemaConformance` (प्रत्येक के साथ `column` जहाँ स्तंभ है, साथ में `expected` और वैकल्पिक `tolerance` ∈ [0, 1] या `<=`/`>=`/`<`/`>` comparator)। हर अपेक्षा `passed` के साथ `actual`/`expected`/`tolerance` देती है; असंगति सामान्य `passed: false` निर्णय है, कभी टूल त्रुटि नहीं। `tolerance` केवल समानता पर लागू होता है; अमान्य मीट्रिक, अनुपस्थित स्तंभ और सीमा-बाहर tolerance स्पष्ट विफल होते हैं। `schema`/`schemaPath` अनुबंध प्रति-पंक्ति जाँचा जाता है और प्रति-जाँच साक्ष्य के साथ रिपोर्ट होता है; schema दिए जाने पर नियम छोड़े जा सकते हैं।

कोई भी अनुपस्थित सेल उसे पढ़ने वाले हर नियम को विफल करती है। साक्ष्य प्रति-नियम `evidenceRowLimit` असफल पंक्तियों तक सीमित है।

#### `ctx.dataQuality` (अन्य प्लगिनों के लिए)

```ts
const result = await ctx.dataQuality.verifyCitations({
  dataset: 'holdings.csv',          // workspaceRoot के सापेक्ष हल होता है
  citations: [
    { id: 'c1', path: 'rows[3].nav', value: 1.234, tolerance: 0.01 },
    { id: 'c2', path: 'summary.annualReturn', value: '12.34%' },
  ],
})
// result.results[i] = { id, status: 'verified' | 'mismatch' | 'not-found' | 'unverifiable', actual?, note? }
```

लोकेटर डेटासेट दस्तावेज़ पर चलते हैं: CSV/TSV `{ columns, rows }` के रूप में लोड होते हैं (इसलिए `rows[3].nav` हल होता है), JSON पार्स किया हुआ मान है, JSONL पार्स की गई पंक्तियों का array। संख्याएँ सापेक्ष सहिष्णुता से तुलना करती हैं (`|a-b| <= tolerance * max(|a|, |b|)`); संख्यात्मक रूप से पार्स होने वाला CSV स्ट्रिंग सेल संख्या के रूप में तुलना करता है; स्ट्रिंग सटीक तुलना करते हैं; अतुलनीय प्रकार जोड़े `unverifiable` हैं। `verifyCitationsIn(workspace, request, { sheet? })` सेवा `workspaceRoot` के बजाय स्पष्ट वर्कस्पेस के सापेक्ष हल करता है। सेवा profile/clean/verify क्रियाएँ (वही implementations जो टूल कॉल करते हैं), `listReports`/`getReport`, `renderReportHtml`/`exportReportHtml`, और `compareReports` भी देती है।

### उदाहरण

![dsh-data-quality का इलस्ट्रेटिव टर्मिनल-आउटपुट रेंडर](https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-demo.gif)

*इलस्ट्रेटिव मॉकअप: इस रिपॉज़िटरी में असली कमांड आउटपुट से रेंडर किए गए एनिमेटेड फ़्रेम (स्क्रीनशॉट नहीं)।*

ये वास्तविक प्रवेश बिंदु हैं; इंस्टॉल के बाद एक चलाएँ।

**विस्तृत उदाहरण** — कमांड `data_profile`, इनपुट:

```sh
data_profile({ path: "dirty-fund-holdings.csv" })
```

आउटपुट:

```text
Profile of dirty-fund-holdings.csv: 10 rows x 6 columns
Duplicate rows: 1 (10.0%); sample row indexes: 8
- nav: mixed; missing 1 (10.0%); unique 7; note: mixed types among 9 present values: 8 numeric, 1 string
Scorecard (overall 93.2%, weighted 93.2%):
```

*स्रोत `README.md:147-149; test/profile.spec.ts:130-132; test/loader.spec.ts:98-99; src/profile.ts:311-315`*

**विफलता शाखा** — इनपुट:

```text
{"path":"dirty-fund-holdings.csv","rules":[{"rule":"dedupe","columns":["nope"]}]}
```

आउटपुट:

```text
isError=true; error.message=rule 0: unknown column "nope" (columns: fund_code, fund_name, nav, nav_date, holding_value, currency)
```

*स्रोत `plugins/dsh-data-quality/src/clean.ts:66-68; plugins/dsh-data-quality/fixtures/dirty-fund-holdings.csv; exercised through plugins/dsh-data-quality/test/harness.ts`*

**संक्षिप्त उदाहरण**: `data_clean` · `data_verify`

## मापे गए आँकड़े

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-dark.webp">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-data-quality/main/docs/assets/dsh-data-quality-evidence-en-light.webp" width="100%" alt="dsh-data-quality छह-आयामी DAMA स्कोरकार्ड बार चार्ट: completeness 96.7%, uniqueness 90.0%, validity 91.4%, consistency 87.9%, timeliness 100.0%; accuracy अनिर्धारित">
</picture>

रेपो के अपने fixture `fixtures/dirty-fund-holdings.csv` (10 पंक्तियाँ x 6 स्तंभ) पर मापा गया: completeness 96.7% · uniqueness 90.0% · validity 91.4% · consistency 87.9% · timeliness 100.0%, भारित कुल 93.2%; छठा आयाम accuracy बिना घोषित schema के undetermined रिपोर्ट होता है (`industryPreset` या inline/file तालिका schema के साथ निर्धारणीय होता है)। यह सटीकता का बेंचमार्क नहीं है — यह उसी गंदे डेटा पर एक निर्धारणात्मक, पुनर्गणनीय रीडिंग है। डेटा `docs/assets/dsh-data-quality-evidence.png` में दर्ज मापे गए रन से है (रेपो का अपना इंजन, अपना ही fixture, generatedAt 2026-10-09 UTC) और `node scripts/loader-runner.mjs` से दोबारा बनाया जा सकता है (API कुंजी आवश्यक नहीं)।

## कॉन्फ़िगरेशन

सभी कुंजियाँ वैकल्पिक हैं (डिफ़ॉल्ट दिखाए गए); अमान्य मान लोड पर स्पष्ट रूप से विफल होते हैं। हर कुंजी `cordis.yml` से बदली जा सकती है (bundle में वही डिफ़ॉल्ट वाली `cordis.patch.yml` आती है)। id-आधारित ओवरराइड पूरी पंक्ति बदल देता है — जो भी कुंजियाँ चाहिए, सब दोहराएँ।

सर्वाधिक उपयोग होने वाली कुंजियाँ:

| कुंजी | डिफ़ॉल्ट | अर्थ |
|---|---|---|
| `enabled` | `true` | मास्टर स्विच; `false` पर कुछ भी माउंट नहीं होता। |
| `maxRows` | `200000` | प्रति लोड कठोर पंक्ति सीमा; बड़े इनपुट स्पष्ट रूप से अस्वीकृत (टूल का `sample` पैरामीटर उपयोग करें)। |
| `maxFileSizeMB` | `64` | प्रति लोड कठोर फ़ाइल-आकार सीमा (MiB)। |
| `evidenceRowLimit` | `20` | एक परिणाम में असफल-पंक्ति साक्ष्य (verify) और पूर्वावलोकन पंक्तियों (clean) की सीमा। |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | डेटासेट के रूप में स्वीकार्य एक्सटेंशन; `.gz` डीकंप्रेस होता है और Office प्रारूपों के लिए वैकल्पिक `officeKit` ब्रिज आवश्यक है। |
| `workspaceRoot` | `""` | सेवा-स्तरीय कॉल (जैसे `verifyCitations`) के लिए निरपेक्ष मूल जिनके पास सत्र वर्कस्पेस नहीं होता; खाली = harness प्रक्रिया का लॉन्च डायरेक्टरी। टूल कॉल हमेशा सत्र वर्कस्पेस का cwd उपयोग करते हैं। |
| `storeReports` | `true` | रन रिपोर्ट `data_quality` स्टोरेज डोमेन में सहेजें और `reportKey` लौटाएँ। |

<details>
<summary>पूरी कॉन्फ़िगरेशन तालिका (11 कुंजियाँ)</summary>

| कुंजी | डिफ़ॉल्ट | अर्थ |
|---|---|---|
| `enabled` | `true` | मास्टर स्विच; `false` पर कुछ भी माउंट नहीं होता। |
| `maxRows` | `200000` | प्रति लोड कठोर पंक्ति सीमा; बड़े इनपुट स्पष्ट रूप से अस्वीकृत (टूल का `sample` पैरामीटर उपयोग करें)। |
| `maxFileSizeMB` | `64` | प्रति लोड कठोर फ़ाइल-आकार सीमा (MiB)। |
| `defaultTolerance` | `1e-9` | जब उद्धरण `tolerance` न दे तो संख्यात्मक तुलना के लिए डिफ़ॉल्ट सापेक्ष सहिष्णुता। |
| `evidenceRowLimit` | `20` | एक परिणाम में असफल-पंक्ति साक्ष्य (verify) और पूर्वावलोकन पंक्तियों (clean) की सीमा। |
| `allowedExtensions` | `['.csv', '.tsv', '.json', '.jsonl', '.csv.gz', '.tsv.gz', '.json.gz', '.jsonl.gz', '.xlsx', '.xls', '.ods']` | डेटासेट के रूप में स्वीकार्य एक्सटेंशन; `.gz` डीकंप्रेस होता है और Office प्रारूपों के लिए वैकल्पिक `officeKit` ब्रिज आवश्यक है। |
| `workspaceRoot` | `""` | सेवा-स्तरीय कॉल (जैसे `verifyCitations`) के लिए निरपेक्ष मूल जिनके पास सत्र वर्कस्पेस नहीं होता; खाली = harness प्रक्रिया का लॉन्च डायरेक्टरी। टूल कॉल हमेशा सत्र वर्कस्पेस का cwd उपयोग करते हैं। |
| `storeReports` | `true` | रन रिपोर्ट `data_quality` स्टोरेज डोमेन में सहेजें और `reportKey` लौटाएँ। |
| `scorecardWeights` | सब 1 (समान) | स्कोरकार्ड के भारित कुल के लिए प्रति-आयाम भार (completeness/uniqueness/validity/consistency/timeliness/accuracy); हर भार गैर-ऋणात्मक संख्या होनी चाहिए। |
| `maxReportsPerKind` | `0` | प्रति प्रकार अधिकतम इतनी सहेजी रिपोर्ट रखें (सबसे पुरानी पहले हटें); `0` retention बंद करता है। |
| `timelinessMaxAgeDays` | `0` | इससे अधिक दिन पुरानी तिथि सेल स्कोरकार्ड में असामयिक गिनी जाती हैं; `0` केवल भविष्य-दिनांक वाले सेल चिह्नित करता है। |

</details>

प्रोफ़ाइल patch में ओवरराइड का उदाहरण:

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
<summary>डेटा कहाँ रहता है? क्या वह मशीन से बाहर जा सकता है?</summary>

यह वर्कस्पेस की डेटासेट फ़ाइलें पढ़ता है (केवल अनुमत एक्सटेंशन) और लिखता है: जब स्पष्ट `outputPath` दिए जाएँ तो `data_clean` का आउटपुट फ़ाइल और वैकल्पिक रिपोर्ट HTML (वर्कस्पेस-सीमित; इनपुट फ़ाइल कभी अधिलेखित नहीं), और harness डेटा डायरेक्टरी के अंतर्गत `data_quality` स्टोरेज डोमेन की रिपोर्ट। **कोई नेटवर्क नहीं और कोई क्रेडेंशियल नहीं**; सारा पार्सिंग और सांख्यिकी प्रक्रिया-में TypeScript है। Office वर्कबुक तब होस्ट के वैकल्पिक OfficeKit एकीकरण द्वारा परिवर्तित होती हैं जब वह माउंट हो, इसलिए उनका रूपांतरण इंजन उस होस्ट सेवा का हिस्सा है। रिपोर्ट में आपके डेटासेट के नमूना सेल मान हो सकते हैं (`evidenceRowLimit` और डिस्प्ले ट्रंकेशन से सीमित); सत्र लॉग सामान्य रूप से टूल तर्क और परिणाम रिकॉर्ड करता है। वैकल्पिक Web क्लाइंट कार्ड केवल `tool/result.meta` पढ़ते हैं और होस्ट I/O नहीं करते।

</details>

<details>
<summary>बिना स्टोरेज स्टैक वाले प्रोफ़ाइल या सत्र-ईवेंट रहित होस्ट पर क्या होता है?</summary>

प्लगिन `tools` और `storageDomain` को कठोरता से inject करता है: आधिकारिक प्रोफ़ाइल (web/headless/sdk/acp) `dsh-base` के माध्यम से स्टोरेज स्टैक (`dsh-storage` + `dsh-storage-json` + `dsh-storage-domain`) पहले से जोड़ते हैं, इसलिए नंगे प्रोफ़ाइल को उसे स्वयं जोड़ना होगा, वरना प्लगिन माउंट नहीं होगा। सत्र ईवेंट अनुकूली हैं: जब होस्ट `data-quality/*` शब्दावली नहीं जानता और `Session.append` `ignorable` चिह्न नहीं लगा सकता, तब append छोड़ दिया जाता है (सत्र लॉग कभी नष्ट नहीं होता) और `data_quality` स्टोरेज-डोमेन रिपोर्ट ही टिकाऊ प्रति रहती है।

</details>

<details>
<summary>क्या यह अन्य प्लगिनों से सेवा कुंजी, टूल नाम या slot के लिए टकराता है?</summary>

नहीं। यह कोई waterfall listener पंजीकृत नहीं करता, एक नेमस्पेस्ड सेवा कुंजी (`dataQuality`) प्रकाशित करता है, चारों टूल नाम `data_` उपसर्ग के साथ हैं, और कोई `webServer` उपसर्ग या global रजिस्टर नहीं करता; bundle patch केवल अपनी पंक्ति `insert` करता है। वैकल्पिक Web क्लाइंट अपने चार `tool.call.toolview` प्रविष्टियाँ (अपने टूल नामों से keyed) और एक `data-quality` locale नेमस्पेस जोड़ता है; host-only प्रोफ़ाइल उसे लोड ही नहीं करती। बिंदु-दर-बिंदु तर्क «अन्य DSH प्लगइनों के साथ इंटरऑपरेबिलिटी» में है।

</details>

<details>
<summary>प्रदर्शन पर कितना खर्च है? बड़ी फ़ाइलों का क्या?</summary>

पार्सिंग और सांख्यिकी शून्य-निर्भरता वाली प्रक्रिया-में TypeScript है: कोई अनुमान नहीं, कोई नेटवर्क नहीं, कोई मॉडल कॉल नहीं, इसलिए सामान्य CSV की लागत एक फ़ाइल पढ़ना और एक रैखिक स्कैन है। सीमाएँ कठोर हैं: `maxRows` (डिफ़ॉल्ट 200000) और `maxFileSizeMB` (डिफ़ॉल्ट 64) बड़े इनपुट को स्पष्ट रूप से अस्वीकार करते हैं, `data_profile` का `sample` पैरामीटर निर्धारणात्मक व्यवस्थित प्रतिचयन देता है, और abort सिग्नल लंबे लोड बीच में रोक देते हैं।

</details>

<details>
<summary>क्या मॉडल गणना में गलती कर सकता है?</summary>

नहीं — यहाँ मॉडल अंकगणित नहीं करता। पंक्ति गिनती, अनुपस्थिति दर, क्वांटाइल, IQR आउटलायर, डुप्लिकेट दर, स्कोरकार्ड और सत्यापन निर्णय सब निर्धारणात्मक फ़ंक्शन देते हैं; एक ही इनपुट, एक ही आउटपुट, और एकमात्र घड़ी वह है जो `freshness` डिफ़ॉल्ट और रिपोर्ट टाइमस्टैम्प के लिए inject होती है। मॉडल टूल और नियम चुनता है, और परिणाम बताता है।

</details>

## सुरक्षा सीमाएँ

- **पथ सीमन** — डेटासेट, schema और आउटपुट पथ सत्र वर्कस्पेस के भीतर हल होने चाहिए (`verifyCitations` `workspaceRoot` और `verifyCitationsIn` स्पष्ट वर्कस्पेस उपयोग करता है); `..` एस्केप और मूल के बाहर के निरपेक्ष पथ अस्वीकृत, तुलना से पहले दोनों पक्ष सामान्यीकृत (Windows स्लैश-सुरक्षित), और मूल व लक्ष्य की `realpath` से दोबारा जाँच होती है ताकि पहले से रखा गया सिंबॉलिक लिंक वर्कस्पेस के बाहर पढ़ या लिख न सके।
- **फ़ॉर्मूला निष्क्रियकरण** — `data_clean` CSV/TSV लिखते समय `=`/`+`/`-`/`@`, टैब, CR या LF से शुरू होने वाली स्ट्रिंग सेल (हेडर सहित) के आगे `'` लगाता है ताकि Excel/WPS उन्हें न चलाए (CWE-1236); संख्याएँ, बूलियन और `-1.5` जैसा सादा संख्यात्मक टेक्स्ट अपरिवर्तित रहते हैं।
- **सीमित कार्य** — `maxRows` / `maxFileSizeMB` गार्ड बड़े इनपुट को स्पष्ट रूप से अस्वीकार करते हैं; abort सिग्नल लंबे लोड बीच में रोक देते हैं।
- **कोई इनपुट अधिलेखन नहीं / परमाणु आउटपुट** — `data_clean` इनपुट पथ के बराबर `outputPath` अस्वीकार करता है। अन्य मौजूदा आउटपुट फ़ाइलें केवल तब परमाणु रूप से बदली जाती हैं जब कॉलर स्पष्ट आउटपुट पथ दे; `ifExists: "fail"` तब अस्वीकार करता है। लिखाई वैकल्पिक `ctx.fs` provider के माध्यम से सत्र की हल की गई sandbox policy के साथ (read-only सत्र अस्वीकृत) होती है, लिखने से पहले होस्ट का `fs/write-intent` गेट dispatch करती है, सफलता पर `fs/observed` emit करती है, या स्थानीय temp-file + rename fallback का उपयोग करती है; यह वर्कस्पेस तक सीमित रहती है।
- **सीमित regex** — उपयोगकर्ता-आपूर्ति नियम/schema पैटर्न की लंबाई सीमित है और `(a+)+$` जैसे नेस्टेड quantifiers मूल्यांकन से पहले अस्वीकृत होते हैं।
- **निर्धारणात्मक गणना** — एक ही इनपुट, एक ही आउटपुट; एकमात्र घड़ी वह है जो `freshness` डिफ़ॉल्ट और रिपोर्ट टाइमस्टैम्प के लिए inject होती है।
- **पंजीकरण ही effect है** — टूल पंजीकरण और स्टोरेज-डोमेन बंद होना Cordis effect हैं, रोकने/हॉट-रीलोड पर हट जाते हैं।

## अनुमतियाँ और डेटा

- **पढ़ता है** वर्कस्पेस की डेटासेट फ़ाइलें (केवल अनुमत एक्सटेंशन), साथ में स्पष्ट रूप से नामित वर्कस्पेस schema/HTML-निर्यात लक्ष्य।
- **लिखता है** केवल: `data_clean` का आउटपुट फ़ाइल और वैकल्पिक `data_report` HTML फ़ाइल (स्पष्ट `outputPath`, वर्कस्पेस-सीमित, कभी इनपुट नहीं), और harness डेटा डायरेक्टरी के अंतर्गत `data_quality` स्टोरेज डोमेन की रिपोर्ट।
- **कोई नेटवर्क नहीं, कोई क्रेडेंशियल नहीं** — सारा पार्सिंग और सांख्यिकी प्रक्रिया-में TypeScript है। Office रूपांतरण होस्ट के वैकल्पिक `officeKit` को सौंपा जाता है; उसके बिना Office एक्सटेंशन अस्वीकृत होते हैं।
- रिपोर्ट में आपके डेटासेट के नमूना सेल मान हो सकते हैं (`evidenceRowLimit` और डिस्प्ले ट्रंकेशन से सीमित); सत्र लॉग सामान्य रूप से टूल तर्क और परिणाम रिकॉर्ड करता है।

## ज्ञात सीमाएँ

- **सत्र ईवेंट अनुकूली हैं।** प्रकाशित `0.3.0-rc.4` लाइन पर एक बाहरी प्लगिन अभी भी नया सत्र-ईवेंट शब्दावली पंजीकृत नहीं कर सकता या अज्ञात ईवेंट पर `ignorable` चिह्न नहीं लगा सकता, इसलिए `data-quality/*` जोड़ने से अपठनीय restore का जोखिम है। इसलिए प्लगिन केवल तब जोड़ता है जब होस्ट शब्दावली जानता हो या सुरक्षित `ignorable` append फ़्लैग समर्थित हो; वर्तमान लाइन पर स्टोरेज-डोमेन रिपोर्ट ही टिकाऊ रिकॉर्ड है।
- **केवल स्थानीय निष्पादन।** चारों टूल होस्ट वर्कस्पेस और फ़ाइलसिस्टम पढ़ते/लिखते हैं; इस पास में गैर-स्थानीय execution host वाला सत्र समर्थित नहीं है।
- **वैकल्पिक एकीकरण स्पष्ट रूप से degrade होते हैं।** `ctx.officeKit` के बिना Office इनपुट `OFFICE_UNAVAILABLE` से विफल होते हैं; `ctx.workingDirectory`, `ctx.fs`, `ctx.sandboxPolicy`, `ctx.commands` या `ctx.skills` के बिना संबंधित सुविधा छोड़ दी जाती है, अपरिवर्तनीय सत्र cwd उपयोग होता है, या स्थानीय fallback writer उपयोग होता है। Web कार्ड एक सारांश projection हैं; पूरा साक्ष्य टूल टेक्स्ट और ऑफ़लाइन HTML में रहता है।
- **Office निष्ठा** इंस्टॉल किए गए OfficeKit/LibreOffice रूपांतरण (formula/date-system/hidden-sheet semantics) का पालन करती है। प्लगिन ब्रिज से लौटी CSV को सत्यापित और प्रोफ़ाइल करता है।
- **CSV बोली** — कॉमा/टैब, RFC-4180 उद्धरण, हेडर पंक्ति अनिवार्य, खाली पंक्तियाँ छोड़ी जाती हैं; कोई डिलिमिटर स्वतः-पहचान नहीं, कोई टिप्पणी पंक्ति नहीं; फ़ाइल के अंत में बिना बंद किया उद्धरण स्पष्ट विफलता देता है; लिखते समय ऊपर बताया फ़ॉर्मूला निष्क्रियकरण लागू होता है।
- **एनकोडिंग** — केवल UTF-8 (वैकल्पिक BOM) और GBK/GB18030 स्वीकार्य हैं; GBK को UTF-8 में ट्रांसकोड किया जाता है और `encoding.sourceEncoding: "gbk"` के रूप में रिपोर्ट किया जाता है; UTF-16, Big5 और अन्य एनकोडिंग आउटपुट में U+FFFD प्रतिस्थापन अक्षर लिखने के बजाय स्पष्ट रूप से विफल होती हैं।
- **प्रकार पार्सिंग सख़्त है** — संख्याओं में हज़ार विभाजक नहीं; तिथियाँ `YYYY-MM-DD` / `YYYY/MM/DD` / ISO-जैसी datetimes (UTC); बूलियन `true/false/yes/no/1/0`। बाकी सब `string`/`mixed` के रूप में प्रोफ़ाइल होता है — यदि आशय हो तो `coerce-type` से साफ़ करें।
- **JSON टूल्स के लिए सारणीबद्ध होना चाहिए** (फ़्लैट ऑब्जेक्ट का array); `verifyCitations` मनमाने JSON दस्तावेज़ों पर चलता है।
- **कोई ML विसंगति पहचान नहीं, कोई PII मास्किंग नहीं, कोई डेटाबेस नहीं, कोई SQL नहीं** — केवल नियम-आधारित संदेह टिप्पणियाँ।

## अन्य DSH प्लगइनों के साथ इंटरऑपरेबिलिटी

इस रेपो द्वारा घोषित होस्ट कॉरिडोर (`>=0.2.2-0 <0.4.0-0`) और `dsh-plugin-guide` के प्लगिन अनुबंध के विरुद्ध सत्यापित।

यह प्लगिन अन्य प्लगिनों में **हस्तक्षेप नहीं** करता:

- **कोई listener प्रतिस्पर्धा नहीं।** यह कोई waterfall listener पंजिका नहीं करता (न `agent/pre-step`, न `tools/post-execute`), इसलिए किसी अन्य प्लगिन की श्रृंखला को न भूखा मार सकता है, न शॉर्ट-सर्किट।
- **नेमस्पेस्ड सेवा कुंजी।** यह ठीक एक सेवा कुंजी `dataQuality` प्रकाशित करता है और कोई अंतर्निहित या तीसरे पक्ष की कुंजी नहीं लेता; उपभोक्ता `inject = ['dataQuality']` से निर्भरता घोषित करते हैं।
- **टूल नाम में कोई टकराव नहीं।** चारों नाम `data_profile` / `data_clean` / `data_verify` / `data_report` में `data_` उपसर्ग है और कोई भी अंतर्निहित या अन्य प्लगिन का नंगा नाम नहीं लेते।
- **HTTP रूट में कोई टकराव नहीं; वैकल्पिक UI कुंजियाँ नेमस्पेस्ड हैं।** वैकल्पिक Web क्लाइंट चार `tool.call.toolview` कुंजियाँ (`data_profile`/`data_clean`/`data_verify`/`data_report`) पंजीकृत करता है और कोई `webServer` उपसर्ग नहीं; host-only संयोजन कोई क्लाइंट आधा लोड नहीं करते।
- **patch परत में कोई टकराव नहीं।** bundle patch केवल अपनी पंक्ति `insert` करता है; किसी अंतर्निहित पंक्ति का `config` कभी नहीं बदलता।
- **स्टोरेज डोमेन अलगाव।** केवल अपना `data_quality` डोमेन (JSON बैकएंड) लिखता है, अन्य प्लगिनों के डोमेन को नहीं छूता।
- **कोई ग्लोबल रूपांतरण नहीं।** प्रोटोटाइप नहीं बदलता, `process.env` नहीं लिखता, वैश्विक fetch dispatcher नहीं बदलता; कोई नेटवर्क अनुरोध नहीं और कोई प्लगिन-स्वामित्व वाली उपप्रक्रिया नहीं (वैकल्पिक Office रूपांतरण होस्ट की OfficeKit सेवा के माध्यम से चलता है)।

स्थिर साक्ष्य: इस रेपो का ऐतिहासिक `dsh-plugin-doctor` सत्यापन बैज ([रिपोर्ट](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章))।

## संगतता

| सतह | स्थिति |
|---|---|
| Harness | वर्तमान `engines.dsh >=0.2.2-0 <0.4.0-0`; DSH peer रेंज `0.1.x`, `0.2.x` और `0.3.x` को कवर करती है (`0.4` ऊपरी सीमा से अस्वीकृत; सटीक रेंज `docs/compatibility.md` में); DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18) पर सत्यापित: तीन typecheck रूलर, पूरी टेस्ट सूट, बिल्ड और आर्टिफ़ैक्ट सत्यापन सफल। इस लाइन पर एक बाहरी प्लगिन अभी भी अज्ञात सत्र ईवेंट को सुरक्षित रूप से ignorable नहीं बना सकता, इसलिए अनुकूली append गेट अब भी छोड़ता है और storage-domain रिपोर्ट ही टिकाऊ प्रति रहती है। |
| Node | `^24.22.3 \|\| >=26.13.1` |
| पैकेज मैनेजर | `pnpm@11.7.0` |
| प्लेटफ़ॉर्म | Windows / macOS / Linux (होस्ट प्लगिन; Web प्रोफ़ाइल में वैकल्पिक Web क्लाइंट कार्ड) |
| मॉडल | टेक्स्ट मॉडल पूरी तरह समर्थित; कोई अतिरिक्त मॉडल क्षमता आवश्यक नहीं |

## इकोसिस्टम और गुणवत्ता

- [Gitee मिरर](https://gitee.com/perrylink/dsh-data-quality) (सिंक मिरर; GitHub ही मानक है)
- [dshfind प्लगिन पेज](https://dshfind.com/plugins/PerryLink/dsh-data-quality) (इंस्टॉल और रैंकिंग)
- [OpenSSF Scorecard रिपोर्ट](https://securityscorecards.dev/viewer/?uri=github.com/PerryLink/dsh-data-quality) ([.github/workflows/scorecard.yml](.github/workflows/scorecard.yml) से संचालित)
- [dsh-plugin-doctor सत्यापन बैज](https://github.com/PerryLink/dsh-plugin-doctor#verified-徽章) (ऐतिहासिक)
- [DSH Market](https://dsh.market/) (सूचीबद्ध)
- **1024 स्टोर चैनल**: एक बार `npm i -g dsh1024`, फिर `dsh1024 plugin --profile web add dsh-data-quality` ([deepseek1024.com](https://deepseek1024.com) इंस्टॉल रैंकिंग में गिना जाता है)
- [इकोसिस्टम नॉलेज बेस](https://perrylink.github.io/dsh-plugin-guide/): मापे गए आँकड़े, मार्केटिंग नहीं — डेवलपमेंट गाइड · चयन डेटा · रखरखाव मानदंड

## डेवलपमेंट

```sh
pnpm install                                                     # node ^24.22.3 || >=26.13.1
pnpm run typecheck && pnpm run typecheck:ci && pnpm run typecheck:checkout
pnpm test                                                        # vitest
pnpm run build                                                   # tsdown आउटपुट + d.ts सुधार
pnpm run verify:self-contained && pnpm run verify:artifacts     # निर्भरता spec + प्रकाशित फ़ाइलें
node scripts/check-readme-sync.mjs                               # पाँच-भाषा README सुसंगति
pnpm pack
```

- टेस्ट vitest का उपयोग करते हैं: इंटीग्रेशन फ़्लो वास्तविक `Context`/`Session`/`ToolRuntime`/स्टोरेज-डोमेन सेवाओं पर चलते हैं, शुद्ध इंजन spec और छोटे stand-in वैकल्पिक OfficeKit ब्रिज व स्थानीय fallback writer को कवर करते हैं; हर क्लीन/सत्यापन नियम के सकारात्मक और नकारात्मक मामले हैं और `verifyCitations` चारों स्थितियाँ कवर करता है।
- `scripts/loader-runner.mjs` वास्तविक Loader संयोजन शुरू करता है और बिना API कुंजी `fixtures/` पर प्रोफ़ाइल → क्लीन → सत्यापन श्रृंखला चलाता है।
- रिलीज़: `node scripts/release.mjs <x.y.z>` (कभी push नहीं; tag `release.yml` को ट्रिगर करता है)।
- README की छवियाँ [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python + Pillow) से प्रोग्रामेटिक रूप से बनती हैं: हल्का/गहरा webp hero (छह-अक्षीय DAMA रडार), हाथ से लिखा दो-स्किन SVG संरचना चित्र और मापे गए चार्ट के लिए हल्का/गहरा webp; दोबारा चलाया जा सकता है।

README का hero एक **ऐतिहासिक वास्तविक टूल-परिणाम कार्ड स्क्रीनशॉट** है, <code>docs/assets/dsh-data-quality-tool-card-2026-12-13.png</code>: सत्र fixture टूल के वास्तविक आउटपुट से <code>make-session.mjs</code> द्वारा बनाया गया, शिप किए गए v4 रीडर से सत्यापित, अलग <code>DSH_HOME</code> में DSH <code>dsh-v0.3.0-rc.1</code> Web UI द्वारा रेंडर और Playwright से 1440×900 पर कैप्चर किया गया (2026-12-13; कैप्चर पाइपलाइन: <a href="https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md"><code>00-live/fleet-2026-12-13/assets/toolview-capture/README.md</code></a>)। निर्मित इनपुट का आधार <code>capture.json</code> के <code>input_constructed</code>/<code>input_construction</code> फ़ील्ड में दर्ज है; पुराने प्रोग्रामेटिक hero, फ़्लो डायग्राम और डेमो चित्र बाहरी लिंक के लिए <code>docs/assets/</code> में बने रहते हैं। यह कैप्चर वैकल्पिक कस्टम Web कार्ड से पहले का है; क्लाइंट पंजीकरण और कार्ड मेटाडेटा टेस्ट सूट और बिल्ड आर्टिफ़ैक्ट जाँच में शामिल हैं।


Topics: `dsh`, `dsh-plugin`, `deepseek-harness`, `cordis`, `data-quality`, `data-cleaning`, `data-profiling`, `data-verification`

## परिवार और आभार

यह परियोजना [PerryLink](https://github.com/PerryLink) की DeepSeek Harness प्लगिन परिवार का हिस्सा है (सभी Apache-2.0)। अगर यह उपयोगी लगे, तो **एक स्टार दें** — इससे कोई सुविधा अनलॉक नहीं होती, पर अगला व्यक्ति इसे खोज में आसानी से पा लेता है।

- [@PerryLink](https://github.com/PerryLink) — रखरखाव और रिलीज़ (`0.1.2`/`0.1.3`), peer-निर्भरता अपग्रेड, npm version/downloads/CI बैज, और हाल के सुधार।
- **dsh-data-quality contributors** — प्रारंभिक scaffold, `ctx.dataQuality` सीम और जमा हुआ `verifyCitations` अनुबंध, निर्धारणात्मक डेटासेट परत और शुद्ध इंजन, `data_quality` स्टोरेज-डोमेन रिपोर्ट, वास्तविक-सेवा vitest सूट, CI/compat/release वर्कफ़्लो, और पाँच-भाषा README।

<details>
<summary>सभी प्लगइन खोलें</summary>

| प्लगइन | स्थिति |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 सेवानिवृत्त — रिपॉज़िटरी README देखें |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** |  |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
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
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 फ़्रोज़न — रेपो README देखें |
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
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 फ़्रोज़न — रिपॉज़िटरी README देखें |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 फ़्रोज़न — रेपो README देखें |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 सेवानिवृत्त — रिपॉज़िटरी README देखें |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 सेवानिवृत्त — रिपॉज़िटरी README देखें |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## लाइसेंस

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-data-quality contributors

<p align="center"><sub>Apache-2.0 · सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।</sub></p>
