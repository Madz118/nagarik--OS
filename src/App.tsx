import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { SignatureDemoBanner } from './components/SignatureDemoBanner';
import { CitizenSignalsView } from './components/views/CitizenSignalsView';
import { CivicMemoryView } from './components/views/CivicMemoryView';
import { CivicVoiceView } from './components/views/CivicVoiceView';
import { CommandCenterView } from './components/views/CommandCenterView';
import { ImpactAnalyticsView } from './components/views/ImpactAnalyticsView';
import { IncidentFusionView } from './components/views/IncidentFusionView';
import { ResolutionDeskView } from './components/views/ResolutionDeskView';
import { RiskIntelligenceView } from './components/views/RiskIntelligenceView';
import type { NavRoute } from './domain/types';
import { useNagarikStore } from './state/useNagarikStore';
import { fetchAiHealth } from './utils/aiClient';

export default function App() {
  const {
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
  } = useNagarikStore();

  const [activeRoute, setActiveRoute] = useState<NavRoute>('command');
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [demoIncidentId, setDemoIncidentId] = useState<string | null>(null);

  useEffect(() => {
    fetchAiHealth().then((h) => setGeminiConfigured(h.geminiConfigured));
  }, []);

  const pendingFusionCount = state.fusionGroups.filter(
    (g) => g.status === 'Pending Review'
  ).length;

  const startSignatureDemo = () => {
    resetDemoData();
    setDemoIncidentId(null);
    setDemoStep(1);
    setActiveRoute('signals');
  };

  const handleJumpToDemoStep = (targetStep: number) => {
    setDemoStep(targetStep);
    const routeByStep: Record<number, NavRoute> = {
      1: 'signals',
      2: 'fusion',
      3: 'fusion',
      4: 'risk',
      5: 'resolution',
      6: 'resolution',
      7: 'memory',
      8: 'voice',
    };
    setActiveRoute(routeByStep[targetStep] ?? 'command');
  };

  const handleAdvanceDemo = () => {
    if (demoStep === null) return;

    if (demoStep === 1) {
      setDemoStep(2);
      setActiveRoute('fusion');
      return;
    }

    if (demoStep === 2) {
      const pendingGroup = state.fusionGroups.find((g) => g.status === 'Pending Review');
      if (pendingGroup) {
        const incId = approveFusionGroup(pendingGroup.id);
        if (incId) setDemoIncidentId(incId);
      }
      setDemoStep(3);
      setActiveRoute('fusion');
      return;
    }

    if (demoStep === 3) {
      setDemoStep(4);
      setActiveRoute('risk');
      return;
    }

    if (demoStep === 4) {
      setDemoStep(5);
      setActiveRoute('resolution');
      return;
    }

    if (demoStep === 5) {
      const targetIncId =
        demoIncidentId ??
        state.incidents.find((i) => i.sourceReportIds.includes('SIG-1001'))?.id ??
        state.incidents[0]?.id;
      if (targetIncId) {
        setDemoIncidentId(targetIncId);
        updateIncidentStatus(
          targetIncId,
          'Resolved',
          'Hot-mix asphalt patching completed at Vidyanagar School Crossing; surface compacted and lane reopened.'
        );
      }
      setDemoStep(6);
      setActiveRoute('resolution');
      return;
    }

    if (demoStep === 6) {
      setDemoStep(7);
      setActiveRoute('memory');
      return;
    }

    if (demoStep === 7) {
      const targetIncId =
        demoIncidentId ??
        state.incidents.find((i) => i.sourceReportIds.includes('SIG-1001'))?.id ??
        state.incidents[0]?.id;
      if (
        targetIncId &&
        !state.feedbacks.some((f) => f.incidentId === targetIncId)
      ) {
        submitCitizenFeedback({
          incidentId: targetIncId,
          outcome: 'Partially fixed',
          timelinessRating: 4,
          satisfactionRating: 3,
          comment:
            'Road pothole patched promptly, though stormwater still pools along the pedestrian curb.',
        });
      }
      setDemoStep(8);
      setActiveRoute('voice');
      return;
    }

    // Step 8 -> Complete walkthrough and return to Command Center
    setDemoStep(null);
    setActiveRoute('command');
  };

  const handleResetAll = () => {
    resetDemoData();
    setDemoStep(null);
    setDemoIncidentId(null);
  };

  return (
    <Layout
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      activeRole={state.activeRole}
      onChangeRole={setActiveRole}
      notifications={state.notifications}
      onMarkNotificationRead={markNotificationRead}
      onMarkAllRead={markAllNotificationsRead}
      onResetDemoData={handleResetAll}
      geminiConfigured={geminiConfigured}
      pendingFusionCount={pendingFusionCount}
    >
      <SignatureDemoBanner
        activeStep={demoStep}
        onAdvance={handleAdvanceDemo}
        onJumpToStep={handleJumpToDemoStep}
        onResetAndRestart={startSignatureDemo}
        onClose={() => setDemoStep(null)}
      />

      {activeRoute === 'command' && (
        <CommandCenterView
          state={state}
          onStartSignatureDemo={startSignatureDemo}
          onResetDemoData={handleResetAll}
          onNavigate={setActiveRoute}
        />
      )}

      {activeRoute === 'signals' && (
        <CitizenSignalsView
          reports={state.reports}
          onSubmitReport={submitCitizenReport}
          onPromoteStandalone={promoteStandaloneReport}
          onSaveAiSummary={saveReportAiSummary}
          onNavigateToFusion={() => setActiveRoute('fusion')}
          highlightSignature={demoStep === 1}
        />
      )}

      {activeRoute === 'fusion' && (
        <IncidentFusionView
          reports={state.reports}
          fusionGroups={state.fusionGroups}
          fusionAudit={state.fusionAudit}
          onApproveGroup={(id) => {
            const created = approveFusionGroup(id);
            if (created) setDemoIncidentId(created);
            return created;
          }}
          onRejectGroup={rejectFusionGroup}
          onSaveAiExplanation={saveFusionAiExplanation}
          onNavigate={setActiveRoute}
        />
      )}

      {activeRoute === 'risk' && (
        <RiskIntelligenceView
          incidents={state.incidents}
          onOverridePriority={overrideIncidentPriority}
          onSaveAiExplanation={(id, explanation) =>
            saveIncidentAiNotes(id, { aiRiskExplanation: explanation })
          }
          onNavigate={setActiveRoute}
        />
      )}

      {activeRoute === 'resolution' && (
        <ResolutionDeskView
          incidents={state.incidents}
          focusedIncidentId={demoIncidentId}
          onUpdateStatus={updateIncidentStatus}
          onToggleChecklist={toggleWorkOrderChecklist}
          onUpdateAssignment={updateWorkOrderAssignment}
          onSaveAiDraftBrief={(id, brief) =>
            saveIncidentAiNotes(id, { aiDraftBrief: brief })
          }
        />
      )}

      {activeRoute === 'memory' && (
        <CivicMemoryView
          incidents={state.incidents}
          historicalIncidents={state.historicalIncidents}
        />
      )}

      {activeRoute === 'voice' && (
        <CivicVoiceView
          incidents={state.incidents}
          feedbacks={state.feedbacks}
          baselineStats={state.baselineVoiceStats}
          lastGovernanceReport={state.lastGovernanceReport}
          onSubmitFeedback={submitCitizenFeedback}
          onFlagFollowUp={flagIncidentForFollowUp}
          onSaveGovernanceReport={saveGovernanceReport}
        />
      )}

      {activeRoute === 'analytics' && <ImpactAnalyticsView state={state} />}
    </Layout>
  );
}
