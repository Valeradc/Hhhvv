import React from 'react';
import { Plus, Bot } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface HeaderProps {
  onOpenCreate: () => void;
  onOpenSync: () => void;
  remindersEnabled?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCreate,
  onOpenSync,
  remindersEnabled = true
}) => {
  return (
    <header className="w-full pt-6 pb-2 px-5 select-none flex items-center justify-between">
      <div className="space-y-0.5">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Journey
        </h1>
        <p className="text-xs text-neutral-500 font-normal leading-tight">
          Трекер заботы и персональных задач
        </p>
      </div>

      <div className="flex items-center gap-2 mt-0.5 shrink-0">
        {/* Telegram Bot Sync & Reminders Settings */}
        <button
          onClick={() => {
            triggerHaptic('light');
            onOpenSync();
          }}
          className="w-10 h-10 rounded-full bg-white border border-neutral-200 text-neutral-800 flex items-center justify-center shadow-2xs hover:bg-neutral-50 active:scale-95 transition-all relative"
          title="Настройка напоминаний Telegram"
        >
          <Bot className="w-5 h-5 text-neutral-700" />
          {remindersEnabled && (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute top-1.5 right-1.5 ring-2 ring-white animate-pulse" />
          )}
        </button>

        {/* Plus Button */}
        <button
          onClick={() => {
            triggerHaptic('light');
            onOpenCreate();
          }}
          className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center shadow-xs hover:bg-black active:scale-95 transition-all"
          title="Добавить задачу"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>
    </header>
  );
};
