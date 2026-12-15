import React, { Component } from "react";
import NavBar from "./components/navbar";
import { Route, Routes, useLocation } from "react-router-dom";
import ProductForm from "./components/forms/productForm";
import ModelForm from "./components/forms/modelForm";
import BrandForm from "./components/forms/brandForm";
import ProductBrandForm from "./components/forms/productBrandForm";
import Login from "./components/forms/login";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Register from "./components/forms/register";
import { getCurrentUser } from "./services/authToken";
import DefectForm from "./components/forms/defectForm";
import LineForm from "./components/forms/lineForm";
import LineDefectForm from "./components/forms/lineDefectForm";
import DepartmentForm from "./components/forms/departmentForm";
import EmployeeDashboard from "./components/forms/employee/employeeDashboard";
import EmployeeAdd from "./components/forms/employee/employeeAdd";
import Report from "./components/reports/report";
import EmployeeEdit from "./components/forms/employee/employeeEdit";
import MachineForm from "./components/forms/machineForm";
import MachineRepairForm from "./components/forms/machineRepairForm";
import PcbRepairerForm from "./components/forms/pcbRepairerForm";
import MachineRepairerForm from "./components/forms/machineRepairerForm";
import MachineDashborad from "./components/machineDashboard";
import MachineHistory from "./components/machineHistory";
import PcbReport from "./components/reports/pcbReport";
import StaticsForm from "./components/statics/staticsForm";
import PlanQualityStatics from "./components/statics/planQualityStatics";
import Logout from "./components/forms/logout";
import FtqReport from "./components/reports/ftqReport";
import Repair from "./components/reports/repair";
import Plan from "./components/forms/planForm";
import PlanActivityForm from "./components/forms/PlanActivityForm";
import PlanActivityEditForm from "./components/forms/planActivityEditForm";
import DetailedReport from "./components/reports/detailedReport";
import GroupByStaticsForm from "./components/statics/groupByStaticsForm";
import RepairHistory from "./components/reports/repairHistory";
import ModelEditForm from "./components/forms/modelEditForm";
import ReadyProductImportForm from "./components/ready-product/readyProductImportForm";
import ReadyProductExportForm from "./components/ready-product/readyProductExportForm";
import ReadyProducExportDetailForm from "./components/ready-product/readyProducExportDetailForm";
import ReadyProductReport from "./components/ready-product/readyProductReport";
import DetailedReadyProductReport from "./components/ready-product/detailedReadyProductReport";
import PlanActivityReport from "./components/forms/planActivityReport";
import ReturnProductImport from "./components/return-product/returnProductImport";
import ReturnProductExport from "./components/return-product/returnProductExport";
import ReturnProducExportDetail from "./components/return-product/returnProducExportDetail";
import ReturnProductTransactions from "./components/return-product/returnProductTransactions";
import ReturnProductReport from "./components/return-product/returnProductReport";
import ReadyProductTransactions from "./components/ready-product/readyProductTransactions";
import ReadyProductTransactionsDetailed from "./components/ready-product/readyProductTransactionsDetailed";
import HourlyPlan from "./components/forms/hourlyPlan";
import ComponentBulkImport from "./components/store/componentBulkImport";
import ComponentPrint from "./components/store/componentPrint";
import ComponentAdd from "./components/store/componentAdd";
import ComponentConnectToComponent from "./components/store/componentConnectToComponent";
import ComponentRequestAdd from "./components/store/componentRequestAdd";
import ComponentRequestFulfill from "./components/store/componentRequestFulfill";
import ComponentRequestReport from "./components/store/componentRequestReport";
import QrReader from "./components/board-flow/qrReader";
import BoardReport from "./components/board-flow/boardReport";
import BoardStatistics from "./components/board-flow/boardStatistics";
import QrReaderV2 from "./components/board-flow/v2/qrReaderV2";
import BoardReportV2 from "./components/board-flow/v2/boardReportV2";
import LineFlowBoard from "./components/board-flow/v2/lineFlowBoard";
import InstructionPositionForm from "./components/forms/instructionPositionForm";
import LineActiveModelForm from "./components/forms/lineActiveModelForm";
import ModelInstructionForm from "./components/forms/modelInstructionForm";
import InstructionDisplay from "./components/pcb-instruction/instructionDisplay";
import RepairAuditScan from "./components/repair-audit/repairAuditScan";
import RepairAuditReport from "./components/repair-audit/repairAuditReport";
import LineMachinePage from "./components/feeder/lineMachinePage";
import SlotLabelPrint from "./components/feeder/slotLabelPrint";
import FeederSetupList from "./components/feeder/feederSetupList";
import FeederSetupImport from "./components/feeder/feederSetupImport";
import FeederSetupDetail from "./components/feeder/feederSetupDetail";
import FeederStation from "./components/feeder/feederStation";
import FeederStationPicker from "./components/feeder/feederStationPicker";
import DataAssistant from "./components/assistant/dataAssistant";
import Documents from "./components/documents/documents";
import DocumentStaff from "./components/documents/documentStaff";
import ScanRules from "./components/scanning/scanRules";
import LabelPrint from "./components/scanning/labelPrint";

