# dsh-data-quality

> मॉडल से तालिकाओं पर मानसिक गणित करवाना बंद करें—वर्कस्पेस डेटा दें और ऑडिट योग्य प्रोफ़ाइल, सफ़ाई, सत्यापन, स्कीमा अनुबंध और रिपोर्ट प्राप्त करें।

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![npm](https://img.shields.io/npm/v/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-data-quality/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-data-quality/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm downloads](https://img.shields.io/npm/dm/dsh-data-quality?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-data-quality) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-data-quality?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-data-quality?ref=badge)

```sh
dsh plugin --profile web add dsh-data-quality
```

> सामुदायिक प्लगइन, DeepSeek से असंबद्ध। आधिकारिक रिपॉजिटरी: [PerryLink/dsh-data-quality](https://github.com/PerryLink/dsh-data-quality) ([Gitee mirror](https://gitee.com/perrylink/dsh-data-quality))।

![dsh-data-quality real tool result card: expanded data_profile arguments and six-dimension DAMA scorecard in DeepSeek Harness Web UI](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

*ऐतिहासिक वास्तविक कैप्चर (2026-12-13, DSH `dsh-v0.3.0-rc.1`): बंडल किए गए `fixtures/dirty-fund-holdings.csv` पर `data_profile` आउटपुट जो 10 पंक्तियाँ × 6 कॉलम, 10.0% डुप्लिकेट दर, मिश्रित-प्रकार चेतावनियाँ और 6-आयामी DAMA स्कोरकार्ड दिखाता है (पूर्णता 96.7%, विशिष्टता 90.0%, वैधता 91.4%, संगति 87.9%, समयबद्धता 100.0%, समग्र 93.2%)।*

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **18,909** (2026-08-19 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-08-19:2026-12-21/dsh-data-quality); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## परिचय

`dsh-data-quality` DeepSeek Harness के लिए एक नियतात्मक डेटा-गुणवत्ता प्लगइन है। सभी प्रोफ़ाइलिंग, डिडुप्लिकेशन, स्कीमा अनुबंध जाँच और 6-आयामी DAMA स्कोरिंग होस्ट प्रक्रिया के भीतर शुद्ध TypeScript में चलती हैं—4 समर्पित टूल्स, `/data-quality` कमांड, `data-quality-workflow` स्किल, `ctx.dataQuality` सेवा, ऑफ़लाइन HTML रिपोर्ट एक्सपोर्ट और Web टूल कार्ड्स प्रदान करते हुए।

## त्वरित शुरुआत

1. अपने लक्षित प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile web add dsh-data-quality
```

2. DSH प्रोफ़ाइल को पुनरारंभ करें।
3. `/data-quality` चलाएँ या मॉडल से वर्कस्पेस डेटासेट पर `data_profile` चलाने को कहें, फिर `data_clean`, `data_verify`, या `data_report` के साथ आगे बढ़ें।

## मुख्य क्षमताएँ

- **नियतात्मक 6-आयामी DAMA स्कोरकार्ड**: शुद्ध TypeScript में पूर्णता, विशिष्टता, वैधता, संगति, समयबद्धता और सटीकता की गणना करता है (स्कीमा अनुबंध न होने पर सटीकता को अनिर्धारित छोड़ता है)।
- **मल्टी-फ़ॉर्मेट इनजेशन**: CSV, TSV, JSON, JSONL, और `.gz` संपीड़ित फ़ाइलों का मूल समर्थन, साथ ही `ctx.officeKit` इंस्टॉल होने पर Office वर्कबुक का समर्थन।
- **उद्धरण सत्यापन और रिपोर्ट अंतर**: `ctx.dataQuality` पर `verifyCitations`, `verifyCitationsIn`, और `compareReports` उपलब्ध कराता है ताकि पाठ में उद्धृत संख्याओं को स्रोत डेटा से सत्यापित किया जा सके और सफ़ाई से पहले/बाद के लाभ ट्रैक हों।
- **ऑडिट योग्य ऑफ़लाइन रिपोर्ट और Web कार्ड्स**: `data_report` संरचित Web UI टूल कार्ड्स के साथ साक्ष्य पंक्ति नमूनों वाली स्व-निहित ऑफ़लाइन HTML रिपोर्ट बनाता है।

## यह कैसे काम करता है

![dsh-data-quality workflow: workspace files enter the pure TypeScript engine for profiling, cleaning, schema verification, and offline reporting while exposing ctx.dataQuality to peer plugins](docs/assets/dsh-data-quality-flow-v5-light.svg)

फ़ाइलों को नियतात्मक TypeScript इंजन द्वारा `workspaceRoot` और `allowedExtensions` सीमाओं के भीतर पार्स किया जाता है। प्रत्येक चिह्नित समस्या में सीमित साक्ष्य पंक्तियाँ (`evidenceRowLimit`) रहती हैं और क्रॉस-रन तुलना के लिए रिपोर्ट संग्रहीत की जा सकती हैं।

## कमांड, टूल्स और UI

| सतह | प्रकार | उद्देश्य |
|---|---|---|
| `data_profile` | टूल | कॉलम प्रोफ़ाइल, मिश्रित प्रकार, डुप्लिकेट और 6-आयामी DAMA स्कोरकार्ड की गणना करें |
| `data_clean` | टूल | स्पष्ट नियतात्मक सफ़ाई नियम लागू करें और साफ़ आउटपुट फ़ाइल लिखें |
| `data_verify` | टूल | स्कीमा अनुबंध और गुणवत्ता गेट्स के विरुद्ध डेटा सत्यापित करें |
| `data_report` | टूल | ट्रेस करने योग्य Markdown या ऑफ़लाइन HTML गुणवत्ता रिपोर्ट बनाएँ |
| `/data-quality` | स्लैश कमांड | त्वरित डेटासेट जाँच चलाएँ और संग्रहीत रिपोर्ट देखें |
| `data-quality-workflow` | स्किल | मॉडल को प्रोफ़ाइल → सत्यापन → सफ़ाई → पुनः सत्यापन लूप में मार्गदर्शन दें |

## कॉन्फ़िगरेशन

नीचे 7 सबसे सामान्य कॉन्फ़िगरेशन कुंजियाँ सूचीबद्ध हैं। सभी 11 कुंजियों, प्रकारों और डिफ़ॉल्ट के लिए [docs/configuration.md](docs/configuration.md) देखें।

| कुंजी | प्रकार | डिफ़ॉल्ट | विवरण |
|---|---|---|---|
| `enabled` | `boolean` | `true` | डेटा-गुणवत्ता टूल्स, कमांड और सेवा सक्षम करें |
| `maxRows` | `number` | `200000` | प्रति डेटासेट पार्स की जाने वाली अधिकतम पंक्तियाँ |
| `maxFileSizeMB` | `number` | `50` | मेगाबाइट में अधिकतम एकल-फ़ाइल आकार |
| `evidenceRowLimit` | `number` | `20` | प्रति समस्या श्रेणी संलग्न अधिकतम नमूना साक्ष्य पंक्तियाँ |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | पठनीय फ़ाइल एक्सटेंशन की अनुमत सूची |
| `workspaceRoot` | `string` | `""` | डेटा पहुँच के लिए रूट निर्देशिका सीमा (डिफ़ॉल्ट सक्रिय वर्कस्पेस) |
| `storeReports` | `boolean` | `true` | बाद में `compareReports` तुलना के लिए जनरेट की गई रिपोर्ट सहेजें |

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **घोषित अनुमतियाँ**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`।
- **पथ और आकार सीमाएँ**: पठन `workspaceRoot` और `allowedExtensions` तक सीमित है, और मेमोरी समाप्ति रोकने के लिए `maxFileSizeMB` या `maxRows` से अधिक फ़ाइलें पहले ही अस्वीकार कर दी जाती हैं।
- **सटीकता पूर्व-शर्त**: स्पष्ट स्कीमा अनुबंध या संदर्भ के बिना `accuracy` आयाम स्कोर गढ़ने के बजाय अनिर्धारित रहता है।

## संगतता

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.22.3 || >=26.13.1` · Protocol `harness-profile` · License `Apache-2.0`
<!-- automd:compat -->

## एक्सटेंशन और उन्नत उपयोग

- **क्रॉस-प्लगइन उद्धरण जाँच**: डाउनस्ट्रीम लेखन या शोध प्लगइन्स आउटपुट अंतिम रूप देने से पहले स्रोत तालिकाओं से संख्यात्मक दावों की जाँच करने हेतु `ctx.dataQuality` इंजेक्ट करके `verifyCitationsIn` कॉल कर सकते हैं।
- **Office वर्कबुक एकीकरण**: `ctx.officeKit` उपलब्ध होने पर `.xlsx` वर्कशीट्स को मैन्युअल CSV एक्सपोर्ट के बिना सीधे प्रोफ़ाइल और सत्यापित किया जा सकता है।

## FAQ

**प्र: `data_profile` में `accuracy` अनिर्धारित क्यों चिह्नित होती है?**
सटीकता के लिए स्पष्ट स्कीमा अनुबंध या संदर्भ नियम सेट आवश्यक है; सटीकता के मूल्यांकन हेतु `data_verify` को अनुबंध दें।

**प्र: क्या `data_clean` मूल फ़ाइल को उसी स्थान पर अधिलेखित करता है?**
डिफ़ॉल्ट रूप से यह नए आउटपुट पथ पर लिखता है और मूल फ़ाइल सुरक्षित रखता है ताकि `compareReports` पहले-और-बाद के मेट्रिक्स की तुलना कर सके।

## इकोसिस्टम और इंटरऑपरेबिलिटी

`dsh-data-quality` PerryLink DSH प्लगइन परिवार का हिस्सा है और `dsh-office-kit` व `dsh-param-repair` के साथ सहजता से जुड़ता है। पूरे 99-प्लगइन कैटलॉग के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```sh
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।

<!-- automd:footer -->
