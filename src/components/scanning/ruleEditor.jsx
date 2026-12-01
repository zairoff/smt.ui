import React, { Component } from "react";
import { withTranslation } from "react-i18next";
import { testScan } from "../../services/scanRuleService";
import { errorMessage } from "../../services/feeder/feederConstants";
import {
  RULE_TYPE,
  detectSeparators,
  splitSegments,
  separatorLabel,
  visualizeRaw,
} from "./scanRuleUtils";

const EMPTY_RULE = {
  name: "",
  priority: 100,
  isActive: true,
  type: RULE_TYPE.SPLIT,
  separators: "",
  fieldIndex: 2,
  removeEmptyFields: false,
  start: 1,
  length: 9,
  pattern: "",
  mustContain: "",
  removeChars: "",
  example: "",
};

// Create / edit one scan rule against a sample scan. Every change is dry-run on the server
// (POST scanRule/test with the draft) so the operator sees exactly what PrinterApp will get.
class RuleEditor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      rule: { ...EMPTY_RULE, ...props.initial },
      preview: null,
      previewError: null,
      saving: false,
    };
  }

  componentDidMount() {
    this.schedulePreview();
  }

  componentWillUnmount() {
    clearTimeout(this.previewTimer);
  }

  update(changes) {
    this.setState({ rule: { ...this.state.rule, ...changes } }, this.schedulePreview);
  }

  schedulePreview = () => {
    clearTimeout(this.previewTimer);
    this.previewTimer = setTimeout(this.runPreview, 300);
  };

  runPreview = async () => {
    const { rule } = this.state;
    if (!rule.example) {
      this.setState({ preview: null, previewError: null });
      return;
    }
    try {
      const { data } = await testScan(rule.example, this.payload());
      this.setState({ preview: data, previewError: null });
    } catch (ex) {
      this.setState({ preview: null, previewError: errorMessage(ex) });
    }
  };

  payload() {
    const { rule } = this.state;
    const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
    return {
      ...rule,
      priority: num(rule.priority) || 0,
      fieldIndex: num(rule.fieldIndex),
      start: num(rule.start),
      length: num(rule.length),
    };
  }

  handleSave = async () => {
    this.setState({ saving: true });
    try {
      await this.props.onSave(this.payload());
    } finally {
      this.setState({ saving: false });
    }
  };

  renderSplit() {
    const { t } = this.props;
    const { rule } = this.state;
    const found = detectSeparators(rule.example);
    const segments = rule.separators ? splitSegments(rule.example, rule.separators, rule.removeEmptyFields) : [];

    return (
      <>
        <div className="mb-2">
          <label className="form-label mb-1">{t("editor.separators")}</label>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            {found.map((sep) => (
              <button
                key={sep}
                type="button"
                className={`btn btn-sm ${rule.separators === sep ? "btn-primary" : "btn-outline-primary"}`}
                onClick={() => this.update({ separators: sep, removeEmptyFields: sep === " " })}
              >
                {separatorLabel(sep)}
              </button>
            ))}
            <input
              className="form-control form-control-sm font-monospace"
              style={{ width: 120 }}
              value={rule.separators || ""}
              placeholder={t("editor.separatorsCustom")}
              onChange={(e) => this.update({ separators: e.target.value })}
            />
            <label className="form-check-label ms-2">
              <input
                type="checkbox"
                className="form-check-input me-1"
                checked={!!rule.removeEmptyFields}
                onChange={(e) => this.update({ removeEmptyFields: e.target.checked })}
              />
              {t("editor.removeEmpty")}
            </label>
          </div>
        </div>

        {segments.length > 1 && (
          <div className="mb-2">
            <label className="form-label mb-1">{t("editor.pickField")}</label>
            <div className="d-flex flex-wrap gap-1">
              {segments.map((segment, i) => (
                <button
                  key={i}
                  type="button"
                  title={t("editor.fieldN", { n: i + 1 })}
                  className={`btn btn-sm font-monospace text-start ${
                    Number(rule.fieldIndex) === i + 1 ? "btn-success" : "btn-outline-secondary"
                  }`}
                  style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                  onClick={() => this.update({ fieldIndex: i + 1 })}
                >
                  <span className="badge bg-light text-dark me-1">{i + 1}</span>
                  {visualizeRaw(segment) || "∅"}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mb-2" style={{ maxWidth: 160 }}>
          <label className="form-label mb-1">{t("editor.fieldIndex")}</label>
          <input
            type="number"
            min="1"
            className="form-control form-control-sm"
            value={rule.fieldIndex ?? ""}
            onChange={(e) => this.update({ fieldIndex: e.target.value })}
          />
        </div>
      </>
    );
  }

  renderPosition() {
    const { t } = this.props;
    const { rule } = this.state;
    const start = Number(rule.start) - 1;
    const length = Number(rule.length);
    const text = rule.example || "";
    const valid = start >= 0 && length > 0;

    return (
      <>
        <div className="d-flex gap-2 mb-2">
          <div>
            <label className="form-label mb-1">{t("editor.start")}</label>
            <input type="number" min="1" className="form-control form-control-sm" style={{ width: 100 }}
              value={rule.start ?? ""} onChange={(e) => this.update({ start: e.target.value })} />
          </div>
          <div>
            <label className="form-label mb-1">{t("editor.length")}</label>
            <input type="number" min="1" className="form-control form-control-sm" style={{ width: 100 }}
              value={rule.length ?? ""} onChange={(e) => this.update({ length: e.target.value })} />
          </div>
        </div>
        {valid && text && (
          <div className="font-monospace small mb-2 text-break">
            {visualizeRaw(text.slice(0, start))}
            <mark>{visualizeRaw(text.slice(start, start + length))}</mark>
            {visualizeRaw(text.slice(start + length))}
          </div>
        )}
      </>
    );
  }

  renderRegex() {
    const { t } = this.props;
    const { rule } = this.state;
    return (
      <div className="mb-2">
        <label className="form-label mb-1">{t("editor.pattern")}</label>
        <input
          className="form-control form-control-sm font-monospace"
          value={rule.pattern || ""}
          onChange={(e) => this.update({ pattern: e.target.value })}
        />
        <div className="form-text">{t("editor.patternHelp")}</div>
      </div>
    );
  }

  renderPreview() {
    const { t } = this.props;
    const { preview, previewError, rule } = this.state;

    if (!rule.example) return <div className="text-muted small">{t("editor.needExample")}</div>;
    if (previewError) return <div className="alert alert-danger py-2 mb-0">{previewError}</div>;
    if (!preview) return null;
    if (preview.error) return <div className="alert alert-warning py-2 mb-0">{preview.error}</div>;

    const step = preview.steps && preview.steps[0];
    const result = preview.result || {};

    if (!step || !step.extracted)
      return <div className="alert alert-warning py-2 mb-0">{t("editor.noExtract")}</div>;

    if (!result.found) {
      return (
        <div className="alert alert-warning py-2 mb-0">
          {t("editor.extracted")} <code>{step.extracted}</code> — {result.message || t("editor.notFound")}
        </div>
      );
    }

    const c = result.component;
    return (
      <div className="alert alert-success py-2 mb-0">
        {t("editor.extracted")} <code>{step.extracted}</code> → <b>{c.rCode}</b> · {result.printPartNumber} ·{" "}
        {c.specification}
        <span className="badge bg-secondary ms-2">{result.matchedBy}</span>
      </div>
    );
  }

  render() {
    const { t, onCancel, isNew } = this.props;
    const { rule, saving, preview } = this.state;
    const canSave = rule.name.trim().length > 0 && !(preview && preview.error);

    return (
      <div className="card mb-4 border-primary">
        <div className="card-body">
          <h5 className="card-title">{isNew ? t("editor.newTitle") : t("editor.editTitle")}</h5>

          <div className="mb-2">
            <label className="form-label mb-1">{t("editor.example")}</label>
            <textarea
              className="form-control form-control-sm font-monospace"
              rows={2}
              value={rule.example || ""}
              placeholder={t("editor.examplePlaceholder")}
              onChange={(e) => this.update({ example: e.target.value })}
            />
          </div>

          <div className="mb-3">
            <label className="form-label mb-1 me-2">{t("editor.type")}</label>
            <div className="btn-group btn-group-sm">
              {[
                [RULE_TYPE.SPLIT, t("type.split")],
                [RULE_TYPE.POSITION, t("type.position")],
                [RULE_TYPE.REGEX, t("type.regex")],
              ].map(([value, label]) => (
                <button key={value} type="button"
                  className={`btn ${rule.type === value ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => this.update({ type: value })}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {rule.type === RULE_TYPE.SPLIT && this.renderSplit()}
          {rule.type === RULE_TYPE.POSITION && this.renderPosition()}
          {rule.type === RULE_TYPE.REGEX && this.renderRegex()}

          <div className="my-3">{this.renderPreview()}</div>

          <div className="row g-2 mb-3">
            <div className="col-md-5">
              <label className="form-label mb-1">{t("editor.name")}</label>
              <input className="form-control form-control-sm" value={rule.name}
                placeholder={t("editor.namePlaceholder")}
                onChange={(e) => this.update({ name: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label mb-1">{t("editor.priority")}</label>
              <input type="number" className="form-control form-control-sm" value={rule.priority}
                onChange={(e) => this.update({ priority: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label mb-1">{t("editor.mustContain")}</label>
              <input className="form-control form-control-sm font-monospace" value={rule.mustContain || ""}
                onChange={(e) => this.update({ mustContain: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label mb-1">{t("editor.removeChars")}</label>
              <input className="form-control form-control-sm font-monospace" value={rule.removeChars || ""}
                onChange={(e) => this.update({ removeChars: e.target.value })} />
            </div>
            <div className="col-md-1 d-flex align-items-end">
              <label className="form-check-label">
                <input type="checkbox" className="form-check-input me-1" checked={!!rule.isActive}
                  onChange={(e) => this.update({ isActive: e.target.checked })} />
                {t("editor.active")}
              </label>
            </div>
          </div>
          <div className="form-text mb-3">{t("editor.priorityHelp")}</div>

          <button type="button" className="btn btn-success me-2" disabled={!canSave || saving} onClick={this.handleSave}>
            {t("editor.save")}
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
            {t("editor.cancel")}
          </button>
        </div>
      </div>
    );
  }
}

export default withTranslation("scanning")(RuleEditor);
