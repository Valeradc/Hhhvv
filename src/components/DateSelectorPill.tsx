import React from 'react';
import { ChevronDown } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface DateSelectorPillProps {
  selectedDate: Date;
  onOpenMonthPicker: () => void;
}

export const DateSelectorPill: React.FC<DateSelectorPillProps> = ({
  selectedDate,
  onOpenMonthPicker
}) => {
  const monthsEN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const monthName = monthsEN[selectedDate.getMonth()];
  const dayNum = selectedDate.getDate();

  return (
    <div className="w-full px-5 flex justify-end my-1">
      <button
        onClick={() => {
          triggerHaptic('light');
          onOpenMonthPicker();
        }}
        className="px-3.5 py-1.5 bg-white border border-neutral-200/80 rounded-full shadow-xs text-xs font-semibold text-neutral-700 flex items-center gap-1.5 hover:bg-neutral-50 active:scale-95 transition-all"
      >
        <span>{`${monthName} ${dayNum}`}</span>
        <ChevronDown className="w-3.5 h-3.5 text-neutral-400 stroke-[2.5]" />
      </button>
    </div>
  );
};
