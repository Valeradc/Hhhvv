import React from 'react';
import { Sparkles } from 'lucide-react';
import { HabitLog } from '../types';
import { formatDateKey } from '../utils/dateUtils';

interface InsightBannerProps {
  selectedDate: Date;
  logs: Record<string, HabitLog>;
}

export const InsightBanner: React.FC<InsightBannerProps> = ({ selectedDate, logs }) => {
  // Compute progress for yesterday or selected date
  const todayKey = formatDateKey(selectedDate);
  const logValues: HabitLog[] = Object.values(logs);
  const doneCount = logValues.filter(
    (l) => l.date === todayKey && l.status === 'done'
  ).length;

  let message = "You completed yesterday's task. Keep it up";
  if (doneCount > 0) {
    message = `Great job! You have completed ${doneCount} care task${doneCount > 1 ? 's' : ''} today.`;
  }

  return (
    <div className="w-full px-5 my-2">
      <div className="w-full bg-[#F6EFFE]/80 border-2 border-dashed border-purple-300/80 rounded-3xl p-4 flex items-start gap-3 text-purple-950 shadow-2xs transition-all">
        <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="w-5 h-5 text-purple-600 stroke-[2]" />
        </div>

        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-purple-900 tracking-tight">
            Lumina Insight
          </h3>
          <p className="text-xs text-purple-700/90 leading-relaxed font-normal">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
};
