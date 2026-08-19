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
    <header className="w-full pt-8 pb-3 px-5 flex items-start justify-between select-none">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Journey
        </h1>
        <p className="text-sm text-neutral-500 font-normal leading-tight max-w-[240px]">
          Track daily care and progress in one simple view
        </p>
      </div>

      <div className="flex items-center gap-2 mt-1 shrink-0">
        {/* Telegram Sync & Bot Reminders Button */}
        <button
          onClick={() => {
            triggerHaptic('light');
            onOpenSync();
          }}
          className="w-11 h-11 rounded-full bg-white border border-neutral-200 text-neutral-800 flex items-center justify-center shadow-xs hover:bg-neutral-50 active:scale-95 transition-all relative"
          title="Синхронизация и уведомления в Telegram боте"
        >
          <Bot className="w-5 h-5 text-neutral-700" />
          {remindersEnabled && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-2 right-2 ring-2 ring-white" />
          )}
        </button>

        {/* Plus Button */}
        <button
          onClick={() => {
            triggerHaptic('light');
            onOpenCreate();
          }}
          className="w-11 h-11 rounded-full bg-neutral-900 text-white flex items-center justify-center shadow-md hover:bg-black active:scale-95 transition-all"
          title="Add new task"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      </div>
    </header>
  );
};
