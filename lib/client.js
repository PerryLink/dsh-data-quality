window.__ModuleLoader__.load({ id: 'dsh-data-quality', factory(require) {
const module = { exports: {} };
const exports = module.exports;

Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
let react = require("react");
react = __toESM(react, 1);
// src/client/index.js
/**
* Browser half of dsh-data-quality: custom `tool.call.toolview` cards for the
* profile, clean, verify, and report tools. The cards read the durable
* presentation metadata persisted on `tool/result.meta`; they never fold
* session events or read the workspace directly. Built into the lazy-CJS
* factory that DSH's client module system loads from `./client`.
*/
const h = react.createElement;
const NS = "data-quality";
const inject = ["slots", "locale"];
const zh = {
	"title.profile": "数据画像",
	"title.clean": "数据清洗",
	"title.verify": "数据核查",
	"title.report": "数据报告",
	"phase.preparing": "准备中",
	"phase.running": "运行中",
	"phase.done": "完成",
	"phase.error": "失败",
	"action.openOutput": "打开清洗结果",
	"action.openHtml": "打开 HTML 报告",
	"label.rows": "行",
	"label.columns": "列",
	"label.duplicates": "重复行",
	"label.scorecard": "加权总分",
	"label.undetermined": "未判定",
	"label.schema": "Schema",
	"label.source": "来源",
	"label.reportKey": "reportKey",
	"label.workspace": "工作区",
	"label.input": "输入",
	"label.output": "输出",
	"label.removed": "移除",
	"label.rules": "规则",
	"label.rulesFailed": "失败规则",
	"label.expectations": "期望",
	"label.expectationsFailed": "失败期望",
	"label.checks": "Schema 检查",
	"label.passed": "通过",
	"label.failed": "失败",
	"label.dryRun": "dry-run",
	"label.outputPath": "输出路径",
	"label.replaced": "已覆盖",
	"label.records": "记录",
	"label.total": "总计",
	"label.htmlPath": "HTML 文件",
	"label.bytes": "字节",
	"label.key": "key",
	"label.kind": "类型",
	"label.dataset": "数据集",
	"label.noRecords": "没有记录"
};
const en = {
	"title.profile": "Data profile",
	"title.clean": "Data clean",
	"title.verify": "Data verify",
	"title.report": "Data report",
	"phase.preparing": "Preparing",
	"phase.running": "Running",
	"phase.done": "Done",
	"phase.error": "Failed",
	"action.openOutput": "Open cleaned output",
	"action.openHtml": "Open HTML report",
	"label.rows": "Rows",
	"label.columns": "Columns",
	"label.duplicates": "Duplicate rows",
	"label.scorecard": "Weighted score",
	"label.undetermined": "undetermined",
	"label.schema": "Schema",
	"label.source": "Source",
	"label.reportKey": "reportKey",
	"label.workspace": "Workspace",
	"label.input": "Input",
	"label.output": "Output",
	"label.removed": "Removed",
	"label.rules": "Rules",
	"label.rulesFailed": "Failed rules",
	"label.expectations": "Expectations",
	"label.expectationsFailed": "Failed expectations",
	"label.checks": "Schema checks",
	"label.passed": "passed",
	"label.failed": "failed",
	"label.dryRun": "dry-run",
	"label.outputPath": "Output path",
	"label.replaced": "replaced",
	"label.records": "Records",
	"label.total": "Total",
	"label.htmlPath": "HTML file",
	"label.bytes": "bytes",
	"label.key": "Key",
	"label.kind": "Kind",
	"label.dataset": "Dataset",
	"label.noRecords": "No records"
};
const COLORS = {
	text: "var(--dsw-alias-label-primary, #1f2328)",
	secondary: "var(--dsw-alias-label-secondary, #6b7280)",
	caption: "var(--dsw-alias-label-caption, #8b949e)",
	border: "var(--dsw-alias-border-l2, #d0d7de)",
	borderStrong: "var(--dsw-alias-border-l3, #afb8c1)",
	bg: "var(--dsw-alias-bg-base, transparent)",
	layer: "var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08))",
	warn: "var(--dsw-alias-state-warn-label, #9a6700)",
	danger: "var(--dsw-alias-state-error-primary, #cf222e)",
	ok: "var(--dsw-alias-status-success-primary, #1a7f37)"
};
const S = {
	card: {
		border: `0.5px solid ${COLORS.border}`,
		borderRadius: 10,
		background: COLORS.bg,
		color: COLORS.text,
		fontSize: 12.5,
		lineHeight: 1.5,
		overflow: "hidden"
	},
	header: {
		display: "flex",
		alignItems: "center",
		gap: 8,
		padding: "7px 10px",
		cursor: "pointer",
		userSelect: "none",
		background: COLORS.layer
	},
	title: {
		fontWeight: 600,
		color: COLORS.text,
		whiteSpace: "nowrap"
	},
	summary: {
		color: COLORS.secondary,
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
		flex: 1,
		minWidth: 0
	},
	body: {
		padding: "9px 10px",
		borderTop: `0.5px solid ${COLORS.border}`,
		display: "grid",
		gap: 8
	},
	row: {
		display: "flex",
		flexWrap: "wrap",
		gap: 6,
		alignItems: "center"
	},
	chip: {
		border: `0.5px solid ${COLORS.border}`,
		borderRadius: 999,
		padding: "1px 7px",
		color: COLORS.secondary,
		background: COLORS.layer
	},
	chipOk: {
		border: `0.5px solid ${COLORS.border}`,
		borderRadius: 999,
		padding: "1px 7px",
		color: COLORS.ok,
		background: COLORS.layer
	},
	chipWarn: {
		border: `0.5px solid ${COLORS.border}`,
		borderRadius: 999,
		padding: "1px 7px",
		color: COLORS.warn,
		background: COLORS.layer
	},
	chipErr: {
		border: `0.5px solid ${COLORS.border}`,
		borderRadius: 999,
		padding: "1px 7px",
		color: COLORS.danger,
		background: COLORS.layer
	},
	button: {
		border: `0.5px solid ${COLORS.borderStrong}`,
		borderRadius: 6,
		padding: "2px 8px",
		background: COLORS.layer,
		color: COLORS.text,
		cursor: "pointer",
		font: "inherit"
	},
	code: {
		fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
		fontSize: 11.5,
		color: COLORS.secondary,
		overflowWrap: "anywhere"
	},
	list: {
		margin: 0,
		paddingLeft: 16,
		display: "grid",
		gap: 2,
		color: COLORS.secondary
	},
	sectionTitle: {
		fontWeight: 600,
		color: COLORS.text,
		marginTop: 2
	},
	grid: {
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr) auto",
		gap: "2px 10px",
		color: COLORS.secondary
	},
	small: {
		color: COLORS.caption,
		fontSize: 11.5
	},
	pre: {
		margin: 0,
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
		fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
		fontSize: 11.5
	}
};
function textBlocks(block) {
	if (!block || !Array.isArray(block.content)) return "";
	return block.content.filter((item) => item && item.type === "text" && typeof item.text === "string").map((item) => item.text).join("\n");
}
function titleKey(toolName) {
	switch (toolName) {
		case "data_profile": return "title.profile";
		case "data_clean": return "title.clean";
		case "data_verify": return "title.verify";
		case "data_report": return "title.report";
		default: return "title.profile";
	}
}
function phaseKey(phase, block) {
	if (phase === "preparing") return "phase.preparing";
	if (phase === "start") return "phase.running";
	return block && block.isError ? "phase.error" : "phase.done";
}
function pct(score) {
	return score === null || score === void 0 ? null : `${(Number(score) * 100).toFixed(1)}%`;
}
function shortHash(hash) {
	return typeof hash === "string" && hash.length > 16 ? `${hash.slice(0, 12)}…` : hash;
}
function SummaryFor(meta, t) {
	if (!meta || typeof meta !== "object") return "";
	switch (meta.kind) {
		case "data-profile": return `${meta.dataset} · ${meta.rows} ${t("label.rows")} × ${meta.columns} ${t("label.columns")} · ${pct(meta.weightedOverall ?? meta.overall) ?? t("label.undetermined")}`;
		case "data-clean": return `${meta.dataset} · ${meta.inputRows} → ${meta.outputRows} ${t("label.rows")}${meta.dryRun ? ` · ${t("label.dryRun")}` : ""}`;
		case "data-verify": return `${meta.dataset} · ${meta.passed ? t("label.passed") : t("label.failed")} · ${meta.ruleFailed}/${meta.ruleTotal} ${t("label.rules")}`;
		case "data-report":
			if (meta.key) return `${meta.key}${meta.reportKind ? ` · ${meta.reportKind}` : ""}`;
			return `${Array.isArray(meta.records) ? meta.records.length : 0}/${meta.totalRecords ?? 0} ${t("label.records")}`;
		default: return "";
	}
}
function OpenButton({ path, label, openFile }) {
	if (!path || typeof openFile !== "function") return null;
	return h("button", {
		type: "button",
		style: S.button,
		onClick: (event) => {
			event.stopPropagation();
			openFile(path);
		}
	}, label);
}
function GenericNote({ meta, t }) {
	if (!meta || typeof meta !== "object") return null;
	if (meta.workspace) return h("div", { style: S.code }, `${t("label.workspace")}: ${meta.workspace}`);
	return null;
}
function ProfileBody({ meta, t }) {
	const dimensions = Array.isArray(meta.dimensions) ? meta.dimensions : [];
	return h(react.Fragment, null, h("div", { style: S.row }, h("span", { style: S.chip }, `${t("label.rows")}: ${meta.rows}`), h("span", { style: S.chip }, `${t("label.columns")}: ${meta.columns}`), h("span", { style: S.chip }, `${t("label.duplicates")}: ${meta.duplicateRows}`), h("span", { style: meta.overall === null ? S.chipWarn : S.chip }, `${t("label.scorecard")}: ${pct(meta.weightedOverall ?? meta.overall) ?? t("label.undetermined")}`), meta.schemaSha256 ? h("span", { style: S.chip }, `${t("label.schema")}: ${shortHash(meta.schemaSha256)}`) : null), h("div", { style: S.grid }, dimensions.filter((dimension) => dimension.score !== null).flatMap((dimension, index) => [h("span", { key: `d-${index}` }, dimension.name), h("span", {
		key: `v-${index}`,
		style: { color: dimension.score >= .9 ? COLORS.ok : dimension.score >= .7 ? COLORS.warn : COLORS.danger }
	}, pct(dimension.score))])), meta.sourceSha256 ? h("div", { style: S.code }, `${t("label.source")}: ${shortHash(meta.sourceSha256)}`) : null, meta.reportKey ? h("div", { style: S.code }, `${t("label.reportKey")}: ${meta.reportKey}`) : null, h(GenericNote, {
		meta,
		t
	}));
}
function CleanBody({ meta, t, openFile }) {
	return h(react.Fragment, null, h("div", { style: S.row }, h("span", { style: S.chip }, `${t("label.input")}: ${meta.inputRows}`), h("span", { style: S.chip }, `${t("label.output")}: ${meta.outputRows}`), h("span", { style: S.chip }, `${t("label.removed")}: ${meta.removedRows}`), h("span", { style: S.chip }, `${t("label.rules")}: ${meta.ruleCount}`), meta.dryRun ? h("span", { style: S.chipWarn }, t("label.dryRun")) : null, meta.replaced ? h("span", { style: S.chipWarn }, t("label.replaced")) : null), meta.outputPath ? h("div", { style: S.code }, `${t("label.outputPath")}: ${meta.outputPath}`) : null, h("div", { style: S.row }, h(OpenButton, {
		path: meta.outputPath,
		label: t("action.openOutput"),
		openFile
	})), meta.reportKey ? h("div", { style: S.code }, `${t("label.reportKey")}: ${meta.reportKey}`) : null, meta.outputSha256 ? h("div", { style: S.code }, `sha256: ${shortHash(meta.outputSha256)}`) : null, h(GenericNote, {
		meta,
		t
	}));
}
function VerifyBody({ meta, t }) {
	const ok = meta.passed === true;
	const ruleTotal = Number(meta.ruleTotal) || 0;
	const ruleFailed = Number(meta.ruleFailed) || 0;
	const expectationTotal = Number(meta.expectationTotal) || 0;
	const expectationFailed = Number(meta.expectationFailed) || 0;
	return h(react.Fragment, null, h("div", { style: S.row }, h("span", { style: ok ? S.chipOk : S.chipErr }, ok ? t("label.passed") : t("label.failed")), h("span", { style: S.chip }, `${t("label.rows")}: ${meta.rows}`), h("span", { style: S.chip }, `${t("label.rules")}: ${ruleTotal - ruleFailed}/${ruleTotal}`), h("span", { style: S.chip }, `${t("label.expectations")}: ${expectationTotal - expectationFailed}/${expectationTotal}`)), meta.schemaChecks ? h("div", { style: S.row }, h("span", { style: meta.schemaPassed ? S.chipOk : S.chipErr }, `${t("label.checks")}: ${meta.schemaChecks.passed}/${meta.schemaChecks.total}`)) : null, meta.reportKey ? h("div", { style: S.code }, `${t("label.reportKey")}: ${meta.reportKey}`) : null, h(GenericNote, {
		meta,
		t
	}));
}
function ReportBody({ meta, t, openFile }) {
	const records = Array.isArray(meta.records) ? meta.records : [];
	return h(react.Fragment, null, h("div", { style: S.row }, h("span", { style: S.chip }, `${t("label.records")}: ${records.length}/${meta.totalRecords ?? records.length}`), meta.kind === "data-report" && meta.htmlBytes !== void 0 ? h("span", { style: S.chip }, `${t("label.bytes")}: ${meta.htmlBytes}`) : null), meta.htmlPath ? h("div", { style: S.code }, `${t("label.htmlPath")}: ${meta.htmlPath}`) : null, h("div", { style: S.row }, h(OpenButton, {
		path: meta.htmlPath,
		label: t("action.openHtml"),
		openFile
	})), records.length > 0 ? h("ul", { style: S.list }, records.map((record, index) => h("li", { key: record.key || index }, `${record.key} · ${record.kind} · ${record.dataset}`))) : h("div", { style: S.small }, t("label.noRecords")));
}
function DataQualityCard(props) {
	const { block, phase, toolName, t, openFile } = props;
	const tr = typeof t === "function" ? t : (key) => key;
	const disclosure = props.useDisclosure();
	const meta = phase === "result" && block && block.meta && typeof block.meta === "object" ? block.meta : null;
	const state = phaseKey(phase, block);
	const error = phase === "result" && block && block.isError;
	const hasBody = phase === "result" && (meta !== null || textBlocks(block).length > 0);
	return h("div", {
		style: S.card,
		"data-data-quality-tool": toolName
	}, h("div", {
		style: S.header,
		role: "button",
		tabIndex: 0,
		"aria-expanded": disclosure.expanded,
		onClick: hasBody ? disclosure.toggle : void 0,
		onKeyDown: hasBody ? (event) => {
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				disclosure.toggle();
			}
		} : void 0
	}, h("span", { style: S.title }, tr(titleKey(toolName))), h("span", { style: error ? S.chipErr : S.chip }, tr(state)), h("span", { style: S.summary }, SummaryFor(meta, tr)), hasBody ? h("span", {
		style: { color: COLORS.caption },
		"aria-hidden": true
	}, disclosure.expanded ? "▾" : "▸") : null), disclosure.expanded && hasBody ? h("div", { style: S.body }, meta && meta.kind === "data-profile" ? h(ProfileBody, {
		meta,
		t: tr,
		openFile
	}) : null, meta && meta.kind === "data-clean" ? h(CleanBody, {
		meta,
		t: tr,
		openFile
	}) : null, meta && meta.kind === "data-verify" ? h(VerifyBody, {
		meta,
		t: tr
	}) : null, meta && meta.kind === "data-report" ? h(ReportBody, {
		meta,
		t: tr,
		openFile
	}) : null, meta === null ? h("pre", { style: S.pre }, textBlocks(block)) : null) : null);
}
const TOOLVIEW_KEYS = [
	"data_profile",
	"data_clean",
	"data_verify",
	"data_report"
];
function apply(ctx) {
	ctx.effect(() => ctx.locale.register(NS, {
		zh,
		en
	}), "data-quality: dictionaries");
	for (const key of TOOLVIEW_KEYS) ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
		name: "tool.call.toolview",
		key,
		locale: NS
	}, DataQualityCard));
}
exports.DataQualityCard = DataQualityCard;
exports.apply = apply;
exports.inject = inject;


return module.exports;
} });
