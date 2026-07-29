import React, { useRef, useEffect } from 'react';
import { Check } from 'lucide-react';
import { formatDateKey, isSameDay } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/telegram';
import { HabitLog } from '../types';

interface WeekDateStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  logs: Record<string, HabitLog>;
}

export const WeekDateStrip: React.FC<WeekDateStripProps> = ({
  selectedDate,
  onSelectDate,
  logs
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate 15 days range centered around today (7 days past, today, 7 days future)
  const today = new Date();
  const days: Date[] = [];

  for (let i = -7; i <= 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }

  const daysEN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Check if a given date has at least 1 completed task
  const isDateCompleted = (date: Date) => {
    const dateKey = formatDateKey(date);
    const logValues: HabitLog[] = Object.values(logs);
    return logValues.some(
      (log) => log.date === dateKey && log.status === 'done'
    );
  };

  // Scroll active item to center on load
  useEffect(() => {
    if (containerRef.current) {
      const activeEl = containerRef.current.querySelector('[data-selected="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest'
        });
      }
    }
  }, [selectedDate]);

  return (
    <div className="w-full py-2">
      <div
        ref={containerRef}
        className="flex items-center gap-3 overflow-x-auto no-scrollbar px-5 py-2 scroll-smooth"
      >
        {days.map((d) => {
          const isSelected = isSameDay(d, selectedDate);
          const isTodayDate = isSameDay(d, today);
          const dayName = daysEN[d.getDay()];
          const dayNum = d.getDate();
          const hasCompleted = isDateCompleted(d);

          return (
            <button
              key={d.toISOString()}
              data-selected={isSelected}
              onClick={() => {
                triggerHaptic('light');
                onSelectDate(d);
              }}
              className="flex flex-col items-center gap-2 group shrink-0 transition-transform active:scale-95"
            >
              {/* Day of Week Label */}
              <span
                className={`text-xs font-semibold tracking-tight transition-colors ${
                  isSelected
                    ? 'text-neutral-900 font-bold'
                    : 'text-neutral-400 group-hover:text-neutral-600'
                }`}
              >
                {dayName}
              </span>

              {/* Day Oval-Rectangular Pill Capsule */}
              <div
                className={`w-[56px] h-[72px] rounded-full flex flex-col items-center justify-center relative transition-all duration-200 ${
                  isSelected
                    ? 'bg-gradient-to-b from-neutral-800 via-neutral-900 to-black text-white shadow-lg shadow-black/20 scale-105'
                    : 'bg-white text-neutral-900 border border-neutral-100/80 shadow-2xs hover:border-neutral-200'
                }`}
              >
                <span
                  className={`text-lg font-bold tracking-tight leading-none ${
                    isSelected ? 'text-white font-extrabold' : 'text-neutral-900'
                  }`}
                >
                  {dayNum}
                </span>

                {/* Checkmark badge or today dot */}
                {hasCompleted ? (
                  <div
                    className={`mt-1.5 w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                ) : isTodayDate ? (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-2 ${
                      isSelected ? 'bg-white' : 'bg-neutral-900'
                    }`}
                  />
                ) : (
                  <div className="h-5 mt-1.5" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
