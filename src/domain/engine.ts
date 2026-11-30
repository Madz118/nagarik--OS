import type {
  AuditEntry,
  ChecklistItem,
  CivicCategory,
  CivicMemoryPattern,
  CivicVoiceBaselineDept,
  CivicVoiceFeedback,
  CitizenReport,
  ConsolidatedIncident,
  FusionGroup,
  HistoricalIncident,
  IncidentStatus,
  PriorityLevel,
  RiskAssessment,
  UrgencyLevel,
  WorkOrder,
} from './types';

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'on',
  'in',
  'at',
  'to',
  'of',
  'for',
  'with',
  'by',
  'is',
  'are',
  'was',
  'due',
  'very',
  'this',
  'that',
  'has',
  'have',
  'been',
]);

const CIVIC_SYNONYMS: Record<string, string> = {
  pothole: 'pothole',
  potholes: 'pothole',
  hole: 'pothole',
  crater: 'pothole',
  broken: 'damaged',
  damaged: 'damaged',
  damagedroad: 'damaged',
  slipping: 'hazard',
  dangerous: 'hazard',
  deep: 'severe',
  large: 'severe',
  entrance: 'crossing',
  gate: 'crossing',
  opposite: 'crossing',
  pedestrian: 'crossing',
  crossing: 'crossing',
  school: 'school',
  road: 'road',
  surface: 'road',
  street: 'road',
  drain: 'drainage',
  drainage: 'drainage',
  waterlogging: 'drainage',
  clogged: 'drainage',
  overflow: 'overflow',
  overflowing: 'overflow',
  streetlight: 'streetlight',
  lamp: 'streetlight',
  dark: 'streetlight',
  garbage: 'waste',
  trash: 'waste',
  waste: 'waste',
};

