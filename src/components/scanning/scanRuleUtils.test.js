import { detectSeparators, splitSegments, draftFromScan, RULE_TYPE, SEMICOLON_GROUP } from "./scanRuleUtils";

// Real scan from the store: the scanner typed the label's '；' as '»'.
const MANGLED =
  "AA01345988A00010003»850043958»R-Ì¨çÐGDHI1005CR18JTF$SDCL1005CR18JTDF$­»2026-04-25»45948»10000»DGACR60102KHB";

test("detects the semicolon group first, then the other separators", () => {
  expect(detectSeparators(MANGLED)).toEqual([SEMICOLON_GROUP, "$", "-"]);
  expect(detectSeparators("RC0402@R0001@A1")).toEqual(["@"]);
  expect(detectSeparators("ABC")).toEqual([]);
});

test("splits like the backend, field 2 is the part number", () => {
  const fields = splitSegments(MANGLED, SEMICOLON_GROUP, false);
  expect(fields[1]).toBe("850043958");
  expect(fields).toHaveLength(7);
});

test("removeEmpty collapses repeated separators", () => {
  expect(splitSegments("A   B  C", " ", true)).toEqual(["A", "B", "C"]);
  expect(splitSegments("A  B", " ", false)).toEqual(["A", "", "B"]);
});

test("draft from scan picks a split rule on field 2", () => {
  expect(draftFromScan(MANGLED)).toMatchObject({ type: RULE_TYPE.SPLIT, separators: SEMICOLON_GROUP, fieldIndex: 2 });
  expect(draftFromScan("ABCDEFGHIJKLMNOP").type).toBe(RULE_TYPE.POSITION);
});
