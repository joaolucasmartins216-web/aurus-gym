import React from 'react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userName?: string;
}

/** Cabeçalho mínimo: marca à esquerda, atalho do perfil à direita. */
export function Header({ setActiveTab, userName = 'Atleta' }: HeaderProps) {
  const initial = (userName || 'A').trim().charAt(0).toUpperCase() || 'A';

  return (
    <header className="w-full pt-safe bg-ink">
      <div className="h-16 px-5 max-w-md mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveTab('inicio')}
          className="text-[15px] font-extrabold tracking-[0.08em] text-gold cursor-pointer min-h-[44px]"
        >
          AURUS
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('perfil')}
          aria-label={`Perfil de ${userName}`}
          className="w-11 h-11 rounded-full border border-[#2A2621] bg-surface text-fg text-[15px] font-bold flex items-center justify-center cursor-pointer"
        >
          {initial}
        </button>
      </div>
    </header>
  );
}
