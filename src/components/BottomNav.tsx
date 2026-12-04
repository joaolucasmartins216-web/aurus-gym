import React from 'react';
import {
  BookOpen,
  Dumbbell,
  Home,
  TrendingUp,
  User
} from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  redZonesCount?: number;
}

export function BottomNav({
  activeTab,
  setActiveTab
}: BottomNavProps) {
  const items = [
    {
      id: 'inicio',
      matchIds: ['inicio'],
      label: 'Início',
      icon: Home
    },
    {
      id: 'executar',
      matchIds: ['executar'],
      label: 'Treinar',
      icon: Dumbbell
    },
    {
      id: 'evolucao',
      matchIds: ['evolucao', 'scanner'],
      label: 'Evolução',
      icon: TrendingUp
    },
    {
      id: 'ia',
      matchIds: ['ia', 'exercicios'],
      label: 'Exercícios',
      icon: BookOpen
    },
    {
      id: 'perfil',
      matchIds: ['perfil', 'questionario'],
      label: 'Perfil',
      icon: User
    }
  ];

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden pb-safe bg-ink/95 backdrop-blur-xl"
    >
      <div className="hairline-gold" aria-hidden="true" />
      <div className="h-16 max-w-md mx-auto px-2 flex items-center justify-around">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchIds.includes(activeTab);

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center min-w-[56px] min-h-[48px] gap-1 transition-colors select-none cursor-pointer ${
                isActive
                  ? 'text-gold'
                  : 'text-muted hover:text-fg active:text-gold'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute -top-[9px] left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-gold shadow-[0_0_10px_rgba(201,169,97,0.8)]"
                />
              )}
              <Icon
                className={`w-[22px] h-[22px] transition-transform ${
                  isActive
                    ? 'text-gold stroke-[2.3]'
                    : 'text-muted stroke-[1.9]'
                }`}
              />

              <span
                className={`text-[11px] tracking-wide leading-none ${
                  isActive ? 'font-bold text-gold' : 'font-medium text-muted'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
