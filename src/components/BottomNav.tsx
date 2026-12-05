import React from 'react';
import { Dumbbell, Home, TrendingUp, User } from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  redZonesCount?: number;
}

/** As 4 abas do app. Telas internas (scanner, rotina, medidas) acendem a aba de onde vieram. */
const ITEMS = [
  { id: 'inicio', matchIds: ['inicio'], label: 'Hoje', icon: Home },
  { id: 'executar', matchIds: ['executar'], label: 'Treino', icon: Dumbbell },
  { id: 'evolucao', matchIds: ['evolucao', 'scanner'], label: 'Progresso', icon: TrendingUp },
  { id: 'perfil', matchIds: ['perfil', 'questionario', 'ia', 'exercicios'], label: 'Perfil', icon: User }
];

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-ink border-t border-[#221F1B]"
    >
      <div className="max-w-md mx-auto grid grid-cols-4 px-2 pt-2 pb-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchIds.includes(activeTab);
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[52px] gap-1 select-none cursor-pointer transition-colors ${
                isActive ? 'text-gold' : 'text-subtle'
              }`}
            >
              <Icon className="w-6 h-6" strokeWidth={isActive ? 2.3 : 2} />
              <span className={`text-[13px] leading-none ${isActive ? 'font-bold' : 'font-semibold'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
