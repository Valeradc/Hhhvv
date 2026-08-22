import React from 'react';
import { Plus, Bot, ListTodo, MessageSquare } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface HeaderProps {
  activeView: 'tracker' | 'chat';
  onViewChange: (view: 'tracker' | 'chat') => void;
  onOpenCreate: () => void;
  onOpenSync: () => void;
  remindersEnabled?: boolean;
  pendingCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onViewChange,
  onOpenCreate,
  onOpenSync,
  remindersEnabled = true,
  pendingCount = 0
}) => {
  return (
    <header className="w-full pt-6 pb-2 px-5 space-y-3 select-none">
      <div className="flex items-start justify-between">
        <div className="space-y-0.5">
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
            Journey
          </h1>
          <p className="text-xs text-neutral-500 font-normal leading-tight">
            Трекер заботы и персональный Telegram бот
          </p>
        </div>

        <div className="flex items-center gap-2 mt-0.5 shrink-0">
          {/* Telegram Sync & Bot Reminders Settings Button */}
          <button
            onClick={() => {
              triggerHaptic('light');
              onOpenSync();
            }}
            className="w-10 h-10 rounded-full bg-white border border-neutral-200 text-neutral-800 flex items-center justify-center shadow-2xs hover:bg-neutral-50 active:scale-95 transition-all relative"
            title="Настройки Telegram бота и напоминаний"
          >
            <Bot className="w-4.5 h-4.5 text-neutral-700" />
            {remindersEnabled && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 absolute top-1.5 right-1.5 ring-2 ring-white" />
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
      </div>

      {/* Segmented Switcher between Tracker & Bot Chat */}
      <div className="bg-neutral-200/70 p-1 rounded-2xl flex items-center gap-1 border border-neutral-200/50">
        <button
          onClick={() => {
            triggerHaptic('light');
            onViewChange('tracker');
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeView === 'tracker'
              ? 'bg-white text-neutral-900 shadow-2xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <ListTodo className="w-3.5 h-3.5" />
          <span>План задач</span>
          {pendingCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-neutral-100 text-neutral-800 text-[10px] font-bold">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => {
            triggerHaptic('light');
            onViewChange('chat');
          }}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeView === 'chat'
              ? 'bg-white text-neutral-900 shadow-2xs'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
          <span>Чат с ботом</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        </button>
      </div>
    </header>
  );
};
