import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  computeGovernanceGap,
  createWorkOrderFromIncident,
  detectDuplicateGroups,
  detectRecurrencePatterns,
  evaluateRisk,
  generateDeterministicId,
} from './engine';
import { createInitialState, SIGNATURE_LOCALITY } from './seedData';

test('detectDuplicateGroups clusters the 5 signature pothole reports at the school crossing', () => {
  const state = createInitialState();
  const groups = detectDuplicateGroups(state.reports, []);
  assert.equal(groups.length, 1);
  const sigGroup = groups[0];
  assert.equal(sigGroup.reportIds.length, 5);
  assert.deepEqual(
    [...sigGroup.reportIds].sort(),
    ['SIG-1001', 'SIG-1002', 'SIG-1003', 'SIG-1004', 'SIG-1005']
  );
  assert.equal(sigGroup.locality, SIGNATURE_LOCALITY);
  assert.ok(sigGroup.confidence >= 65, `Expected confidence >= 65, got ${sigGroup.confidence}`);
  assert.equal(sigGroup.status, 'Pending Review');
});

test('evaluateRisk scores corroborated school crossing pothole as Critical/High with deterministic reasons', () => {
  const state = createInitialState();
  const fiveReports = state.reports.filter((r) => r.isSignatureDemo);
  const risk = evaluateRisk({
    category: 'Roads and potholes',
    locality: SIGNATURE_LOCALITY,
    description: 'Consolidated pothole hazard at school pedestrian crossing.',
    linkedReports: fiveReports,
  });
  assert.ok(risk.score >= 75, `Expected Critical score >= 75, got ${risk.score}`);
  assert.equal(risk.priority, 'Critical');
  assert.equal(risk.recommendedDepartment, 'Roads & Surface Engineering Dept.');
  assert.equal(risk.reasons.length, 4);
});

test('createWorkOrderFromIncident creates structured checklist and officer assignment', () => {
  const state = createInitialState();
  const fiveReports = state.reports.filter((r) => r.isSignatureDemo);
  const risk = evaluateRisk({
    category: 'Roads and potholes',
    locality: SIGNATURE_LOCALITY,
    description: 'School crossing pothole',
    linkedReports: fiveReports,
  });
  const wo = createWorkOrderFromIncident({
    incidentId: 'INC-2004',
    category: 'Roads and potholes',
    risk,
    existingWorkOrderIds: ['WO-3001', 'WO-3002', 'WO-3003'],
    nowIso: '2026-11-30T09:30:00.000Z',
  });
  assert.equal(wo.id, 'WO-3004');
  assert.equal(wo.department, 'Roads & Surface Engineering Dept.');
  assert.ok(wo.actionChecklist.length >= 3);
  assert.equal(wo.actionChecklist[0].completed, false);
});

test('detectRecurrencePatterns links new school crossing pothole with historical repair and drainage signal', () => {
  const state = createInitialState();
  const fiveReports = state.reports.filter((r) => r.isSignatureDemo);
  const risk = evaluateRisk({
    category: 'Roads and potholes',
    locality: SIGNATURE_LOCALITY,
    description: 'School crossing pothole',
    linkedReports: fiveReports,
  });

  const newIncident = {
    id: 'INC-2004',
    title: 'Consolidated pothole at Vidyanagar School Crossing',
    description: '5 citizen reports merged.',
    category: 'Roads and potholes' as const,
    locality: SIGNATURE_LOCALITY,
    status: 'Resolved' as const,
    sourceReportIds: fiveReports.map((r) => r.id),
    createdAt: '2026-11-30T09:30:00.000Z',
    updatedAt: '2026-11-30T10:00:00.000Z',
    risk,
    auditTrail: [],
    evidenceThumbnails: [],
  };

  const patterns = detectRecurrencePatterns(
    [...state.incidents, newIncident],
    state.historicalIncidents
  );
  const vidyanagarPattern = patterns.find((p) => p.linkedIncidentIds.includes('INC-2004'));
  assert.ok(vidyanagarPattern, 'Expected recurrence pattern for INC-2004');
  assert.equal(
    vidyanagarPattern.label,
    'Possible recurring pattern — investigation recommended.'
  );
  assert.ok(vidyanagarPattern.linkedHistoricalIds.includes('HIST-901'));
  assert.ok(vidyanagarPattern.connectedCategories.includes('Water supply and drainage'));
});

test('computeGovernanceGap preserves 90 -> 43/35/12 Roads Dept figures and excludes missing feedback from dissatisfaction', () => {
  const state = createInitialState();
  const gap = computeGovernanceGap(state.baselineVoiceStats, [], state.incidents);
  const roads = gap.byDepartment.find(
    (d) => d.department === 'Roads & Surface Engineering Dept.'
  );
  assert.ok(roads);
  assert.equal(roads.officiallyResolved, 90);
  assert.equal(roads.actuallyFixed, 43);
  assert.equal(roads.partiallyFixed, 35);
  assert.equal(roads.notFixed, 12);
  assert.equal(roads.flagged, true);
  // Missing feedback count should not inflate partiallyFixed or notFixed
  assert.ok(gap.missingFeedbackCount >= 0);
});

test('computeDashboardMetrics derives accurate counts from state', () => {
  const state = createInitialState();
  const metrics = computeDashboardMetrics(state);
  assert.equal(metrics.totalReports, 9);
  assert.equal(metrics.potentialDuplicateReports, 5);
  assert.equal(metrics.consolidatedIncidents, 3);
  assert.equal(generateDeterministicId('SIG', state.reports.map((r) => r.id)), 'SIG-1010');
});