export function normalizeCivicTokens(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

  const tokens = new Set<string>();
  for (const word of cleaned) {
    tokens.add(CIVIC_SYNONYMS[word] ?? word);
  }
  return tokens;
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function normalizeLocalityCore(locality: string): string {
  return locality
    .toLowerCase()
    .replace(/ward\s*\d+/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function localitySimilarity(locA: string, locB: string): number {
  const coreA = normalizeLocalityCore(locA);
  const coreB = normalizeLocalityCore(locB);
  if (!coreA || !coreB) return 0;
  if (coreA === coreB) return 1;
  const tokensA = normalizeCivicTokens(coreA);
  const tokensB = normalizeCivicTokens(coreB);
  const wardA = locA.toLowerCase().match(/ward\s*(\d+)/)?.[1];
  const wardB = locB.toLowerCase().match(/ward\s*(\d+)/)?.[1];
  const tokenScore = jaccardSimilarity(tokensA, tokensB);
  if (wardA && wardB && wardA === wardB) {
    return Math.max(tokenScore, 0.72);
  }
  return tokenScore;
}

export function generateDeterministicId(prefix: string, existingIds: string[]): string {
  let maxNum = 1000;
  const regex = new RegExp(`^${prefix}-(\\d+)$`);
  for (const id of existingIds) {
    const match = id.match(regex);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export function compareReportPair(
  a: CitizenReport,
  b: CitizenReport
): { score: number; evidence: string[] } {
  const evidence: string[] = [];
  const categoryScore = a.category === b.category ? 1 : 0;
  if (categoryScore === 1) {
    evidence.push(`Exact category match: ${a.category}`);
  }

  const locScore = localitySimilarity(a.locality, b.locality);
  if (locScore >= 0.6) {
    evidence.push(`Matching locality corridor (${a.locality})`);
  }

  const textA = normalizeCivicTokens(`${a.title} ${a.description}`);
  const textB = normalizeCivicTokens(`${b.title} ${b.description}`);
  const descScore = jaccardSimilarity(textA, textB);
  const sharedConcepts = [...textA].filter((t) => textB.has(t));
  if (sharedConcepts.length > 0) {
    evidence.push(`Shared issue terms: ${sharedConcepts.slice(0, 5).join(', ')}`);
  }

  const hoursDiff =
    Math.abs(new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) /
    (1000 * 60 * 60);
  const timeScore = hoursDiff <= 72 ? Math.max(0, 1 - hoursDiff / 96) : 0;
  if (hoursDiff <= 48) {
    evidence.push(`Reported within ${Math.max(1, Math.round(hoursDiff))}h time window`);
  }

  const imageScore = a.imageDataUrl || a.imageCaption || b.imageDataUrl || b.imageCaption ? 1 : 0;
  if (a.imageCaption && b.imageCaption) {
    evidence.push('Both reports include visual field evidence');
  }

  const weighted =
    categoryScore * 0.25 +
    locScore * 0.32 +
    descScore * 0.28 +
    timeScore * 0.1 +
    imageScore * 0.05;

  return {
    score: Math.round(weighted * 100),
    evidence,
  };
}

export function detectDuplicateGroups(
  reports: CitizenReport[],
  existingGroups: FusionGroup[] = []
): FusionGroup[] {
  const inboxReports = reports.filter((r) => r.status === 'Inbox');
  const visited = new Set<string>();
  const detected: FusionGroup[] = [];

  for (let i = 0; i < inboxReports.length; i += 1) {
    const seed = inboxReports[i];
    if (visited.has(seed.id)) continue;

    const cluster: CitizenReport[] = [seed];
    const evidenceSet = new Set<string>();
    const pairScores: number[] = [];

    for (let j = i + 1; j < inboxReports.length; j += 1) {
      const candidate = inboxReports[j];
      if (visited.has(candidate.id)) continue;
      const comparison = compareReportPair(seed, candidate);
      if (comparison.score >= 62 && seed.category === candidate.category) {
        cluster.push(candidate);
        pairScores.push(comparison.score);
        for (const ev of comparison.evidence) evidenceSet.add(ev);
      }
    }

    if (cluster.length >= 2) {
      for (const r of cluster) visited.add(r.id);

      const sortedIds = cluster.map((r) => r.id).sort();
      const existingMatch = existingGroups.find(
        (g) =>
          g.reportIds.length === sortedIds.length &&
          [...g.reportIds].sort().every((id, idx) => id === sortedIds[idx])
      );

      if (existingMatch) {
        detected.push(existingMatch);
      } else {
        const avgConfidence =
          pairScores.length > 0
            ? Math.min(
                98,
                Math.round(pairScores.reduce((acc, s) => acc + s, 0) / pairScores.length)
              )
            : 75;

        const existingIds = [
          ...existingGroups.map((g) => g.id),
          ...detected.map((g) => g.id),
        ];

        const timestamps = cluster.map((r) => new Date(r.createdAt).getTime());
        const spanHours = Math.max(
          1,
          Math.round((Math.max(...timestamps) - Math.min(...timestamps)) / (1000 * 60 * 60))
        );
        const imageCount = cluster.filter((r) => r.imageCaption || r.imageDataUrl).length;
        const sharedTermCounts = new Map<string, number>();
        for (const rep of cluster) {
          for (const tok of normalizeCivicTokens(`${rep.title} ${rep.description}`)) {
            sharedTermCounts.set(tok, (sharedTermCounts.get(tok) ?? 0) + 1);
          }
        }
        const commonTerms = Array.from(sharedTermCounts.entries())
          .filter(([, count]) => count >= 2)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([term]) => term);

        const conciseEvidence = [
          `Exact category match: ${seed.category}`,
          `Matching locality corridor (${seed.locality})`,
          commonTerms.length > 0
            ? `Shared issue concepts across cluster: ${commonTerms.join(', ')}`
            : `Overlapping civic hazard phrasing`,
          `All ${cluster.length} reports submitted within a ${spanHours}h window`,
          ...(imageCount > 0
            ? [`${imageCount} of ${cluster.length} reports include visual field evidence`]
            : []),
        ];

        detected.push({
          id: generateDeterministicId('FUS', existingIds),
          reportIds: cluster.map((r) => r.id),
          category: seed.category,
          locality: seed.locality,
          suggestedTitle: `${seed.category} hazard consolidated at ${seed.locality}`,
          suggestedDescription: `Consolidated from ${cluster.length} citizen reports (${cluster
            .map((r) => r.id)
            .join(', ')}) describing overlapping ${seed.category.toLowerCase()} conditions at ${seed.locality}.`,
          confidence: avgConfidence,
          matchingEvidence: conciseEvidence,
          status: 'Pending Review',
        });
      }
    }
  }

  // Keep already reviewed historical groups (Approved/Rejected) visible for audit
  for (const prev of existingGroups) {
    if (prev.status !== 'Pending Review' && !detected.some((d) => d.id === prev.id)) {
      detected.push(prev);
    }
  }

  return detected;
}

const DEPARTMENT_BY_CATEGORY: Record<CivicCategory, string> = {
  'Roads and potholes': 'Roads & Surface Engineering Dept.',
  'Waste management': 'Solid Waste Operations Dept.',
  'Water supply and drainage': 'Stormwater & Water Supply Dept.',
  Streetlights: 'Public Lighting & Electrical Dept.',
  'Public safety': 'Traffic & Civic Safety Directorate',
  Sanitation: 'Urban Sanitation & Hygiene Dept.',
  'Other civic issues': 'General Municipal Maintenance Cell',
};

const CATEGORY_BASE_SCORE: Record<CivicCategory, number> = {
  'Public safety': 28,
  'Roads and potholes': 24,
  'Water supply and drainage': 22,
  Streetlights: 18,
  Sanitation: 17,
  'Waste management': 15,
  'Other civic issues': 12,
};

const URGENCY_SCORE: Record<UrgencyLevel, number> = {
  Critical: 30,
  High: 22,
  Medium: 14,
  Low: 6,
};

const TEAM_ROSTER: Record<string, { team: string; officer: string }> = {
  'Roads & Surface Engineering Dept.': {
    team: 'Rapid Asphalt Patching Unit B',
    officer: 'Er. Rajesh Kulkarni (Asst. Executive Engineer)',
  },
  'Solid Waste Operations Dept.': {
    team: 'Zone-3 Compactor & Clearance Squad',
    officer: 'Meenakshi Iyer (Sanitation Inspector)',
  },
  'Stormwater & Water Supply Dept.': {
    team: 'Hydro-Desilting & Pipeline Crew',
    officer: 'Er. Arvind Deshmukh (Hydraulic Engineer)',
  },
  'Public Lighting & Electrical Dept.': {
    team: 'High-Mast & Feeder Maintenance Van',
    officer: 'Sandeep Nair (Electrical Supervisor)',
  },
  'Traffic & Civic Safety Directorate': {
    team: 'Corridor Safety & Signage Unit',
    officer: 'Inspector Kavita Rao (Civic Safety)',
  },
  'Urban Sanitation & Hygiene Dept.': {
    team: 'Public Hygiene Response Team',
    officer: 'Prakash Verma (Health Officer)',
  },
  'General Municipal Maintenance Cell': {
    team: 'Ward Multi-Utility Squad',
    officer: 'Neha Sharma (Ward Coordinator)',
  },
};

export function evaluateRisk(params: {
  category: CivicCategory;
  locality: string;
  description: string;
  linkedReports: CitizenReport[];
}): RiskAssessment {
  const { category, locality, description, linkedReports } = params;
  const categoryScore = CATEGORY_BASE_SCORE[category] ?? 12;

  const urgencyOrder: UrgencyLevel[] = ['Low', 'Medium', 'High', 'Critical'];
  let highestUrgency: UrgencyLevel = 'Medium';
  for (const r of linkedReports) {
    if (urgencyOrder.indexOf(r.urgency) > urgencyOrder.indexOf(highestUrgency)) {
      highestUrgency = r.urgency;
    }
  }
  const urgencyScore = URGENCY_SCORE[highestUrgency];

  const reportCount = Math.max(1, linkedReports.length);
  const corroborationScore = Math.min(25, reportCount * 5);

  // Strictly inspect ONLY supplied text context; never invent nearby landmarks or demographics.
  const suppliedText = `${locality} ${description} ${linkedReports
    .map((r) => `${r.title} ${r.description}`)
    .join(' ')}`.toLowerCase();
  const sensitiveKeywords = [
    'school',
    'crossing',
    'pedestrian',
    'junction',
    'market',
    'hospital',
    'clinic',
    'bus',
    'slipping',
    'two-wheeler',
  ];
  const matchedContextTerms = sensitiveKeywords.filter((kw) => suppliedText.includes(kw));
  const contextScore = matchedContextTerms.length >= 2 ? 15 : matchedContextTerms.length === 1 ? 10 : 4;

  const score = Math.min(100, categoryScore + urgencyScore + corroborationScore + contextScore);

  let priority: PriorityLevel = 'Low';
  let suggestedResponseTime = '7 days';
  if (score >= 75) {
    priority = 'Critical';
    suggestedResponseTime = '4 hours';
  } else if (score >= 55) {
    priority = 'High';
    suggestedResponseTime = '24 hours';
  } else if (score >= 35) {
    priority = 'Medium';
    suggestedResponseTime = '72 hours';
  }

  const recommendedDepartment =
    DEPARTMENT_BY_CATEGORY[category] ?? 'General Municipal Maintenance Cell';

  const reasons: string[] = [
    `Category severity weight (${category}): +${categoryScore} pts`,
    `Highest citizen-reported urgency (${highestUrgency}): +${urgencyScore} pts`,
    `Independent signal corroboration (${reportCount} linked report${reportCount > 1 ? 's' : ''}): +${corroborationScore} pts`,
    matchedContextTerms.length > 0
      ? `Supplied location/hazard context (${matchedContextTerms.slice(0, 4).join(', ')}): +${contextScore} pts`
      : `Standard corridor baseline context: +${contextScore} pts`,
  ];

  const explanation = `Scored ${score}/100 (${priority} priority) based on ${reportCount} corroborating ${category.toLowerCase()} signal(s), ${highestUrgency.toLowerCase()} reported urgency, and supplied context at ${locality}. Recommended dispatch: ${recommendedDepartment} within ${suggestedResponseTime}.`;

  return {
    score,
    priority,
    autoPriority: priority,
    breakdown: {
      categoryScore,
      urgencyScore,
      corroborationScore,
      contextScore,
    },
    reasons,
    suggestedResponseTime,
    recommendedDepartment,
    explanation,
  };
}

export function buildChecklistForCategory(category: CivicCategory): ChecklistItem[] {
  const base: Record<CivicCategory, string[]> = {
    'Roads and potholes': [
      'Deploy safety cones & warning barricades around damaged stretch',
      'Inspect sub-base moisture & adjacent drainage grate',
      'Clean cavity, apply tack coat, and compact hot-mix asphalt',
      'Capture post-repair photo and reopen lane safely',
    ],
    'Water supply and drainage': [
      'Isolate valve or clear surface silt obstruction',
      'Flush storm drain / repair damaged joint',
      'Verify flow clearance and surface sanitation',
    ],
    'Waste management': [
      'Clear accumulated refuse and sanitize bin pad',
      'Restore collection vehicle schedule for corridor',
    ],
    Streetlights: [
      'Check feeder line and pole circuit breaker',
      'Replace faulty luminaire / photocell timer',
      'Verify dusk illumination across crossing',
    ],
    'Public safety': [
      'Conduct immediate site safety hazard cordon',
      'Install temporary signage / reflective markers',
      'Complete structural remediation and sign off',
    ],
    Sanitation: [
      'Perform mechanized washdown and disinfection',
      'Inspect nearby drainage outlet for blockage',
    ],
    'Other civic issues': [
      'Conduct initial field verification',
      'Execute corrective maintenance & document completion',
    ],
  };

  return (base[category] ?? base['Other civic issues']).map((label, idx) => ({
    id: `chk-${idx + 1}`,
    label,
    completed: false,
  }));
}

export function computeDeadlineFromSla(baseIso: string, slaText: string): string {
  const date = new Date(baseIso);
  const hoursMatch = slaText.match(/(\d+)\s*hour/i);
  const daysMatch = slaText.match(/(\d+)\s*day/i);
  if (hoursMatch) {
    date.setHours(date.getHours() + Number.parseInt(hoursMatch[1], 10));
  } else if (daysMatch) {
    date.setDate(date.getDate() + Number.parseInt(daysMatch[1], 10));
  } else {
    date.setHours(date.getHours() + 48);
  }
  return date.toISOString();
}

export function createWorkOrderFromIncident(params: {
  incidentId: string;
  category: CivicCategory;
  risk: RiskAssessment;
  existingWorkOrderIds: string[];
  nowIso: string;
}): WorkOrder {
  const department = params.risk.recommendedDepartment;
  const roster = TEAM_ROSTER[department] ?? {
    team: 'Ward Multi-Utility Squad',
    officer: 'Neha Sharma (Ward Coordinator)',
  };

  return {
    id: generateDeterministicId('WO', params.existingWorkOrderIds),
    incidentId: params.incidentId,
    department,
    assignedTeam: roster.team,
    assignedOfficer: roster.officer,
    responseDeadline: computeDeadlineFromSla(params.nowIso, params.risk.suggestedResponseTime),
    actionChecklist: buildChecklistForCategory(params.category),
    resolutionNotes: '',
  };
}

export function detectRecurrencePatterns(
  incidents: ConsolidatedIncident[],
  historicalIncidents: HistoricalIncident[]
): CivicMemoryPattern[] {
  const patterns: CivicMemoryPattern[] = [];

  // Group active/resolved incidents by normalized locality core
  const localityBuckets = new Map<string, ConsolidatedIncident[]>();
  for (const inc of incidents) {
    const core = normalizeLocalityCore(inc.locality);
    const list = localityBuckets.get(core) ?? [];
    list.push(inc);
    localityBuckets.set(core, list);
  }

  for (const [core, incList] of localityBuckets.entries()) {
    const matchingHistory = historicalIncidents.filter((h) => {
      const hCore = normalizeLocalityCore(h.locality);
      return hCore === core || localitySimilarity(h.locality, incList[0].locality) >= 0.7;
    });

    if (matchingHistory.length === 0) continue;

    // Look for direct same-category repeat OR connected Roads + Drainage pattern
    for (const primaryInc of incList) {
      const sameCategoryHist = matchingHistory.filter((h) => h.category === primaryInc.category);
      const crossCategoryRecords = [
        ...matchingHistory.filter((h) => h.category !== primaryInc.category),
        ...incList.filter((other) => other.id !== primaryInc.id && other.category !== primaryInc.category),
      ];

      if (sameCategoryHist.length > 0) {
        const connectedCats = Array.from(
          new Set(crossCategoryRecords.map((r) => r.category))
        ) as CivicCategory[];

        const timeline = [
          ...sameCategoryHist.map((h) => ({
            date: h.resolvedAt,
            recordId: h.id,
            recordType: 'Historical Resolved' as const,
            category: h.category,
            title: `${h.title} (Marked Resolved)`,
            status: 'Historically Resolved',
          })),
          ...matchingHistory
            .filter((h) => h.category !== primaryInc.category)
            .map((h) => ({
              date: h.reportedAt,
              recordId: h.id,
              recordType: 'Connected Signal' as const,
              category: h.category,
              title: h.title,
              status: 'Historical Record',
            })),
          ...incList
            .filter((other) => other.id !== primaryInc.id && other.category !== primaryInc.category)
            .map((other) => ({
              date: other.createdAt,
              recordId: other.id,
              recordType: 'Connected Signal' as const,
              category: other.category,
              title: other.title,
              status: other.status,
            })),
          {
            date: primaryInc.createdAt,
            recordId: primaryInc.id,
            recordType: 'Active Incident' as const,
            category: primaryInc.category,
            title: primaryInc.title,
            status: primaryInc.status,
          },
        ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const hasDrainageLink =
          (primaryInc.category === 'Roads and potholes' &&
            connectedCats.includes('Water supply and drainage')) ||
          (primaryInc.category === 'Water supply and drainage' &&
            connectedCats.includes('Roads and potholes'));

        patterns.push({
          id: `MEM-${primaryInc.id}`,
          label: 'Possible recurring pattern — investigation recommended.',
          locality: primaryInc.locality,
          primaryCategory: primaryInc.category,
          linkedHistoricalIds: sameCategoryHist.map((h) => h.id),
          linkedIncidentIds: [primaryInc.id],
          connectedCategories: connectedCats,
          timeline,
          patternSummary: hasDrainageLink
            ? `${primaryInc.category} reappeared at ${primaryInc.locality} after prior resolution (${sameCategoryHist.map((h) => h.id).join(', ')}), alongside nearby ${connectedCats.join(', ')} signals.`
            : `${primaryInc.category} reappeared at ${primaryInc.locality} following prior historical closure (${sameCategoryHist.map((h) => h.id).join(', ')}).`,
          investigationRecommendation: hasDrainageLink
            ? 'Joint Roads & Stormwater root-cause inspection recommended to check whether sub-surface water seepage or clogged drainage is weakening the roadbed. Root cause is not yet proven.'
            : 'Field engineering audit recommended to review prior repair durability, material grade, and site stress factors. Root cause is not yet proven.',
          preventiveMaintenanceSuggestion: hasDrainageLink
            ? 'Schedule pre-monsoon drain desilting, edge-seal waterproofing, and deeper base compaction before finalizing surface patching.'
            : 'Add corridor to 90-day preventive inspection checklist with post-repair thickness verification.',
        });
      }
    }
  }

  return patterns;
}

export interface GovernanceGapSummary {
  officiallyResolved: number;
  feedbackReceivedCount: number;
  missingFeedbackCount: number;
  citizenConfirmed: number;
  partiallyResolved: number;
  citizenUnresolved: number;
  gapRatePercent: number;
  byDepartment: {
    department: string;
    officiallyResolved: number;
    actuallyFixed: number;
    partiallyFixed: number;
    notFixed: number;
    gapPercent: number;
    flagged: boolean;
  }[];
  byNeighbourhood: {
    locality: string;
    officiallyResolved: number;
    actuallyFixed: number;
    partiallyFixed: number;
    notFixed: number;
    flagged: boolean;
  }[];
}

export function computeGovernanceGap(
  baselineStats: CivicVoiceBaselineDept[],
  liveFeedbacks: CivicVoiceFeedback[],
  incidents: ConsolidatedIncident[]
): GovernanceGapSummary {
  const deptMap = new Map<
    string,
    {
      officiallyResolved: number;
      actuallyFixed: number;
      partiallyFixed: number;
      notFixed: number;
    }
  >();

  const hoodMap = new Map<
    string,
    {
      officiallyResolved: number;
      actuallyFixed: number;
      partiallyFixed: number;
      notFixed: number;
    }
  >();

  for (const row of baselineStats) {
    const d = deptMap.get(row.department) ?? {
      officiallyResolved: 0,
      actuallyFixed: 0,
      partiallyFixed: 0,
      notFixed: 0,
    };
    d.officiallyResolved += row.officiallyResolved;
    d.actuallyFixed += row.actuallyFixed;
    d.partiallyFixed += row.partiallyFixed;
    d.notFixed += row.notFixed;
    deptMap.set(row.department, d);

    const h = hoodMap.get(row.locality) ?? {
      officiallyResolved: 0,
      actuallyFixed: 0,
      partiallyFixed: 0,
      notFixed: 0,
    };
    h.officiallyResolved += row.officiallyResolved;
    h.actuallyFixed += row.actuallyFixed;
    h.partiallyFixed += row.partiallyFixed;
    h.notFixed += row.notFixed;
    hoodMap.set(row.locality, h);
  }

  // Add newly resolved live incidents (not counted in baseline) to officially resolved count
  const liveResolvedIncidents = incidents.filter((inc) => inc.status === 'Resolved');
  for (const inc of liveResolvedIncidents) {
    const dept = inc.workOrder?.department ?? inc.risk.recommendedDepartment;
    const d = deptMap.get(dept) ?? {
      officiallyResolved: 0,
      actuallyFixed: 0,
      partiallyFixed: 0,
      notFixed: 0,
    };
    d.officiallyResolved += 1;
    deptMap.set(dept, d);

    const h = hoodMap.get(inc.locality) ?? {
      officiallyResolved: 0,
      actuallyFixed: 0,
      partiallyFixed: 0,
      notFixed: 0,
    };
    h.officiallyResolved += 1;
    hoodMap.set(inc.locality, h);
  }

  // Incorporate live citizen feedback entries (without treating missing feedback as dissatisfaction)
  for (const fb of liveFeedbacks) {
    const d = deptMap.get(fb.department) ?? {
      officiallyResolved: 0,
      actuallyFixed: 0,
      partiallyFixed: 0,
      notFixed: 0,
    };
    if (fb.outcome === 'Actually fixed') d.actuallyFixed += 1;
    else if (fb.outcome === 'Partially fixed') d.partiallyFixed += 1;
    else d.notFixed += 1;
    deptMap.set(fb.department, d);

    const h = hoodMap.get(fb.locality) ?? {
      officiallyResolved: 0,
      actuallyFixed: 0,
      partiallyFixed: 0,
      notFixed: 0,
    };
    if (fb.outcome === 'Actually fixed') h.actuallyFixed += 1;
    else if (fb.outcome === 'Partially fixed') h.partiallyFixed += 1;
    else h.notFixed += 1;
    hoodMap.set(fb.locality, h);
  }

  let officiallyResolved = 0;
  let citizenConfirmed = 0;
  let partiallyResolved = 0;
  let citizenUnresolved = 0;

  const byDepartment = Array.from(deptMap.entries()).map(([department, counts]) => {
    officiallyResolved += counts.officiallyResolved;
    citizenConfirmed += counts.actuallyFixed;
    partiallyResolved += counts.partiallyFixed;
    citizenUnresolved += counts.notFixed;
    const responded = counts.actuallyFixed + counts.partiallyFixed + counts.notFixed;
    const gapCases = counts.partiallyFixed + counts.notFixed;
    const gapPercent = responded > 0 ? Math.round((gapCases / responded) * 100) : 0;
    return {
      department,
      ...counts,
      gapPercent,
      flagged: responded >= 5 && gapPercent >= 40,
    };
  });

  const byNeighbourhood = Array.from(hoodMap.entries()).map(([locality, counts]) => {
    const responded = counts.actuallyFixed + counts.partiallyFixed + counts.notFixed;
    const gapCases = counts.partiallyFixed + counts.notFixed;
    const gapPercent = responded > 0 ? Math.round((gapCases / responded) * 100) : 0;
    return {
      locality,
      ...counts,
      flagged: responded >= 5 && gapPercent >= 40,
    };
  });

  const feedbackReceivedCount = citizenConfirmed + partiallyResolved + citizenUnresolved;
  const missingFeedbackCount = Math.max(0, officiallyResolved - feedbackReceivedCount);
  const gapRatePercent =
    feedbackReceivedCount > 0
      ? Math.round(((partiallyResolved + citizenUnresolved) / feedbackReceivedCount) * 100)
      : 0;

  return {
    officiallyResolved,
    feedbackReceivedCount,
    missingFeedbackCount,
    citizenConfirmed,
    partiallyResolved,
    citizenUnresolved,
    gapRatePercent,
    byDepartment,
    byNeighbourhood,
  };
}

export interface DashboardMetrics {
  totalReports: number;
  consolidatedIncidents: number;
  potentialDuplicateReports: number;
  criticalAndHighIncidents: number;
  activeWorkOrders: number;
  resolvedIncidents: number;
  recurringAlertsCount: number;
  feedbackConfirmedRate: number;
  priorityDistribution: { label: PriorityLevel; count: number }[];
  categoryDistribution: { category: CivicCategory; count: number }[];
  statusDistribution: { status: IncidentStatus; count: number }[];
  recentActivity: AuditEntry[];
}

export function computeDashboardMetrics(params: {
  reports: CitizenReport[];
  fusionGroups: FusionGroup[];
  incidents: ConsolidatedIncident[];
  historicalIncidents: HistoricalIncident[];
  baselineVoiceStats: CivicVoiceBaselineDept[];
  feedbacks: CivicVoiceFeedback[];
}): DashboardMetrics {
  const {
    reports,
    fusionGroups,
    incidents,
    historicalIncidents,
    baselineVoiceStats,
    feedbacks,
  } = params;

  const pendingFusionGroups = fusionGroups.filter((g) => g.status === 'Pending Review');
  const potentialDuplicateReports = pendingFusionGroups.reduce(
    (sum, g) => sum + g.reportIds.length,
    0
  );

  const criticalAndHighIncidents = incidents.filter(
    (inc) => inc.risk.priority === 'Critical' || inc.risk.priority === 'High'
  ).length;

  const activeWorkOrders = incidents.filter(
    (inc) => inc.workOrder && inc.status !== 'Resolved'
  ).length;

  const resolvedIncidents = incidents.filter((inc) => inc.status === 'Resolved').length;

  const recurrencePatterns = detectRecurrencePatterns(incidents, historicalIncidents);
  const voiceGap = computeGovernanceGap(baselineVoiceStats, feedbacks, incidents);
  const feedbackConfirmedRate =
    voiceGap.feedbackReceivedCount > 0
      ? Math.round((voiceGap.citizenConfirmed / voiceGap.feedbackReceivedCount) * 100)
      : 0;

  const priorities: PriorityLevel[] = ['Critical', 'High', 'Medium', 'Low'];
  const priorityDistribution = priorities.map((p) => ({
    label: p,
    count: incidents.filter((inc) => inc.risk.priority === p).length,
  }));

  const categoryCounts = new Map<CivicCategory, number>();
  for (const r of reports) {
    categoryCounts.set(r.category, (categoryCounts.get(r.category) ?? 0) + 1);
  }
  const categoryDistribution = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const statuses: IncidentStatus[] = [
    'Reported',
    'Under review',
    'Assigned',
    'In progress',
    'Resolved',
    'Reopened',
  ];
  const statusDistribution = statuses.map((status) => ({
    status,
    count: incidents.filter((inc) => inc.status === status).length,
  }));

  const recentActivity = incidents
    .flatMap((inc) => inc.auditTrail)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8);

  return {
    totalReports: reports.length,
    consolidatedIncidents: incidents.length,
    potentialDuplicateReports,
    criticalAndHighIncidents,
    activeWorkOrders,
    resolvedIncidents,
    recurringAlertsCount: recurrencePatterns.length,
    feedbackConfirmedRate,
    priorityDistribution,
    categoryDistribution,
    statusDistribution,
    recentActivity,
  };
}
