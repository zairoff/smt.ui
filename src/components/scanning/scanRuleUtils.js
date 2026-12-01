// Mirrors SMT.Domain.Scanning.ScanRuleType (serialized as numbers).
export const RULE_TYPE = { SPLIT: 0, POSITION: 1, REGEX: 2 };

// The keyboard-wedge scanner turns the label's full-width '；' into '»' (its GBK trail byte), so
// these three always travel together - choosing one of them in the editor picks the whole group.
export const SEMICOLON_GROUP = "；;»";

// Characters suppliers use between label fields, in the order they are offered.
const SEPARATOR_CANDIDATES = ["；", ";", "»", "@", "|", "*", "&", "$", "#", ",", "/", "-", "_", " ", "\t"];

// Separators found in a scan, with '；' / ';' / '»' folded into one group.
export function detectSeparators(raw) {
  const text = raw || "";
  const found = [];

  if ([...SEMICOLON_GROUP].some((c) => text.includes(c))) found.push(SEMICOLON_GROUP);

  SEPARATOR_CANDIDATES.filter((c) => !SEMICOLON_GROUP.includes(c) && text.includes(c)).forEach((c) =>
    found.push(c)
  );

  return found;
}

// Same split as ScanRuleEngine.ExtractSplit on the backend: every character of `separators` splits.
export function splitSegments(raw, separators, removeEmpty) {
  const text = raw || "";
  const seps = [...(separators || "")];
  if (seps.length === 0) return [text];

  const fields = [];
  let current = "";
  for (const ch of text) {
    if (seps.includes(ch)) {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);

  return removeEmpty ? fields.filter((f) => f.length > 0) : fields;
}

// A readable name for a separator set: spaces, tabs and the semicolon group spelled out.
export function separatorLabel(separators) {
  if (separators === SEMICOLON_GROUP) return "； ; »";
  return [...(separators || "")]
    .map((c) => (c === " " ? "space" : c === "\t" ? "tab" : c))
    .join(" ");
}

// Shows characters that are invisible or easy to confuse in a raw scan.
export function visualizeRaw(raw) {
  return (raw || "").replace(/\t/g, "⇥").replace(/­/g, "·");
}

// Rule defaults for "make a rule from this scan": split by the first separator found, field 2.
export function draftFromScan(raw) {
  const separators = detectSeparators(raw);
  if (separators.length === 0) {
    return { type: RULE_TYPE.POSITION, start: 1, length: Math.min(11, (raw || "").length || 1) };
  }
  return { type: RULE_TYPE.SPLIT, separators: separators[0], fieldIndex: 2, removeEmptyFields: separators[0] === " " };
}

export function ruleSummary(rule) {
  switch (rule.type) {
    case RULE_TYPE.SPLIT:
      return `split by ${separatorLabel(rule.separators)} → field ${rule.fieldIndex}`;
    case RULE_TYPE.POSITION:
      return `characters ${rule.start}–${rule.start + rule.length - 1}`;
    case RULE_TYPE.REGEX:
      return `regex ${rule.pattern}`;
    default:
      return "";
  }
}
