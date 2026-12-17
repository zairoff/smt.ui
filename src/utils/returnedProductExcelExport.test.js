import ExcelJS from "exceljs";
import i18n from "../i18n/i18n";
import { exportScannedBoardsToExcel } from "./returnedProductExcelExport";

// Builds the export and returns the workbook it would have downloaded.
async function runExport(boards, destination) {
  let blob;
  const createObjectURL = URL.createObjectURL;
  const revokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = (b) => {
    blob = b;
    return "blob:test";
  };
  URL.revokeObjectURL = () => {};
  const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  try {
    await exportScannedBoardsToExcel(boards, destination, i18n.t.bind(i18n));
  } finally {
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    click.mockRestore();
  }

  const buffer = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  if (process.env.EXPORT_SAMPLE_PATH) await workbook.xlsx.writeFile(process.env.EXPORT_SAMPLE_PATH);
  return workbook;
}

const sides = (cell) => Object.keys(cell.border || {}).sort().join(",");

beforeEach(() => i18n.changeLanguage("uz"));

test("matches the label layout used on the shop floor", async () => {
  const workbook = await runExport(
    [{ modelId: 7, modelName: "S55NUCH900_M10", serialCode: "3AGNE", sapCode: "SSBSMT55/30", count: 1 }],
    "Remontdan chiqish (omborga)"
  );
  const ws = workbook.getWorksheet("Platalar");

  expect(ws.model.merges.sort()).toEqual(["A1:E1", "A2:E2", "A6:E6", "A7:B7", "A8:E9", "D7:E7"].sort());
  expect(ws.getCell("A1").value).toBe("SMT Remontdan TV zavodga");
  expect(ws.getCell("A2").value).toBe("ARTEL TV platalar");
  expect(["A3", "B3", "C3", "D3"].map((a) => ws.getCell(a).value)).toEqual(["Modeli", "Seria raqami", "SAP", "Soni"]);
  expect(["A4", "B4", "C4", "D4", "E4"].map((a) => ws.getCell(a).value)).toEqual([
    "S55NUCH900_M10", "3AGNE", "SSBSMT55/30", 1, "dona",
  ]);
  expect(ws.getCell("A6").value).toBe("Remontdan chiqish (omborga)");
  expect(ws.getCell("C7").value).toMatch(/^BO3BPAT\n\d{1,2}\/\d{1,2}\/\d{4}$/);
  expect(ws.getCell("A8").value).toBe(
    "Muhim: TV asosiy platadagi partiya nomeriga qarab, ekranni tanlang. \nAks holda tasvir bilan bog`liq nuqsonlar yuzaga keladi."
  );

  // Borders: header A-D, data rows A-E (unit column too), the whole label row,
  // and a medium left/right/bottom border around the note (no top, as in the paper form).
  expect(sides(ws.getCell("D3"))).toBe("bottom,left,right,top");
  expect(sides(ws.getCell("E3"))).toBe("");
  expect(sides(ws.getCell("E4"))).toBe("bottom,left,right,top");
  expect(sides(ws.getCell("C7"))).toBe("bottom,left,right,top");
  expect(ws.getCell("A8").border.left.style).toBe("medium");
  expect(ws.getCell("E8").border.right.style).toBe("medium");
  expect(ws.getCell("C9").border.bottom.style).toBe("medium");
  expect(ws.getCell("A9").border.bottom.style).toBe("medium");
  expect(sides(ws.getCell("C8"))).toBe("");
});

test("puts the label rows after however many model rows there are", async () => {
  const workbook = await runExport(
    [
      { modelId: 1, modelName: "A", serialCode: "S1", sapCode: "P1", count: 2 },
      { modelId: 2, modelName: "B", serialCode: "S2", sapCode: "P2", count: 1 },
      { modelId: 1, modelName: "A", serialCode: "S1", sapCode: "P1", count: 3 },
    ],
    "X"
  );
  const ws = workbook.getWorksheet("Platalar");

  expect(ws.getCell("D4").value).toBe(5);
  expect(ws.getCell("A5").value).toBe("B");
  expect(ws.getCell("A7").value).toBe("X");
  expect(ws.model.merges).toContain("A9:E10");
});
