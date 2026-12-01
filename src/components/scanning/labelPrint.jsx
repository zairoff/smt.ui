import React, { Component } from "react";
import { Link } from "react-router-dom";
import { withTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import { format } from "date-fns";
import { resolveScan } from "../../services/scanRuleService";
import { errorMessage } from "../../services/feeder/feederConstants";

// Scan & Print: the browser replacement for PrinterApp + BarTender, as a test page.
// Scan a reel label -> the API resolves it with the scan rules -> the store label is drawn in
// HTML at its real size and printed through the normal Xprinter Windows driver.
// Bare route (no navbar) so nothing but the label reaches the printer. For silent printing
// (no dialog, like PrinterApp) start Chrome with --kiosk-printing and make the Xprinter the default.

const SETTINGS_KEY = "labelPrint.settings";

const DEFAULT_SETTINGS = {
  widthMm: 60,
  heightMm: 40,
  dpi: 203, // XP-370B
  paddingMm: 1.5,
  fontScale: 1,
  autoPrint: false,
};

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // private window / blocked storage - settings just won't be remembered
  }
}

// Same fields and QR text PrinterApp fills into the BarTender template (bmw.btw). The QR format
// "{PartNumber}@{RCode}@{PlaceCode}@{date}" is what the feeder station's ReelBarcodeParser reads.
export function buildLabel(result, now = new Date()) {
  const c = result.component;
  const partNumber = result.printPartNumber || "";
  const spec = c.specification || "";
  return {
    partNumber,
    rCode: c.rCode || "",
    storePlace: c.storePlaceNumber || "",
    sapPlace: c.sapPlace || "",
    spec: spec.length > 15 ? spec.substring(0, 15) : spec,
    date: format(now, "yyyy-MM-dd"),
    qr: `${partNumber}@${c.rCode || ""}@${c.placeCode || ""}@${format(now, "dd.MM.yyyy HH:mm:ss")}`,
  };
}

const SAMPLE_LABEL = {
  partNumber: "810154649",
  rCode: "R10744337",
  storePlace: "A-01-02",
  sapPlace: "R10744337",
  spec: "Рез.S 02W2002FT",
  date: format(new Date(), "yyyy-MM-dd"),
  qr: `810154649@R10744337@@${format(new Date(), "dd.MM.yyyy HH:mm:ss")}`,
};

class LabelPrint extends Component {
  inputRef = React.createRef();
  qrRef = React.createRef();

  state = {
    settings: loadSettings(),
    raw: "",
    label: SAMPLE_LABEL,
    isSample: true,
    message: null,
    error: null,
    busy: false,
    qrModules: null,
    showSettings: false,
  };

  componentDidMount() {
    this.focusInput();
    this.measureQr();
    window.addEventListener("afterprint", this.focusInput);
  }

  componentWillUnmount() {
    window.removeEventListener("afterprint", this.focusInput);
  }

  componentDidUpdate(prevProps, prevState) {
    if (prevState.label !== this.state.label) this.measureQr();
  }

  focusInput = () => {
    if (this.inputRef.current) this.inputRef.current.focus();
  };

  // QR modules per side, read from the rendered SVG's viewBox, so the QR can be sized to a whole
  // number of printer dots per module - otherwise the driver resamples it and it scans badly.
  measureQr = () => {
    const svg = this.qrRef.current && this.qrRef.current.querySelector("svg");
    const viewBox = svg && svg.getAttribute("viewBox");
    const modules = viewBox ? Number(viewBox.split(" ")[2]) : null;
    if (modules && modules !== this.state.qrModules) this.setState({ qrModules: modules });
  };

  updateSettings(changes) {
    const settings = { ...this.state.settings, ...changes };
    saveSettings(settings);
    this.setState({ settings });
  }

  handleKeyDown = async (e) => {
    if (e.key !== "Enter") return;
    const raw = this.state.raw;
    if (!raw.trim()) return;

    this.setState({ busy: true, error: null, message: null });
    try {
      const { data } = await resolveScan(raw);
      if (!data.found) {
        this.setState({ error: data.message || this.props.t("print.notFound"), raw: "" });
        return;
      }
      this.setState(
        {
          label: buildLabel(data),
          isSample: false,
          raw: "",
          message: `${data.component.rCode} · ${data.printPartNumber} (${data.ruleName})`,
        },
        () => {
          if (this.state.settings.autoPrint) setTimeout(() => window.print(), 50);
        }
      );
    } catch (ex) {
      this.setState({ error: errorMessage(ex) });
    } finally {
      this.setState({ busy: false });
      this.focusInput();
    }
  };

  qrSizeMm() {
    const { settings, qrModules } = this.state;
    const dotsPerMm = settings.dpi / 25.4;
    const maxMm = settings.heightMm - 2 * settings.paddingMm;
    if (!qrModules) return maxMm;
    const maxDots = Math.floor(maxMm * dotsPerMm);
    const dotsPerModule = Math.max(1, Math.floor(maxDots / qrModules));
    return (qrModules * dotsPerModule) / dotsPerMm;
  }

