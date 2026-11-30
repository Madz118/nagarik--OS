import { useCallback, useEffect, useState } from 'react';
import {
  createWorkOrderFromIncident,
  detectDuplicateGroups,
  evaluateRisk,
  generateDeterministicId,
} from '../domain/engine';
import { createInitialState } from '../domain/seedData';
import type {
  CitizenReport,
  CivicCategory,
  CivicVoiceFeedback,
  ConsolidatedIncident,
  FeedbackOutcome,
  IncidentStatus,
  NagarikState,
  PriorityLevel,
  UrgencyLevel,
  UserRole,
} from '../domain/types';

const STORAGE_KEY = 'nagarik_os_state_v1';

function loadInitialState(): NagarikState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as NagarikState;
    if (!Array.isArray(parsed.reports) || !Array.isArray(parsed.incidents)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export function useNagarikStore() {
  const [state, setState] = useState<NagarikState>(() => loadInitialState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in constrained browsers
    }
  }, [state]);

  const submitCitizenReport = useCallback(
    (input: {
      title: string;
      description: string;
      category: CivicCategory;
      locality: string;
      urgency: UrgencyLevel;
      imageDataUrl?: string;
      imageCaption?: string;
    }): CitizenReport => {
      let createdReport!: CitizenReport;
      setState((prev) => {
        const nextId = generateDeterministicId(
          'SIG',
          prev.reports.map((r) => r.id)
        );
        const now = new Date().toISOString();
        createdReport = {
          id: nextId,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          locality: input.locality.trim(),
          urgency: input.urgency,
          createdAt: now,
          reporterLabel: `Citizen #U${nextId.slice(-3)}`,
          imageDataUrl: input.imageDataUrl,
          imageCaption: input.imageCaption,
          status: 'Inbox',
        };
        const updatedReports = [createdReport, ...prev.reports];
        const updatedGroups = detectDuplicateGroups(updatedReports, prev.fusionGroups);
        const pendingCount = updatedGroups.filter((g) => g.status === 'Pending Review').length;

        const newNotif = {
          id: generateDeterministicId(
            'NOTIF',
            prev.notifications.map((n) => n.id)
          ),
          title: `New citizen signal ${nextId} logged`,
          detail: `${createdReport.category} at ${createdReport.locality}${pendingCount > 0 ? ' — screened by Incident Fusion.' : '.'}`,
          route: 'signals' as const,
          timestamp: now,
          read: false,
        };

        return {
          ...prev,
          reports: updatedReports,
          fusionGroups: updatedGroups,
          notifications: [newNotif, ...prev.notifications].slice(0, 12),
        };
      });
      return createdReport;
    },
    []
  );

  const promoteStandaloneReport = useCallback((reportId: string): string | null => {
    let newIncidentId: string | null = null;
    setState((prev) => {
      const report = prev.reports.find((r) => r.id === reportId);
      if (!report || report.status !== 'Inbox') return prev;

      const now = new Date().toISOString();
      const incId = generateDeterministicId(
        'INC',
        prev.incidents.map((i) => i.id)
      );
      newIncidentId = incId;

      const risk = evaluateRisk({
        category: report.category,
        locality: report.locality,
        description: report.description,
        linkedReports: [report],
      });

      const wo = createWorkOrderFromIncident({
        incidentId: incId,
        category: report.category,
        risk,
        existingWorkOrderIds: prev.incidents
          .map((i) => i.workOrder?.id)
          .filter((x): x is string => Boolean(x)),
        nowIso: now,
      });

      const newIncident: ConsolidatedIncident = {
        id: incId,
        title: report.title,
        description: report.description,
        category: report.category,
        locality: report.locality,
        status: 'Assigned',
        sourceReportIds: [report.id],
        createdAt: now,
        updatedAt: now,
        risk,
        workOrder: wo,
        auditTrail: [
          {
            id: `AUD-${Date.now()}-1`,
            timestamp: now,
            actor: prev.activeRole,
            action: 'Promoted to Incident',
            details: `Converted citizen report ${report.id} into ${incId} and dispatched ${wo.id}.`,
          },
        ],
        evidenceThumbnails: report.imageCaption || report.imageDataUrl
          ? [
              {
                reportId: report.id,
                caption: report.imageCaption ?? 'Citizen attachment',
                imageDataUrl: report.imageDataUrl,
              },
            ]
          : [],
      };

      const updatedReports = prev.reports.map((r) =>
        r.id === report.id
          ? { ...r, status: 'Standalone Incident' as const, linkedIncidentId: incId }
          : r
      );

      return {
        ...prev,
        reports: updatedReports,
        fusionGroups: detectDuplicateGroups(updatedReports, prev.fusionGroups),
        incidents: [newIncident, ...prev.incidents],
      };
    });
    return newIncidentId;
  }, []);

  const approveFusionGroup = useCallback((groupId: string): string | null => {
    let createdIncId: string | null = null;
    setState((prev) => {
      const group = prev.fusionGroups.find((g) => g.id === groupId);
      if (!group || group.status === 'Approved') return prev;

      const linkedReports = prev.reports.filter((r) => group.reportIds.includes(r.id));
      if (linkedReports.length === 0) return prev;

      const now = new Date().toISOString();
      const incId = generateDeterministicId(
        'INC',
        prev.incidents.map((i) => i.id)
      );
      createdIncId = incId;

      const risk = evaluateRisk({
        category: group.category,
        locality: group.locality,
        description: group.suggestedDescription,
        linkedReports,
      });

      const workOrder = createWorkOrderFromIncident({
        incidentId: incId,
        category: group.category,
        risk,
        existingWorkOrderIds: prev.incidents
          .map((i) => i.workOrder?.id)
          .filter((x): x is string => Boolean(x)),
        nowIso: now,
      });

      const newIncident: ConsolidatedIncident = {
        id: incId,
        title: group.suggestedTitle,
        description: group.suggestedDescription,
        category: group.category,
        locality: group.locality,
        status: 'Assigned',
        sourceReportIds: [...group.reportIds],
        createdAt: now,
        updatedAt: now,
        risk,
        workOrder,
        auditTrail: [
          {
            id: `AUD-${Date.now()}-a`,
            timestamp: now,
            actor: prev.activeRole,
            action: 'Fusion Approved',
            details: `Consolidated ${group.reportIds.length} original reports (${group.reportIds.join(', ')}) into ${incId}. All source IDs preserved.`,
          },
          {
            id: `AUD-${Date.now()}-b`,
            timestamp: now,
            actor: 'Risk & Dispatch Engine',
            action: `Work Order ${workOrder.id} Issued`,
            details: `Risk Score ${risk.score}/100 (${risk.priority}). Assigned to ${workOrder.department} (${workOrder.assignedOfficer}).`,
          },
        ],
        evidenceThumbnails: linkedReports
          .filter((r) => r.imageCaption || r.imageDataUrl)
          .map((r) => ({
            reportId: r.id,
            caption: r.imageCaption ?? 'Citizen visual evidence',
            imageDataUrl: r.imageDataUrl,
          })),
      };

      const updatedReports = prev.reports.map((r) =>
        group.reportIds.includes(r.id)
          ? { ...r, status: 'Merged' as const, linkedIncidentId: incId }
          : r
      );

      const updatedGroups = prev.fusionGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              status: 'Approved' as const,
              consolidatedIncidentId: incId,
              reviewedAt: now,
              reviewedBy: prev.activeRole,
            }
          : g
      );

      const auditRec = {
        id: generateDeterministicId(
          'FAUD',
          prev.fusionAudit.map((a) => a.id)
        ),
        fusionGroupId: groupId,
        decision: 'Approved' as const,
        preservedReportIds: [...group.reportIds],
        resultingIncidentId: incId,
        decidedBy: prev.activeRole,
        decidedAt: now,
        note: `Approved consolidation (${group.confidence}% similarity).`,
      };

      const newNotif = {
        id: generateDeterministicId(
          'NOTIF',
          prev.notifications.map((n) => n.id)
        ),
        title: `Incident ${incId} consolidated & dispatched`,
        detail: `${group.reportIds.length} reports merged -> ${workOrder.id} assigned to ${workOrder.department}.`,
        route: 'resolution' as const,
        timestamp: now,
        read: false,
      };

      return {
        ...prev,
        reports: updatedReports,
        fusionGroups: updatedGroups,
        fusionAudit: [auditRec, ...prev.fusionAudit],
        incidents: [newIncident, ...prev.incidents],
        notifications: [newNotif, ...prev.notifications].slice(0, 12),
      };
    });
    return createdIncId;
  }, []);

  const rejectFusionGroup = useCallback((groupId: string, reason: string) => {
    setState((prev) => {
      const group = prev.fusionGroups.find((g) => g.id === groupId);
      if (!group || group.status !== 'Pending Review') return prev;
      const now = new Date().toISOString();

      const updatedGroups = prev.fusionGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              status: 'Rejected' as const,
              reviewedAt: now,
              reviewedBy: prev.activeRole,
            }
          : g
      );

      const auditRec = {
        id: generateDeterministicId(
          'FAUD',
          prev.fusionAudit.map((a) => a.id)
        ),
        fusionGroupId: groupId,
        decision: 'Rejected' as const,
        preservedReportIds: [...group.reportIds],
        decidedBy: prev.activeRole,
        decidedAt: now,
        note: reason.trim() || 'Rejected merge suggestion; reports retained independently in inbox.',
      };

      return {
        ...prev,
        fusionGroups: updatedGroups,
        fusionAudit: [auditRec, ...prev.fusionAudit],
      };
    });
  }, []);

  const overrideIncidentPriority = useCallback(
    (incidentId: string, newPriority: PriorityLevel, reason: string) => {
      setState((prev) => {
        const now = new Date().toISOString();
        return {
          ...prev,
          incidents: prev.incidents.map((inc) => {
            if (inc.id !== incidentId) return inc;
            const prevPriority = inc.risk.priority;
            return {
              ...inc,
              updatedAt: now,
              risk: {
                ...inc.risk,
                priority: newPriority,
                overrideReason: reason.trim(),
                overriddenBy: prev.activeRole,
                overriddenAt: now,
              },
              auditTrail: [
                ...inc.auditTrail,
                {
                  id: `AUD-${Date.now()}`,
                  timestamp: now,
                  actor: prev.activeRole,
                  action: `Priority Adjusted (${prevPriority} -> ${newPriority})`,
                  details: reason.trim(),
                },
              ],
            };
          }),
        };
      });
    },
    []
  );

  const updateIncidentStatus = useCallback(
    (incidentId: string, status: IncidentStatus, resolutionNotes: string) => {
      setState((prev) => {
        const now = new Date().toISOString();
        return {
          ...prev,
          incidents: prev.incidents.map((inc) => {
            if (inc.id !== incidentId) return inc;
            const notesTrimmed = resolutionNotes.trim();
            return {
              ...inc,
              status,
              updatedAt: now,
              resolvedAt: status === 'Resolved' ? now : inc.resolvedAt,
              workOrder: inc.workOrder
                ? {
                    ...inc.workOrder,
                    resolutionNotes: notesTrimmed || inc.workOrder.resolutionNotes,
                    actionChecklist:
                      status === 'Resolved'
                        ? inc.workOrder.actionChecklist.map((c) => ({ ...c, completed: true }))
                        : inc.workOrder.actionChecklist,
                  }
                : undefined,
              auditTrail: [
                ...inc.auditTrail,
                {
                  id: `AUD-${Date.now()}`,
                  timestamp: now,
                  actor: prev.activeRole,
                  action: `Status Updated to ${status}`,
                  details: notesTrimmed || `Transitioned ${inc.id} to ${status}.`,
                },
              ],
            };
          }),
        };
      });
    },
    []
  );

  const toggleWorkOrderChecklist = useCallback((incidentId: string, checklistId: string) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) => {
        if (inc.id !== incidentId || !inc.workOrder) return inc;
        return {
          ...inc,
          workOrder: {
            ...inc.workOrder,
            actionChecklist: inc.workOrder.actionChecklist.map((item) =>
              item.id === checklistId ? { ...item, completed: !item.completed } : item
            ),
          },
        };
      }),
    }));
  }, []);

  const updateWorkOrderAssignment = useCallback(
    (incidentId: string, assignedOfficer: string, assignedTeam: string) => {
      setState((prev) => {
        const now = new Date().toISOString();
        return {
          ...prev,
          incidents: prev.incidents.map((inc) => {
            if (inc.id !== incidentId || !inc.workOrder) return inc;
            return {
              ...inc,
              updatedAt: now,
              workOrder: {
                ...inc.workOrder,
                assignedOfficer: assignedOfficer.trim(),
                assignedTeam: assignedTeam.trim(),
              },
              auditTrail: [
                ...inc.auditTrail,
                {
                  id: `AUD-${Date.now()}`,
                  timestamp: now,
                  actor: prev.activeRole,
                  action: 'Field Team Reassigned',
                  details: `Assigned to ${assignedOfficer.trim()} (${assignedTeam.trim()}).`,
                },
              ],
            };
          }),
        };
      });
    },
    []
  );

  const flagIncidentForFollowUp = useCallback((incidentId: string, reason: string) => {
    setState((prev) => {
      const now = new Date().toISOString();
      return {
        ...prev,
        incidents: prev.incidents.map((inc) => {
          if (inc.id !== incidentId) return inc;
          return {
            ...inc,
            followUpFlagged: true,
            status: inc.status === 'Resolved' ? 'Reopened' : inc.status,
            updatedAt: now,
            auditTrail: [
              ...inc.auditTrail,
              {
                id: `AUD-${Date.now()}`,
                timestamp: now,
                actor: prev.activeRole,
                action: 'Follow-Up Inspection Flagged',
                details: reason,
              },
            ],
          };
        }),
      };
    });
  }, []);

  const submitCitizenFeedback = useCallback(
    (input: {
      incidentId: string;
      outcome: FeedbackOutcome;
      timelinessRating: number;
      satisfactionRating: number;
      comment: string;
      citizenAlias?: string;
    }): CivicVoiceFeedback | null => {
      let created: CivicVoiceFeedback | null = null;
      setState((prev) => {
        const inc = prev.incidents.find((i) => i.id === input.incidentId);
        if (!inc) return prev;
        const now = new Date().toISOString();
        const fbId = generateDeterministicId(
          'FB',
          prev.feedbacks.map((f) => f.id)
        );
        created = {
          id: fbId,
          incidentId: inc.id,
          incidentTitle: inc.title,
          department: inc.workOrder?.department ?? inc.risk.recommendedDepartment,
          locality: inc.locality,
          outcome: input.outcome,
          timelinessRating: input.timelinessRating,
          satisfactionRating: input.satisfactionRating,
          comment: input.comment.trim(),
          submittedAt: now,
          citizenAlias: input.citizenAlias?.trim() || `Citizen #V${fbId.slice(-3)}`,
        };

        const newNotif =
          input.outcome !== 'Actually fixed'
            ? [
                {
                  id: generateDeterministicId(
                    'NOTIF',
                    prev.notifications.map((n) => n.id)
                  ),
                  title: `CIVIC VOICE gap reported on ${inc.id}`,
                  detail: `Citizen reported "${input.outcome}" at ${inc.locality}.`,
                  route: 'voice' as const,
                  timestamp: now,
                  read: false,
                },
              ]
            : [];

        return {
          ...prev,
          feedbacks: [created, ...prev.feedbacks],
          notifications: [...newNotif, ...prev.notifications].slice(0, 12),
        };
      });
      return created;
    },
    []
  );

  const saveReportAiSummary = useCallback((reportId: string, aiSummary: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === reportId ? { ...r, aiSummary } : r)),
    }));
  }, []);

  const saveFusionAiExplanation = useCallback((groupId: string, aiExplanation: string) => {
    setState((prev) => ({
      ...prev,
      fusionGroups: prev.fusionGroups.map((g) =>
        g.id === groupId ? { ...g, aiExplanation } : g
      ),
    }));
  }, []);

  const saveIncidentAiNotes = useCallback(
    (incidentId: string, fields: { aiRiskExplanation?: string; aiDraftBrief?: string }) => {
      setState((prev) => ({
        ...prev,
        incidents: prev.incidents.map((inc) => {
          if (inc.id !== incidentId) return inc;
          return {
            ...inc,
            risk: fields.aiRiskExplanation
              ? { ...inc.risk, aiExplanation: fields.aiRiskExplanation }
              : inc.risk,
            workOrder:
              inc.workOrder && fields.aiDraftBrief
                ? { ...inc.workOrder, aiDraftBrief: fields.aiDraftBrief }
                : inc.workOrder,
          };
        }),
      }));
    },
    []
  );

  const saveGovernanceReport = useCallback((reportText: string) => {
    setState((prev) => ({ ...prev, lastGovernanceReport: reportText }));
  }, []);

  const setActiveRole = useCallback((role: UserRole) => {
    setState((prev) => ({ ...prev, activeRole: role }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  return {
    state,
    submitCitizenReport,
    promoteStandaloneReport,
    approveFusionGroup,
    rejectFusionGroup,
    overrideIncidentPriority,
    updateIncidentStatus,
    toggleWorkOrderChecklist,
    updateWorkOrderAssignment,
    flagIncidentForFollowUp,
    submitCitizenFeedback,
    saveReportAiSummary,
    saveFusionAiExplanation,
    saveIncidentAiNotes,
    saveGovernanceReport,
    setActiveRole,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };
}
