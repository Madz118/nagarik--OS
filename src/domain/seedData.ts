import {
  buildChecklistForCategory,
  detectDuplicateGroups,
  evaluateRisk,
} from './engine';
import type {
  CivicVoiceBaselineDept,
  CitizenReport,
  ConsolidatedIncident,
  HistoricalIncident,
  NagarikState,
} from './types';

export const SIGNATURE_LOCALITY = 'Vidyanagar School Crossing, Ward 14';

export function createInitialReports(): CitizenReport[] {
  return [
    {
      id: 'SIG-1001',
      title: 'Pothole right outside school main gate',
      description: 'Large pothole near school entrance.',
      category: 'Roads and potholes',
      locality: SIGNATURE_LOCALITY,
      urgency: 'High',
      createdAt: '2026-11-30T07:15:00.000Z',
      reporterLabel: 'Citizen #A412',
      imageCaption: 'Road crater near crosswalk apron (simulated evidence)',
      status: 'Inbox',
      isSignatureDemo: true,
    },
    {
      id: 'SIG-1002',
      title: 'Broken asphalt at school crossing gate',
      description: 'Road surface broken near the school gate.',
      category: 'Roads and potholes',
      locality: SIGNATURE_LOCALITY,
      urgency: 'High',
      createdAt: '2026-11-30T07:48:00.000Z',
      reporterLabel: 'Citizen #B198',
      imageCaption: 'Cracked asphalt edge beside zebra line (simulated evidence)',
      status: 'Inbox',
      isSignatureDemo: true,
    },
    {
      id: 'SIG-1003',
      title: 'Road hazard opposite Vidyanagar school',
      description: 'Dangerous hole on the road opposite the school.',
      category: 'Roads and potholes',
      locality: SIGNATURE_LOCALITY,
      urgency: 'Critical',
      createdAt: '2026-11-30T08:10:00.000Z',
      reporterLabel: 'Citizen #C704',
      status: 'Inbox',
      isSignatureDemo: true,
    },
    {
      id: 'SIG-1004',
      title: 'Two-wheelers skidding at school crossing',
      description: 'Two-wheeler slipping near the school crossing due to damaged road.',
      category: 'Roads and potholes',
      locality: SIGNATURE_LOCALITY,
      urgency: 'Critical',
      createdAt: '2026-11-30T08:35:00.000Z',
      reporterLabel: 'Citizen #D520',
      imageCaption: 'Loose gravel around wheel track (simulated evidence)',
      status: 'Inbox',
      isSignatureDemo: true,
    },
    {
      id: 'SIG-1005',
      title: 'Deep cavity next to pedestrian crossing',
      description: 'Deep pothole close to the pedestrian crossing.',
      category: 'Roads and potholes',
      locality: SIGNATURE_LOCALITY,
      urgency: 'High',
      createdAt: '2026-11-30T09:05:00.000Z',
      reporterLabel: 'Citizen #E889',
      status: 'Inbox',
      isSignatureDemo: true,
    },
    {
      id: 'SIG-1006',
      title: 'Overflowing stormwater drain beside school lane',
      description: 'Blocked drain grate causing standing water along the road edge near Vidyanagar School Crossing.',
      category: 'Water supply and drainage',
      locality: SIGNATURE_LOCALITY,
      urgency: 'High',
      createdAt: '2026-11-29T16:40:00.000Z',
      reporterLabel: 'Citizen #F114',
      status: 'Standalone Incident',
      linkedIncidentId: 'INC-2003',
    },
    {
      id: 'SIG-1007',
      title: 'Streetlight cluster dark along feeder road',
      description: 'Four consecutive streetlamps unlit between bus bay and junction after 6:30 PM.',
      category: 'Streetlights',
      locality: 'Nehru Colony East, Ward 11',
      urgency: 'High',
      createdAt: '2026-11-29T19:15:00.000Z',
      reporterLabel: 'Citizen #G302',
      status: 'Standalone Incident',
      linkedIncidentId: 'INC-2002',
    },
    {
      id: 'SIG-1008',
      title: 'Uncollected market organic waste bin',
      description: 'Compactor bin overflowing near vegetable stalls creating foul odor.',
      category: 'Waste management',
      locality: 'Kaveri Market Road, Ward 08',
      urgency: 'Medium',
      createdAt: '2026-11-28T11:20:00.000Z',
      reporterLabel: 'Citizen #H901',
      status: 'Standalone Incident',
      linkedIncidentId: 'INC-2001',
    },
    {
      id: 'SIG-1009',
      title: 'Sanitation washdown requested near transit shelter',
      description: 'Public walkway beside east transit shelter requires disinfection and drain clearing.',
      category: 'Sanitation',
      locality: 'Station Feeder Lane, Ward 03',
      urgency: 'Medium',
      createdAt: '2026-11-30T06:25:00.000Z',
      reporterLabel: 'Citizen #J441',
      status: 'Inbox',
    },
  ];
}