// The kiosk display page runs unattended on Raspberry Pi screens, where any
// app chrome (navbar, login link) is unwanted, so it renders bare. The
// instruction-position/line-active-model/model-instruction admin pages are
// normal app pages and keep the navbar. The slot sticker sheet is bare so it
// prints without the navbar, and the feeder operator station (/feeder-station/:lineId)
// runs full-screen on the line PC; its line picker (/feeder-station) keeps the navbar.
// The store label page (/label-print) is bare so only the label reaches the printer.
const BARE_ROUTE_PREFIXES = [
  "/instruction-display",
  "/feeder-slot-labels",
  "/feeder-station/",
  "/label-print",
];

const AppChrome = ({ user, children }) => {
  const location = useLocation();
  const bare = BARE_ROUTE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  if (bare) return <>{children}</>;

  return (
    <React.Fragment>
      <NavBar user={user} />
      <main className="container mt-4">{children}</main>
    </React.Fragment>
  );
};

class App extends Component {
  state = {};

  componentDidMount() {
    this.loadUser();
    // Tokens are long-lived (the backend's AppSettings:TokenLifetimeDays), but still
    // re-check periodically so an expired session or a logout in another tab shows up.
    this.expiryTimer = setInterval(this.loadUser, 60 * 1000);
  }

  componentWillUnmount() {
    clearInterval(this.expiryTimer);
  }

  loadUser = () => {
    const user = getCurrentUser();
    if ((user && user.exp) !== (this.state.user && this.state.user.exp))
      this.setState({ user });
  };

