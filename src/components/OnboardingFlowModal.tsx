import React, { useState } from 'react';
import { ArrowLeft, Check, Dumbbell, TrendingUp, Ruler } from 'lucide-react';
import { BiometricMetrics, UserProfile } from '../types';

interface OnboardingFlowModalProps {
  isOpen: boolean;
  initialProfile: UserProfile;
  initialMetrics: BiometricMetrics;
  onCompleteOnboarding: (
    updatedProfile: UserProfile,
    updatedMetrics: BiometricMetrics,
    destinationTab?: 'inicio' | 'executar' | 'scanner'
  ) => void;
  onCloseOrSkip: () => void;
}

type OnboardingStep = 1 | 2 | 3 | 4 | 5;

const DAY_PILLS = [
  { id: 'seg', label: 'Seg', full: 'Segunda' },
  { id: 'ter', label: 'Ter', full: 'Terça' },
  { id: 'qua', label: 'Qua', full: 'Quarta' },
  { id: 'qui', label: 'Qui', full: 'Quinta' },
  { id: 'sex', label: 'Sex', full: 'Sexta' },
  { id: 'sab', label: 'Sáb', full: 'Sábado' },
  { id: 'dom', label: 'Dom', full: 'Domingo' }
];

const OBJECTIVES = [
  {
    id: 'Hipertrofia & Proporção Áurea',
    title: 'Ganhar músculo',
    desc: 'Corpo maior e mais proporcional.'
  },
  {
    id: 'Ganho de Força Bruta',
    title: 'Ficar mais forte',
    desc: 'Levantar cada vez mais peso.'
  },
  {
    id: 'Condicionamento Híbrido',
    title: 'Fôlego e esporte',
    desc: 'Musculação junto com outro esporte.'
  },
  {
    id: 'Definição & Recomposição',
    title: 'Perder gordura',
    desc: 'Manter o músculo e secar.'
  }
];

