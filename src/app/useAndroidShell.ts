/**
 * Integração com o Android: botão Voltar (fecha modais na ordem certa antes de sair),
 * salvamento ao ir para segundo plano e ressincronia dos relógios ao voltar.
 */
import { useEffect, useRef } from 'react';
import { repository } from '../data';
import type { ActiveWorkoutSession } from '../types';
import {
  BackNavigationStateSnapshot,
  initCapacitorNativeShell,
  minimizeNativeApp,
  resolveAndroidBackAction
} from '../utils/capacitorBridge';

export interface AndroidShellActions {
  closeRestModal: () => void;
  closeDiscardModal: () => void;
  closeAiReformulationModal: () => void;
  closeBackupImportModal: () => void;
  closeWorkoutSummary: () => void;
  closeGuideModal: () => void;
  closeOnboardingModal: () => void;
  closeMobileMenu: () => void;
  resetProfileSubView: () => void;
  navigateHome: () => void;
  onResume: () => void;
}

export function useAndroidShell(params: {
  backState: BackNavigationStateSnapshot;
  activeSession: ActiveWorkoutSession | null;
  actions: AndroidShellActions;
}) {
  // Refs sempre com o valor mais recente: o listener nativo é registrado uma única vez.
  const backStateRef = useRef(params.backState);
  const activeSessionRef = useRef(params.activeSession);
  const actionsRef = useRef(params.actions);

  useEffect(() => {
    backStateRef.current = params.backState;
    activeSessionRef.current = params.activeSession;
    actionsRef.current = params.actions;
  });

  useEffect(() => {
    const handleHardwareBack = () => {
      const actions = actionsRef.current;
      const decision = resolveAndroidBackAction(backStateRef.current);
      if (decision.action === 'close_modal') {
        switch (decision.target) {
          case 'rest_modal':
            actions.closeRestModal();
            break;
          case 'discard_modal':
            actions.closeDiscardModal();
            break;
          case 'ai_reformulation_modal':
            actions.closeAiReformulationModal();
            break;
          case 'backup_import_modal':
            actions.closeBackupImportModal();
            break;
          case 'workout_summary_modal':
            actions.closeWorkoutSummary();
            break;
          case 'guide_modal':
            actions.closeGuideModal();
            break;
          case 'onboarding_modal':
            actions.closeOnboardingModal();
            break;
          case 'mobile_menu':
            actions.closeMobileMenu();
            break;
        }
        return decision;
      }

      if (decision.action === 'reset_profile_subview') {
        actions.resetProfileSubView();
        return decision;
      }

      if (decision.action === 'navigate_home') {
        actions.navigateHome();
        return decision;
      }

      minimizeNativeApp();
      return decision;
    };

    // Gancho determinístico para testes automatizados do botão Voltar
    (window as any).__AURUS_TRIGGER_ANDROID_BACK__ = handleHardwareBack;

    const cleanupShell = initCapacitorNativeShell({
      onHardwareBack: () => {
        handleHardwareBack();
      },
      onAppBackground: () => {
        if (activeSessionRef.current) {
          repository.set('activeSession', activeSessionRef.current);
        }
        void repository.flushDurableBackup();
      },
      onAppResume: () => {
        actionsRef.current.onResume();
      }
    });

    return () => {
      delete (window as any).__AURUS_TRIGGER_ANDROID_BACK__;
      cleanupShell();
    };
  }, []);
}