export function createInitialIncidents(reports: CitizenReport[]): ConsolidatedIncident[] {
  const rWaste = reports.find((r) => r.id === 'SIG-1008')!;
  const rLight = reports.find((r) => r.id === 'SIG-1007')!;
  const rDrain = reports.find((r) => r.id === 'SIG-1006')!;

  const risk1 = evaluateRisk({
    category: rWaste.category,
    locality: rWaste.locality,
    description: rWaste.description,
    linkedReports: [rWaste],
  });

  const risk2 = evaluateRisk({
    category: rLight.category,
    locality: rLight.locality,
    description: rLight.description,
    linkedReports: [rLight],
  });

  const risk3 = evaluateRisk({
    category: rDrain.category,
    locality: rDrain.locality,
    description: rDrain.description,
    linkedReports: [rDrain],
  });

  return [
    {
      id: 'INC-2001',
      title: 'Kaveri Market organic waste bin clearance',
      description: rWaste.description,
      category: rWaste.category,
      locality: rWaste.locality,
      status: 'Resolved',
      sourceReportIds: [rWaste.id],
      createdAt: '2026-11-28T11:45:00.000Z',
      updatedAt: '2026-11-29T10:15:00.000Z',
      resolvedAt: '2026-11-29T10:15:00.000Z',
      risk: risk1,
      workOrder: {
        id: 'WO-3001',
        incidentId: 'INC-2001',
        department: risk1.recommendedDepartment,
        assignedTeam: 'Zone-3 Compactor & Clearance Squad',
        assignedOfficer: 'Meenakshi Iyer (Sanitation Inspector)',
        responseDeadline: '2026-11-29T11:45:00.000Z',
        actionChecklist: buildChecklistForCategory(rWaste.category).map((c) => ({
          ...c,
          completed: true,
        })),
        resolutionNotes: 'Refuse cleared and bin pad washed down.',
      },
      auditTrail: [
        {
          id: 'AUD-1',
          timestamp: '2026-11-28T11:45:00.000Z',
          actor: 'Civic Intake Desk',
          action: 'Incident Logged',
          details: 'Created INC-2001 from citizen report SIG-1008.',
        },
        {
          id: 'AUD-2',
          timestamp: '2026-11-29T10:15:00.000Z',
          actor: 'Meenakshi Iyer',
          action: 'Status Updated to Resolved',
          details: 'Compactor team completed clearance and sanitization.',
        },
      ],
      evidenceThumbnails: [],
    },
    {
      id: 'INC-2002',
      title: 'Nehru Colony East feeder streetlight outage',
      description: rLight.description,
      category: rLight.category,
      locality: rLight.locality,
      status: 'In progress',
      sourceReportIds: [rLight.id],
      createdAt: '2026-11-29T19:40:00.000Z',
      updatedAt: '2026-11-30T08:00:00.000Z',
      risk: risk2,
      workOrder: {
        id: 'WO-3002',
        incidentId: 'INC-2002',
        department: risk2.recommendedDepartment,
        assignedTeam: 'High-Mast & Feeder Maintenance Van',
        assignedOfficer: 'Sandeep Nair (Electrical Supervisor)',
        responseDeadline: '2026-11-30T19:40:00.000Z',
        actionChecklist: buildChecklistForCategory(rLight.category).map((c, idx) => ({
          ...c,
          completed: idx === 0,
        })),
        resolutionNotes: 'Feeder breaker isolated; luminaire replacement crew en route.',
      },
      auditTrail: [
        {
          id: 'AUD-3',
          timestamp: '2026-11-29T19:40:00.000Z',
          actor: 'Civic Operations Manager',
          action: 'Work Order Issued',
          details: 'Dispatched WO-3002 to Public Lighting & Electrical Dept.',
        },
        {
          id: 'AUD-4',
          timestamp: '2026-11-30T08:00:00.000Z',
          actor: 'Sandeep Nair',
          action: 'Status Updated to In progress',
          details: 'Feeder relay fault identified at pole #19.',
        },
      ],
      evidenceThumbnails: [],
    },
    {
      id: 'INC-2003',
      title: 'Stormwater drain blockage at Vidyanagar School Crossing',
      description: rDrain.description,
      category: rDrain.category,
      locality: rDrain.locality,
      status: 'Assigned',
      sourceReportIds: [rDrain.id],
      createdAt: '2026-11-29T17:10:00.000Z',
      updatedAt: '2026-11-30T06:30:00.000Z',
      risk: risk3,
      workOrder: {
        id: 'WO-3003',
        incidentId: 'INC-2003',
        department: risk3.recommendedDepartment,
        assignedTeam: 'Hydro-Desilting & Pipeline Crew',
        assignedOfficer: 'Er. Arvind Deshmukh (Hydraulic Engineer)',
        responseDeadline: '2026-11-30T17:10:00.000Z',
        actionChecklist: buildChecklistForCategory(rDrain.category),
        resolutionNotes: 'Scheduled for desilting inspection alongside Ward 14 corridor check.',
      },
      auditTrail: [
        {
          id: 'AUD-5',
          timestamp: '2026-11-29T17:10:00.000Z',
          actor: 'Civic Operations Manager',
          action: 'Work Order Assigned',
          details: 'Assigned WO-3003 to Stormwater & Water Supply Dept.',
        },
      ],
      evidenceThumbnails: [],
    },
  ];
}

