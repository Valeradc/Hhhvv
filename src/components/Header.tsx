import React from 'react';
import { Plus } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface HeaderProps {
  onOpenCreate: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCreate
}) => {
  return (
    <header className="w-full pt-6 pb-2 px-5 select-none flex items-center justify-between">
      <div className="space-y-0.5">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Трекер задач
        </h1>
        <p className="text-xs text-neutral-500 font-normal leading-tight">
          Персональный список дел и напоминания
        </p>
      </div>

      <div className="flex items-center gap-2 mt-0.5 shrink-0">
        {/* Plus Button */}
        <button
          onClick={() => {
            triggerHaptic('light');
            onOpenCreate();
          }}
          className="w-11 h-11 rounded-full bg-neutral-900 text-white flex items-center justify-center shadow-md hover:bg-black active:scale-95 transition-all"
          title="Добавить задачу"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>
    </header>
  );
};
