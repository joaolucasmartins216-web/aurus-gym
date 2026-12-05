/**
 * Formulário de medidas em 3 passos curtos: sobre você, tronco, braços e pernas.
 * Sem termos técnicos; a conta da proporção continua a mesma (goldenMath).
 */
import React from 'react';
import { Check } from 'lucide-react';
import { BiometricMetrics, GoldenAnalysis, UserProfile } from '../types';
import { ALL_WEEK_DAYS } from '../utils/constants';

interface BiometricsWizardProps {
  wizardStep: number;
  setWizardStep: (step: number) => void;
  profile: UserProfile;
  metrics: BiometricMetrics;
  goldenAnalysis: GoldenAnalysis;
  onProfileChange: (field: keyof UserProfile, value: any) => void;
  onMetricChange: (field: keyof BiometricMetrics, value: any) => void;
  onToggleTrainingDay: (dayId: string) => void;
  onSaveAndFinish: (targetTab: string) => void;
  onSaveAndGenerateAi: () => void;
  isSaving: boolean;
  isGeneratingAi: boolean;
  onboardingCompleted: boolean;
}

const inputClass =
  'w-full h-14 rounded-[14px] border border-[#2E2A24] bg-raised px-4 text-[18px] font-bold text-fg focus:outline-none focus:border-gold';

function Field(props: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[15px] font-semibold">{props.label}</span>
      {props.hint && <span className="text-[14px] leading-5 text-muted">{props.hint}</span>}
      {props.children}
    </label>
  );
}

function NumberField(props: {
  label: string;
  hint?: string;
  value: number;
  step?: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={props.label} hint={props.hint}>
      <input
        type="number"
        inputMode="decimal"
        step={props.step || '0.1'}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

const STEPS = ['Sobre você', 'Tronco', 'Braços e pernas'];

export function BiometricsWizard({
  wizardStep,
  setWizardStep,
  profile,
  metrics,
  onProfileChange,
  onMetricChange,
  onToggleTrainingDay,
  onSaveAndFinish,
  onSaveAndGenerateAi,
  isSaving,
  isGeneratingAi
}: BiometricsWizardProps) {
  const step = Math.min(3, Math.max(1, wizardStep || 1));
  const activeDays = profile.diasSelecionados || [];

  return (
    <div className="flex flex-col gap-6 pb-4 text-fg">
      <div>
        <p className="text-[15px] text-muted">
          Passo {step} de 3 · {STEPS[step - 1]}
        </p>
        <h1 className="mt-1 text-[28px] leading-9 font-extrabold">Suas medidas</h1>
        <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`h-1 rounded-full ${s <= step ? 'bg-gold' : 'bg-[#221F1B]'}`} />
          ))}
        </div>
      </div>

      {step === 1 && (
        <div className="flex flex-col gap-5">
          <Field label="Seu nome">
            <input
              type="text"
              value={profile.nome}
              onChange={(e) => onProfileChange('nome', e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <NumberField label="Idade" step="1" value={metrics.idade} onChange={(v) => onMetricChange('idade', v)} />
            <NumberField label="Peso (kg)" value={metrics.peso} onChange={(v) => onMetricChange('peso', v)} />
            <NumberField label="Altura (cm)" step="0.5" value={metrics.altura} onChange={(v) => onMetricChange('altura', v)} />
          </div>
          <Field label="Há quanto tempo você treina?">
            <select
              value={profile.experiencia}
              onChange={(e) => onProfileChange('experiencia', e.target.value)}
              className={inputClass}
            >
              <option value="Iniciante">Menos de 1 ano</option>
              <option value="Intermediário">De 1 a 3 anos</option>
              <option value="Avançado">Mais de 3 anos</option>
            </select>
          </Field>
          <Field label="Pratica outro esporte?">
            <select
              value={profile.esporteComplementar}
              onChange={(e) => onProfileChange('esporteComplementar', e.target.value)}
              className={inputClass}
            >
              <option value="Apenas Musculação Clássica">Não, só musculação</option>
              <option value="Futsal / Futebol & Vôlei">Futebol ou vôlei</option>
              <option value="Futevôlei & Beach Sports">Futevôlei ou esporte de praia</option>
              <option value="Corrida de Rua & Endurance">Corrida</option>
              <option value="Lutas / Artes Marciais">Luta</option>
            </select>
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-[15px] font-semibold">Em quais dias você vai treinar?</span>
            <div className="grid grid-cols-7 gap-1.5">
              {ALL_WEEK_DAYS.map((d) => {
                const on = activeDays.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={d.full}
                    onClick={() => onToggleTrainingDay(d.id)}
                    className={`h-12 rounded-xl text-[14px] font-bold cursor-pointer ${
                      on ? 'bg-gold text-[#12100D]' : 'bg-surface border border-[#26221D] text-muted'
                    }`}
                  >
                    {d.short.charAt(0) + d.short.slice(1, 3).toLowerCase()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-5">
          <p className="text-[15px] leading-[22px] text-muted">
            Use uma fita métrica, sem apertar. Se não souber alguma, pode deixar como está.
          </p>
          <NumberField
            label="Pulso (cm)"
            hint="Logo acima do ossinho do punho. Ele mostra o tamanho do seu esqueleto."
            value={metrics.pulso}
            onChange={(v) => onMetricChange('pulso', v)}
          />
          <NumberField label="Ombros (cm)" hint="Volta inteira, passando pela parte mais larga." value={metrics.ombros} onChange={(v) => onMetricChange('ombros', v)} />
          <NumberField label="Peito (cm)" hint="Na altura dos mamilos." value={metrics.peito} onChange={(v) => onMetricChange('peito', v)} />
          <NumberField label="Cintura (cm)" hint="Na altura do umbigo, sem encolher a barriga." value={metrics.cintura} onChange={(v) => onMetricChange('cintura', v)} />
          <NumberField label="Quadril (cm)" value={metrics.quadril} onChange={(v) => onMetricChange('quadril', v)} />
          <NumberField label="Pescoço (cm)" value={metrics.pescoco} onChange={(v) => onMetricChange('pescoco', v)} />
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-5">
          <NumberField label="Braço (cm)" hint="Com o braço dobrado e contraído, na parte mais grossa." value={metrics.braco} onChange={(v) => onMetricChange('braco', v)} />
          <NumberField label="Coxa (cm)" hint="No meio da coxa." value={metrics.coxa} onChange={(v) => onMetricChange('coxa', v)} />
          <NumberField label="Panturrilha (cm)" hint="Na parte mais grossa." value={metrics.panturrilha} onChange={(v) => onMetricChange('panturrilha', v)} />
        </div>
      )}

      <div className="flex flex-col gap-2.5 pt-2">
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setWizardStep(step + 1)}
            className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer"
          >
            Continuar
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => onSaveAndFinish('evolucao')}
              className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Check className="w-5 h-5" strokeWidth={3} /> Salvar medidas
            </button>
            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={onSaveAndGenerateAi}
              className="h-12 rounded-[14px] border border-[#2E2A24] bg-raised text-[15px] font-bold cursor-pointer disabled:opacity-60"
            >
              {isGeneratingAi ? 'Montando…' : 'Salvar e montar meus treinos de novo'}
            </button>
          </>
        )}
        {step > 1 && (
          <button
            type="button"
            onClick={() => setWizardStep(step - 1)}
            className="min-h-[48px] text-[15px] font-bold text-muted cursor-pointer"
          >
            Voltar
          </button>
        )}
      </div>
    </div>
  );
}