export function createInitialHistoricalIncidents(): HistoricalIncident[] {
  return [
    {
      id: 'HIST-901',
      title: 'Asphalt pothole repair outside Vidyanagar school gate',
      category: 'Roads and potholes',
      locality: SIGNATURE_LOCALITY,
      reportedAt: '2026-06-14T08:30:00.000Z',
      resolvedAt: '2026-06-19T16:00:00.000Z',
      department: 'Roads & Surface Engineering Dept.',
      resolutionSummary: 'Surface cold-mix patching completed and marked resolved.',
    },
    {
      id: 'HIST-904',
      title: 'Clogged roadside storm grate near Vidyanagar School Crossing',
      category: 'Water supply and drainage',
      locality: SIGNATURE_LOCALITY,
      reportedAt: '2026-08-22T10:15:00.000Z',
      resolvedAt: '2026-08-25T14:30:00.000Z',
      department: 'Stormwater & Water Supply Dept.',
      resolutionSummary: 'Silt cleared from top grate; underground lateral not camera-inspected.',
    },
    {
      id: 'HIST-908',
      title: 'Recurring market alley waste bin overflow',
      category: 'Waste management',
      locality: 'Kaveri Market Road, Ward 08',
      reportedAt: '2026-09-10T09:00:00.000Z',
      resolvedAt: '2026-09-12T17:00:00.000Z',
      department: 'Solid Waste Operations Dept.',
      resolutionSummary: 'Additional evening pickup shift added for festival week.',
    },
  ];
}

export function createInitialVoiceBaseline(): CivicVoiceBaselineDept[] {
  return [
    {
      department: 'Roads & Surface Engineering Dept.',
      locality: 'Vidyanagar School Crossing, Ward 14',
      officiallyResolved: 90,
      actuallyFixed: 43,
      partiallyFixed: 35,
      notFixed: 12,
    },
    {
      department: 'Stormwater & Water Supply Dept.',
      locality: 'Nehru Colony East, Ward 11',
      officiallyResolved: 42,
      actuallyFixed: 24,
      partiallyFixed: 11,
      notFixed: 4,
    },
    {
      department: 'Solid Waste Operations Dept.',
      locality: 'Kaveri Market Road, Ward 08',
      officiallyResolved: 54,
      actuallyFixed: 41,
      partiallyFixed: 8,
      notFixed: 2,
    },
    {
      department: 'Public Lighting & Electrical Dept.',
      locality: 'Station Feeder Lane, Ward 03',
      officiallyResolved: 36,
      actuallyFixed: 28,
      partiallyFixed: 4,
      notFixed: 1,
    },
  ];
}

export function createInitialState(): NagarikState {
  const reports = createInitialReports();
  const fusionGroups = detectDuplicateGroups(reports, []);
  const incidents = createInitialIncidents(reports);
  const historicalIncidents = createInitialHistoricalIncidents();
  const baselineVoiceStats = createInitialVoiceBaseline();

  return {
    reports,
    fusionGroups,
    fusionAudit: [],
    incidents,
    historicalIncidents,
    feedbacks: [],
    baselineVoiceStats,
    notifications: [
      {
        id: 'NOTIF-1',
        title: '5 potential duplicate reports detected',
        detail: `Incident Fusion grouped 5 signals at ${SIGNATURE_LOCALITY} awaiting human approval.`,
        route: 'fusion',
        timestamp: '2026-11-30T09:10:00.000Z',
        read: false,
      },
      {
        id: 'NOTIF-2',
        title: 'Drainage & pothole recurrence signal flagged',
        detail: 'CIVIC MEMORY found prior resolved records at Ward 14 & Ward 08.',
        route: 'memory',
        timestamp: '2026-11-30T08:45:00.000Z',
        read: false,
      },
      {
        id: 'NOTIF-3',
        title: 'Governance gap alert in Roads & Surface Engineering',
        detail: '47 of 90 sample citizen responses report partial or unresolved road repairs.',
        route: 'voice',
        timestamp: '2026-11-30T08:00:00.000Z',
        read: false,
      },
    ],
    activeRole: 'Municipal Administrator',
  };
}