  render() {
    const { user } = this.state;
    const authorized = user !== "" && user != undefined;
    return (
      <React.Fragment>
        <ToastContainer />
        <AppChrome user={user}>
          <Routes>
            <>
              <Route path="/product" element={<ProductForm />} />
              <Route path="/brand" element={<BrandForm />} />
              <Route path="/productBrand" element={<ProductBrandForm />} />
              <Route path="/model" element={<ModelForm />} />
              <Route path="/model-edit/:id" element={<ModelEditForm />} />
              <Route path="/defect" element={<DefectForm />} />
              <Route path="/line" element={<LineForm />} />
              <Route path="/lineDefect" element={<LineDefectForm />} />
              <Route path="/department" element={<DepartmentForm />} />
              <Route
                path="/employee-dashboard"
                element={<EmployeeDashboard />}
              />
              <Route path="/employee-add" element={<EmployeeAdd />} />
              <Route path="/employee-edit/:empId" element={<EmployeeEdit />} />
              <Route path="/pcb-repairer" element={<PcbRepairerForm />} />
              <Route
                path="/machine-repairer"
                element={<MachineRepairerForm />}
              />
              <Route path="/machine" element={<MachineForm />} />

              <Route path="/report" element={<Report />} />
              <Route path="/pcb-repair" element={<Repair />} />
              <Route path="/repair-audit-scan" element={<RepairAuditScan />} />
              <Route
                path="/repair-audit-report"
                element={<RepairAuditReport />}
              />
              <Route path="/machine-repair" element={<MachineRepairForm />} />
              <Route path="/machine-dashboard" element={<MachineDashborad />} />
              <Route path="/pcb-report" element={<PcbReport />} />
              <Route path="/statics" element={<GroupByStaticsForm />} />
              <Route path="/dashboard" element={<StaticsForm />} />
              <Route
                path="/statics-chart"
                element={<PlanQualityStatics />}
              />
              <Route path="/ftq" element={<FtqReport />} />
              <Route path="/assistant" element={<DataAssistant user={user} />} />
              <Route path="/documents" element={<Documents user={user} />} />
              <Route path="/documents/staff" element={<DocumentStaff user={user} />} />
              <Route path="*" element={<FtqReport />} />
              <Route path="/plan" element={<Plan />} />
              <Route
                path="/machine-history/:machineId"
                element={<MachineHistory />}
              />
              <Route path="/plan-activity" element={<PlanActivityForm />} />
              <Route
                path="/plan-activity-report"
                element={<PlanActivityReport />}
              />
              <Route
                path="/plan-activity/:id"
                element={<PlanActivityEditForm />}
              />
              <Route path="/detailed" element={<DetailedReport />} />
              <Route path="/repair-history" element={<RepairHistory />} />
              <Route
                path="/ready-product-import"
                element={
                  <ReadyProductImportForm user={user} authorized={authorized} />
                }
              />
              <Route
                path="/ready-product-export"
                element={
                  <ReadyProductExportForm user={user} authorized={authorized} />
                }
              />
              <Route
                path="/ready-product-export/:id"
                element={<ReadyProducExportDetailForm />}
              />
              <Route
                path="/ready-product-report"
                element={<ReadyProductReport />}
              />
              <Route
                path="/ready-product-detailed"
                element={<DetailedReadyProductReport />}
              />

              <Route
                path="/ready-product-transactions"
                element={<ReadyProductTransactions user={user} />}
              />

              <Route
                path="/ready-product-transactions/:id"
                element={<ReadyProductTransactionsDetailed />}
              />

              <Route
                path="/returned-product-import"
                element={<ReturnProductImport user={user} />}
              />

              <Route
                path="/returned-product-export"
                element={<ReturnProductExport user={user} />}
              />

              <Route
                path="/returned-product-export/:id"
                element={<ReturnProducExportDetail />}
              />

              <Route
                path="/returned-product-transactions"
                element={<ReturnProductTransactions user={user} />}
              />

              <Route
                path="/returned-product-report"
                element={<ReturnProductReport />}
              />

              <Route path="/component" element={<ComponentAdd />} />

              <Route
                path="/component-connect"
                element={<ComponentConnectToComponent />}
              />

              <Route
                path="/component-import"
                element={<ComponentBulkImport />}
              />

              <Route
                path="/component-request"
                element={<ComponentRequestAdd />}
              />

              <Route
                path="/component-request-fulfill"
                element={<ComponentRequestFulfill />}
              />

              <Route
                path="/component-request-report"
                element={<ComponentRequestReport />}
              />

              <Route path="/qr-reader-add" element={<QrReader />} />
              <Route path="/board-report" element={<BoardReport />} />
              <Route path="/board-flow" element={<BoardStatistics />} />
              <Route path="/qr-reader-v2-add" element={<QrReaderV2 />} />
              <Route path="/board-report-v2" element={<BoardReportV2 />} />
              <Route path="/board-flow-v2" element={<LineFlowBoard />} />

              <Route
                path="/instruction-position"
                element={<InstructionPositionForm />}
              />
              <Route
                path="/line-active-model"
                element={<LineActiveModelForm />}
              />
              <Route
                path="/model-instruction"
                element={<ModelInstructionForm />}
              />
              <Route
                path="/instruction-display/:positionId"
                element={<InstructionDisplay />}
              />

              <Route path="/feeder-setup" element={<FeederSetupList />} />
              <Route
                path="/feeder-setup-import"
                element={<FeederSetupImport />}
              />
              <Route
                path="/feeder-setup/:id"
                element={<FeederSetupDetail />}
              />
              <Route
                path="/feeder-machine"
                element={<LineMachinePage />}
              />
              <Route
                path="/feeder-slot-labels/:lineId"
                element={<SlotLabelPrint />}
              />
              <Route path="/feeder-station" element={<FeederStationPicker />} />
              <Route
                path="/feeder-station/:lineId"
                element={<FeederStation />}
              />

              <Route path="/component-print" element={<ComponentPrint />} />
              <Route path="/scan-rules" element={<ScanRules />} />
              <Route path="/label-print" element={<LabelPrint />} />

              <Route path="/plan-hourly" element={<HourlyPlan />} />

              <Route path="/logout" element={<Logout />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </>
          </Routes>
        </AppChrome>
      </React.Fragment>
    );
  }
}

export default App;
