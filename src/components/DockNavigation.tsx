import React from 'react';
import { LayoutGrid, Calendar, TrendingUp, User } from 'lucide-react';
import { TabType } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface DockNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const DockNavigation: React.FC<DockNavigationProps> = ({
  activeTab,
  onTabChange,
}) => {
  const tabs = [
    { id: 'home', label: 'Главная', icon: LayoutGrid },
    { id: 'calendar', label: 'Календарь', icon: Calendar },
    { id: 'analytics', label: 'Аналитика', icon: TrendingUp },
    { id: 'profile', label: 'Профиль', icon: User },
  ];

  const handleSelect = (tab: TabType) => {
    if (activeTab !== tab) {
      triggerHaptic('light');
      onTabChange(tab);
    }
  };

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none">
      <nav className="glass-dock px-3 py-2 rounded-full flex items-center gap-1 sm:gap-3 pointer-events-auto shadow-2xl max-w-sm w-full justify-around border border-white/10">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;

          return (
            <button
              key={t.id}
              onClick={() => handleSelect(t.id as TabType)}
              className={`flex items-center gap-1.5 py-2 px-3.5 rounded-full transition-all duration-300 relative ${
                isActive
                  ? 'bg-[#FFD700] text-black font-bold shadow-lg shadow-[#FFD700]/30 scale-105'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              {isActive && (
                <span className="text-xs tracking-tight animate-fade-in font-medium">
                  {t.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
