import React from 'react';
import { Plus } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface HeaderProps {
  onOpenCreate: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenCreate }) => {
  return (
    <header className="w-full pt-8 pb-3 px-5 flex items-start justify-between select-none">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Journey
        </h1>
        <p className="text-sm text-neutral-500 font-normal leading-tight max-w-[260px]">
          Track daily care and progress in one simple view
        </p>
      </div>

      <button
        onClick={() => {
          triggerHaptic('light');
          onOpenCreate();
        }}
        className="w-11 h-11 rounded-full bg-neutral-900 text-white flex items-center justify-center shadow-md hover:bg-black active:scale-95 transition-all mt-1 shrink-0"
        title="Add new task"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>
    </header>
  );
};