  renderLabel() {
    const { settings, label } = this.state;
    const qrMm = this.qrSizeMm();
    const s = settings.fontScale;
    // Text sizes follow the label height so a different stock still looks balanced.
    const big = settings.heightMm * 0.13 * s;
    const small = settings.heightMm * 0.085 * s;

    return (
      <div
        className="store-label"
        style={{
          width: `${settings.widthMm}mm`,
          height: `${settings.heightMm}mm`,
          padding: `${settings.paddingMm}mm`,
        }}
      >
        <div ref={this.qrRef} className="store-label-qr" style={{ width: `${qrMm}mm`, height: `${qrMm}mm` }}>
          <QRCodeSVG value={label.qr} level="M" includeMargin={false} style={{ width: "100%", height: "100%" }} />
        </div>
        <div className="store-label-text">
          <div style={{ fontSize: `${big}mm`, fontWeight: 700 }}>{label.rCode}</div>
          <div style={{ fontSize: `${big * 0.85}mm`, fontWeight: 700 }}>{label.partNumber}</div>
          <div style={{ fontSize: `${small}mm` }}>{label.spec}</div>
          <div style={{ fontSize: `${small}mm` }}>
            {label.storePlace && <span className="me-2">{label.storePlace}</span>}
            {label.sapPlace}
          </div>
          <div style={{ fontSize: `${small}mm` }}>{label.date}</div>
        </div>
      </div>
    );
  }

  renderSettings() {
    const { t } = this.props;
    const { settings } = this.state;
    const field = (key, label, step = 1) => (
      <div>
        <label className="form-label mb-1 small">{label}</label>
        <input
          type="number"
          step={step}
          className="form-control form-control-sm"
          style={{ width: 100 }}
          value={settings[key]}
          onChange={(e) => this.updateSettings({ [key]: Number(e.target.value) || DEFAULT_SETTINGS[key] })}
        />
      </div>
    );

    return (
      <div className="d-flex flex-wrap gap-3 align-items-end border rounded p-2 mb-3">
        {field("widthMm", t("print.width"))}
        {field("heightMm", t("print.height"))}
        {field("paddingMm", t("print.padding"), 0.5)}
        {field("fontScale", t("print.fontScale"), 0.05)}
        {field("dpi", t("print.dpi"))}
        <button type="button" className="btn btn-sm btn-outline-secondary"
          onClick={() => { saveSettings(DEFAULT_SETTINGS); this.setState({ settings: DEFAULT_SETTINGS }); }}>
          {t("print.reset")}
        </button>
      </div>
    );
  }

  render() {
    const { t } = this.props;
    const { settings, raw, busy, error, message, isSample, showSettings } = this.state;

    const printCss = `
      @page { size: ${settings.widthMm}mm ${settings.heightMm}mm; margin: 0; }
      .store-label {
        box-sizing: border-box; display: flex; gap: 1.5mm; align-items: center;
        background: #fff; color: #000; overflow: hidden;
        font-family: Arial, "Segoe UI", sans-serif; line-height: 1.15;
      }
      .store-label-qr { flex: 0 0 auto; }
      .store-label-qr svg { display: block; shape-rendering: crispEdges; }
      .store-label-text { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; }
      .label-preview { display: inline-block; border: 1px dashed #999; transform-origin: top left; }
      @media print {
        html, body { margin: 0 !important; padding: 0 !important; background: #fff; }
        .no-print, .Toastify { display: none !important; }
        .label-print-page { padding: 0 !important; }
        .label-preview { border: none !important; transform: none !important; margin: 0 !important; }
      }
    `;

    return (
      <div className="label-print-page p-3">
        <style>{printCss}</style>

        <div className="no-print" style={{ maxWidth: 900 }}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h4 className="mb-0">{t("print.title")}</h4>
            <Link to="/scan-rules" className="btn btn-sm btn-outline-primary">{t("print.rulesLink")}</Link>
          </div>
          <p className="text-muted small">{t("print.help")}</p>

          <input
            ref={this.inputRef}
            className="form-control form-control-lg font-monospace mb-2"
            placeholder={t("print.scanPlaceholder")}
            value={raw}
            disabled={busy}
            onChange={(e) => this.setState({ raw: e.target.value })}
            onKeyDown={this.handleKeyDown}
          />
          {error && (
            <div className="alert alert-warning py-2">
              {error}{" "}
              <Link to="/scan-rules" className="alert-link">{t("print.makeRule")}</Link>
            </div>
          )}
          {message && <div className="alert alert-success py-2">{message}</div>}

          <div className="d-flex flex-wrap gap-3 align-items-center mb-3">
            <button type="button" className="btn btn-success" onClick={() => window.print()}>
              {t("print.print")}
            </button>
            <label className="form-check-label">
              <input type="checkbox" className="form-check-input me-1" checked={settings.autoPrint}
                onChange={(e) => this.updateSettings({ autoPrint: e.target.checked })} />
              {t("print.autoPrint")}
            </label>
            <button type="button" className="btn btn-sm btn-link"
              onClick={() => this.setState({ showSettings: !showSettings })}>
              {t("print.settings")} ({settings.widthMm}×{settings.heightMm} mm)
            </button>
            {isSample && <span className="badge bg-secondary">{t("print.sample")}</span>}
          </div>
          {showSettings && this.renderSettings()}
          <div className="small text-muted mb-2">{t("print.previewNote")}</div>
        </div>

        {/* 1:1 on paper; shown 2x on screen so it's readable. */}
        <div className="label-preview" style={{ transform: "scale(2)", marginBottom: `${settings.heightMm}mm` }}>
          {this.renderLabel()}
        </div>
      </div>
    );
  }
}

export default withTranslation("scanning")(LabelPrint);
