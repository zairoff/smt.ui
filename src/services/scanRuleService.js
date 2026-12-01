import config from "../appConfig";
import http from "./httpService";

// Reel label scan rules (backend ScanRuleController).
const endPoint = config.apiUrl + "scanRule";

export function getScanRules() {
  return http.get(endPoint);
}

export function createScanRule(rule) {
  return http.post(endPoint, rule);
}

export function updateScanRule(id, rule) {
  return http.put(`${endPoint}/${id}`, rule);
}

export function deleteScanRule(id) {
  return http.delete(`${endPoint}/${id}`);
}

// { raw, source } -> { found, component, printPartNumber, ruleName, message, ... }. Unmatched scans are recorded.
export function resolveScan(raw, source = "smt-ui") {
  return http.post(`${endPoint}/resolve`, { raw, source });
}

// Dry run. With `rule`, only that draft rule is tried; without it, every active rule (step by step).
export function testScan(raw, rule) {
  return http.post(`${endPoint}/test`, { raw, rule: rule || null });
}

export function getUnmatchedScans(includeClosed = false) {
  return http.get(`${endPoint}/unmatched?includeClosed=${includeClosed}`);
}

export function dismissUnmatchedScan(id) {
  return http.post(`${endPoint}/unmatched/${id}/dismiss`);
}
