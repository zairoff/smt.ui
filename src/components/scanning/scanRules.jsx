import React, { Component } from "react";
import { withTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { format } from "date-fns";
import {
  getScanRules,
  createScanRule,
  updateScanRule,
  deleteScanRule,
  getUnmatchedScans,
  dismissUnmatchedScan,
  testScan,
} from "../../services/scanRuleService";
import { errorMessage } from "../../services/feeder/feederConstants";
import RuleEditor from "./ruleEditor";
import { draftFromScan, ruleSummary, visualizeRaw } from "./scanRuleUtils";

const fmt = (d) => (d ? format(new Date(d), "dd.MM.yyyy HH:mm") : "");

// Operators teach the system new supplier label formats here - no PrinterApp release needed.
// Scans nothing could resolve (from PrinterApp or Scan & Print) land in "Unmatched scans";
// "Make rule" opens the editor on that exact text.
class ScanRules extends Component {
  state = {
    rules: [],
    unmatched: [],
    editing: null, // { id?: number, initial: {...} }
    testRaw: "",
    testResult: null,
    loading: true,
  };

  componentDidMount() {
    this.load();
  }

  load = async () => {
    try {
      const [{ data: rules }, { data: unmatched }] = await Promise.all([getScanRules(), getUnmatchedScans()]);
      this.setState({ rules, unmatched });
    } catch (ex) {
      toast.error(errorMessage(ex));
    } finally {
      this.setState({ loading: false });
    }
  };

  nextPriority() {
    const { rules } = this.state;
    const max = rules.reduce((m, r) => Math.max(m, r.priority), 0);
    return Math.ceil((max + 1) / 10) * 10;
  }

  newRule = (raw) => {
    this.setState({
      editing: {
        key: Date.now(),
        initial: { priority: this.nextPriority(), example: raw || "", ...(raw ? draftFromScan(raw) : {}) },
      },
    });
    window.scrollTo(0, 0);
  };

  editRule(rule) {
    this.setState({ editing: { key: Date.now(), id: rule.id, initial: rule } });
    window.scrollTo(0, 0);
  }

  handleSave = async (rule) => {
    const { t } = this.props;
    const { editing } = this.state;
    try {
      if (editing.id) await updateScanRule(editing.id, rule);
      else await createScanRule(rule);
      toast.success(t("saved"));
      this.setState({ editing: null });
      await this.load();
    } catch (ex) {
      toast.error(errorMessage(ex));
    }
  };

  async handleDelete(rule) {
    const { t } = this.props;
    if (!window.confirm(t("confirmDelete", { name: rule.name }))) return;
    try {
      await deleteScanRule(rule.id);
      await this.load();
    } catch (ex) {
      toast.error(errorMessage(ex));
    }
  }

  async toggleActive(rule) {
    try {
      await updateScanRule(rule.id, { ...rule, isActive: !rule.isActive });
      await this.load();
    } catch (ex) {
      toast.error(errorMessage(ex));
    }
  }

  async handleDismiss(scan) {
    try {
      await dismissUnmatchedScan(scan.id);
      await this.load();
    } catch (ex) {
      toast.error(errorMessage(ex));
    }
  }

  handleTest = async (e) => {
    if (e.key !== "Enter") return;
    const raw = e.target.value;
    if (!raw.trim()) return;
    try {
      const { data } = await testScan(raw);
      this.setState({ testResult: { raw, ...data } });
    } catch (ex) {
      toast.error(errorMessage(ex));
    }
  };

  renderTest() {
    const { t } = this.props;
    const { testRaw, testResult } = this.state;
    const result = testResult && testResult.result;

    return (
      <div className="card mb-4">
        <div className="card-body">
          <h6 className="card-title">{t("test.title")}</h6>
          <input
            className="form-control font-monospace"
            placeholder={t("test.placeholder")}
            value={testRaw}
            onChange={(e) => this.setState({ testRaw: e.target.value })}
            onKeyDown={this.handleTest}
          />
          {testResult && (
            <div className="mt-3">
              {result.found ? (
                <div className="alert alert-success py-2">
                  <b>{result.component.rCode}</b> · {result.printPartNumber} · {result.component.specification}{" "}
                  <span className="text-muted">({t("test.by")} {result.ruleName})</span>
                </div>
              ) : (
                <div className="alert alert-warning py-2 d-flex justify-content-between align-items-center">
                  <span>{result.message}</span>
                  <button className="btn btn-sm btn-primary" onClick={() => this.newRule(testResult.raw)}>
                    {t("unmatched.makeRule")}
                  </button>
                </div>
              )}
              <table className="table table-sm small mb-0">
                <thead>
                  <tr>
                    <th>{t("test.step")}</th>
                    <th>{t("test.extracted")}</th>
                    <th>{t("test.match")}</th>
                  </tr>
                </thead>
                <tbody>
                  {testResult.steps.map((s, i) => (
                    <tr key={i} className={s.componentId ? "table-success" : s.extracted ? "" : "text-muted"}>
                      <td>{s.ruleName}</td>
                      <td className="font-monospace text-break">{s.extracted ?? "—"}</td>
                      <td>{s.extracted ? s.match : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  renderUnmatched() {
    const { t } = this.props;
    const { unmatched } = this.state;

    return (
      <div className="mb-4">
        <h5>
          {t("unmatched.title")} <span className="badge bg-warning text-dark">{unmatched.length}</span>
        </h5>
        {unmatched.length === 0 ? (
          <p className="text-muted">{t("unmatched.empty")}</p>
        ) : (
          <table className="table table-sm align-middle">
            <thead>
              <tr>
                <th>{t("unmatched.raw")}</th>
                <th>{t("unmatched.source")}</th>
                <th>{t("unmatched.count")}</th>
                <th>{t("unmatched.lastSeen")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {unmatched.map((u) => (
                <tr key={u.id}>
                  <td className="font-monospace small text-break" style={{ maxWidth: 520 }}>
                    {visualizeRaw(u.raw)}
                  </td>
                  <td>{u.source}</td>
                  <td>{u.count}</td>
                  <td className="text-nowrap">{fmt(u.lastSeenAt)}</td>
                  <td className="text-nowrap">
                    <button className="btn btn-sm btn-primary me-1" onClick={() => this.newRule(u.raw)}>
                      {t("unmatched.makeRule")}
                    </button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => this.handleDismiss(u)}>
                      {t("unmatched.dismiss")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  renderRules() {
    const { t } = this.props;
    const { rules } = this.state;

    return (
      <div className="mb-4">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h5 className="mb-0">{t("rules.title")}</h5>
          <button className="btn btn-sm btn-success" onClick={() => this.newRule()}>
            {t("rules.add")}
          </button>
        </div>
        <p className="text-muted small">{t("rules.help")}</p>
        <table className="table table-sm align-middle">
          <thead>
            <tr>
              <th>{t("rules.priority")}</th>
              <th>{t("rules.name")}</th>
              <th>{t("rules.how")}</th>
              <th>{t("rules.active")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.id} className={r.isActive ? "" : "text-muted"}>
                <td>{r.priority}</td>
                <td>{r.name}</td>
                <td className="font-monospace small">
                  {ruleSummary(r)}
                  {r.mustContain && ` · ${t("rules.ifContains")} "${r.mustContain}"`}
                  {r.removeChars && ` · ${t("rules.without")} "${r.removeChars}"`}
                </td>
                <td>
                  <input type="checkbox" className="form-check-input" checked={r.isActive}
                    onChange={() => this.toggleActive(r)} />
                </td>
                <td className="text-nowrap">
                  <button className="btn btn-sm btn-outline-primary me-1" onClick={() => this.editRule(r)}>
                    {t("rules.edit")}
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => this.handleDelete(r)}>
                    {t("rules.delete")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  render() {
    const { t } = this.props;
    const { editing, loading } = this.state;

    return (
      <div>
        <h4 className="mb-3">{t("title")}</h4>
        {loading && <p>{t("loading")}</p>}
        {editing && (
          <RuleEditor
            key={editing.key}
            isNew={!editing.id}
            initial={editing.initial}
            onSave={this.handleSave}
            onCancel={() => this.setState({ editing: null })}
          />
        )}
        {this.renderTest()}
        {this.renderUnmatched()}
        {this.renderRules()}
      </div>
    );
  }
}

export default withTranslation("scanning")(ScanRules);