export function OnboardingFlowModal({
  isOpen,
  initialProfile,
  initialMetrics,
  onCompleteOnboarding,
  onCloseOrSkip
}: OnboardingFlowModalProps) {
  const [step, setStep] = useState<OnboardingStep>(1);

  // Step 3: Seu Perfil
  const [nome, setNome] = useState(initialProfile.nome || '');
  const [experiencia, setExperiencia] = useState<UserProfile['experiencia']>(
    initialProfile.experiencia || 'Intermediário'
  );
  const [objetivo, setObjetivo] = useState(
    initialProfile.objetivoPrincipal || 'Hipertrofia & Proporção Áurea'
  );
  const [pesoOpcional, setPesoOpcional] = useState<string>(
    String(initialMetrics.peso || 95)
  );

  // Step 4: Sua Rotina
  const [diasSelecionados, setDiasSelecionados] = useState<string[]>(
    initialProfile.diasSelecionados && initialProfile.diasSelecionados.length > 0
      ? initialProfile.diasSelecionados
      : ['seg', 'ter', 'qua', 'qui', 'sex']
  );
  const [duracaoMediaMin, setDuracaoMediaMin] = useState<number>(
    initialProfile.duracaoMediaMin || 60
  );
  const [modalidades, setModalidades] = useState<string[]>(
    initialProfile.modalidadesExtras && initialProfile.modalidadesExtras.length > 0
      ? initialProfile.modalidadesExtras
      : ['Musculação', 'Futsal / Esportes']
  );

  const [validationError, setValidationError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleNextFromStep3 = () => {
    if (!nome.trim()) {
      setValidationError('Escreva seu nome.');
      return;
    }
    setValidationError(null);
    setStep(3);
  };

  const handleNextFromStep4 = () => {
    if (diasSelecionados.length === 0) {
      setValidationError('Marque pelo menos 1 dia.');
      return;
    }
    setValidationError(null);
    setStep(5);
  };

  const handleToggleDay = (dayId: string) => {
    setDiasSelecionados((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length <= 1) {
          setValidationError('Deixe pelo menos 1 dia marcado.');
          return prev;
        }
        setValidationError(null);
        return prev.filter((d) => d !== dayId);
      }
      setValidationError(null);
      return [...prev, dayId];
    });
  };

  const handleToggleModality = (mod: string) => {
    setModalidades((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleFinalize = (destination: 'inicio' | 'executar' = 'inicio') => {
    const parsedWeight = Number(pesoOpcional.replace(',', '.'));
    const validWeight =
      Number.isFinite(parsedWeight) && parsedWeight >= 35 && parsedWeight <= 250
        ? parsedWeight
        : initialMetrics.peso;

    const finalProfile: UserProfile = {
      ...initialProfile,
      nome: nome.trim() || 'Atleta',
      experiencia,
      objetivoPrincipal: objetivo,
      diasSelecionados,
      diasSemana: diasSelecionados.length,
      duracaoMediaMin,
      modalidadesExtras: modalidades.length > 0 ? modalidades : ['Musculação'],
      esporteComplementar: modalidades.includes('Futsal / Esportes')
        ? 'Futsal (1x a 2x/semana)'
        : 'Nenhum (Foco 100% Musculação)'
    };

    const finalMetrics: BiometricMetrics = {
      ...initialMetrics,
      peso: validWeight
    };

    onCompleteOnboarding(finalProfile, finalMetrics, destination);
  };

  const btnPrimary =
    'w-full h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer';
  const errorBox = validationError && (
    <p className="rounded-2xl border border-bad/60 bg-raised px-4 py-3 text-[15px]">{validationError}</p>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Começar no AURUS GYM"
      className="fixed inset-0 z-50 bg-ink text-fg overflow-y-auto"
    >
      <div className="min-h-full w-full max-w-md mx-auto px-5 pt-safe pb-8 flex flex-col">
        <header className="h-16 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setStep((prev) => Math.max(1, prev - 1) as OnboardingStep);
              }}
              aria-label="Voltar"
              className="w-11 h-11 -ml-2 flex items-center justify-center text-muted cursor-pointer"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
          ) : (
            <span className="text-[15px] font-extrabold tracking-[0.08em] text-gold">AURUS</span>
          )}
          <span className="text-[15px] text-muted">{step} de 3</span>
          <button
            type="button"
            onClick={onCloseOrSkip}
            className="min-h-[44px] px-1 text-[15px] font-semibold text-muted cursor-pointer"
          >
            Pular
          </button>
        </header>

        {step === 1 && (
          <div className="flex-1 flex flex-col justify-center gap-8">
            <div>
              <h1 className="text-[32px] leading-10 font-extrabold">Bem-vindo ao AURUS</h1>
              <p className="mt-2 text-[17px] leading-[26px] text-muted">Seu treino de academia, simples.</p>
            </div>
            <ul className="flex flex-col gap-5">
              {[
                { icon: Dumbbell, text: 'Mostra o treino do dia, um exercício por vez.' },
                { icon: TrendingUp, text: 'Guarda seus pesos para você ver que está evoluindo.' },
                { icon: Ruler, text: 'Com suas medidas, mostra o que falta em cada parte do corpo.' }
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-4 text-[17px] leading-[26px]">
                  <Icon className="w-6 h-6 mt-0.5 text-gold shrink-0" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            <p className="text-[14px] text-muted">Tudo fica salvo só no seu celular.</p>
            <button type="button" onClick={() => setStep(2)} className={btnPrimary}>
              Começar
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 flex flex-col gap-6 pt-2">
            <h1 className="text-[28px] leading-9 font-extrabold">Sobre você</h1>
            {errorBox}
            <div className="grid grid-cols-3 gap-3">
              <label className="col-span-2 flex flex-col gap-1.5">
                <span className="text-[15px] font-semibold">Seu nome</span>
                <input
                  id="onboarding-name-input"
                  type="text"
                  value={nome}
                  onChange={(e) => {
                    setNome(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Ex.: João"
                  className="h-14 rounded-[14px] border border-[#2E2A24] bg-raised px-4 text-[18px] font-bold focus:outline-none focus:border-gold"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[15px] font-semibold">Peso (kg)</span>
                <input
                  id="onboarding-weight-input"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={pesoOpcional}
                  onChange={(e) => setPesoOpcional(e.target.value)}
                  className="h-14 rounded-[14px] border border-[#2E2A24] bg-raised px-4 text-[18px] font-bold focus:outline-none focus:border-gold"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[15px] font-semibold">Há quanto tempo você treina?</span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['Iniciante', 'Menos de 1 ano'],
                  ['Intermediário', '1 a 3 anos'],
                  ['Avançado', 'Mais de 3']
                ] as const).map(([lvl, label]) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={experiencia === lvl}
                    onClick={() => setExperiencia(lvl)}
                    className={`min-h-[52px] px-2 rounded-[14px] text-[14px] font-bold cursor-pointer ${
                      experiencia === lvl ? 'bg-fg text-[#12100D]' : 'bg-surface border border-[#26221D] text-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[15px] font-semibold">O que você quer?</span>
              <div className="rounded-[20px] border border-[#26221D] bg-surface overflow-hidden">
                {OBJECTIVES.map((obj) => {
                  const on = objetivo === obj.id;
                  return (
                    <button
                      key={obj.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setObjetivo(obj.id)}
                      className="w-full min-h-[64px] px-4 py-3 flex items-center justify-between gap-3 text-left border-t border-[#221F1B] first:border-t-0 cursor-pointer"
                    >
                      <span>
                        <span className="block text-[16px] font-bold">{obj.title}</span>
                        <span className="block text-[14px] text-muted">{obj.desc}</span>
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          on ? 'bg-gold text-[#12100D]' : 'border border-[#3A352E]'
                        }`}
                      >
                        {on && <Check className="w-4 h-4" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1" />
            <button type="button" onClick={handleNextFromStep3} className={btnPrimary}>
              Continuar
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="flex-1 flex flex-col gap-6 pt-2">
            <h1 className="text-[28px] leading-9 font-extrabold">Seus dias de treino</h1>
            {errorBox}
            <div className="flex flex-col gap-2">
              <span className="text-[15px] font-semibold">Em quais dias você vai à academia?</span>
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_PILLS.map((d) => {
                  const on = diasSelecionados.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={on}
                      aria-label={d.full}
                      onClick={() => handleToggleDay(d.id)}
                      className={`h-12 rounded-xl text-[14px] font-bold cursor-pointer ${
                        on ? 'bg-gold text-[#12100D]' : 'bg-surface border border-[#26221D] text-muted'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[14px] text-muted">{diasSelecionados.length} dias por semana</p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[15px] font-semibold">Quanto tempo você tem por treino?</span>
              <div className="grid grid-cols-4 gap-2">
                {[45, 60, 75, 90].map((min) => (
                  <button
                    key={min}
                    type="button"
                    aria-pressed={duracaoMediaMin === min}
                    onClick={() => setDuracaoMediaMin(min)}
                    className={`h-12 rounded-xl text-[15px] font-bold cursor-pointer ${
                      duracaoMediaMin === min ? 'bg-fg text-[#12100D]' : 'bg-surface border border-[#26221D] text-muted'
                    }`}
                  >
                    {min} min
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1" />
            <button
              type="button"
              onClick={() => {
                if (diasSelecionados.length === 0) {
                  setValidationError('Marque pelo menos 1 dia.');
                  return;
                }
                handleFinalize('inicio');
              }}
              className={btnPrimary}
            >
              Pronto
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
