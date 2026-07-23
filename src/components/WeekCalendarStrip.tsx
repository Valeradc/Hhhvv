import React from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { 
  getWeekDays, 
  formatDateKey, 
  isSameDay, 
  MONTH_NAMES_RU, 
  WEEKDAYS_RU_SHORT, 
  getFormattedDateTitle 
} from '../utils/dateUtils';
import { DayProgress } from '../types';

interface WeekCalendarStripProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  dayProgressMap: Record<string, DayProgress>;
  onOpenFullCalendar: () => void;
}

export const WeekCalendarStrip: React.FC<WeekCalendarStripProps> = ({
  selectedDate,
  onSelectDate,
  dayProgressMap,
  onOpenFullCalendar,
}) => {
  const weekDays = getWeekDays(selectedDate);
  const today = new Date();
  const currentMonthName = MONTH_NAMES_RU[selectedDate.getMonth()];
  const currentYear = selectedDate.getFullYear();

  const handlePrevWeek = () => {
    const prev = new Date(selectedDate);
    prev.setDate(selectedDate.getDate() - 7);
    onSelectDate(prev);
  };

  const handleNextWeek = () => {
    const next = new Date(selectedDate);
    next.setDate(selectedDate.getDate() + 7);
    onSelectDate(next);
  };

  const handleGoToday = () => {
    onSelectDate(new Date());
  };

  return (
    <div className="px-4 py-3 bg-[#111115] border-b border-white/5 shadow-inner">
      {/* Month & Controls Row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-200 tracking-wide">
            {currentMonthName} <span className="text-slate-500 font-mono text-xs">{currentYear}</span>
          </h2>
          {!isSameDay(selectedDate, today) && (
            <button
              onClick={handleGoToday}
              className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-[#FFD700] hover:bg-white/10 transition-colors flex items-center gap-1 active:scale-95"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Сегодня
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handlePrevWeek}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors active:scale-90"
            title="Предыдущая неделя"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <button
            onClick={onOpenFullCalendar}
            className="px-2.5 py-1 rounded-lg bg-[#1c1c24] border border-white/10 text-xs text-slate-300 hover:text-[#FFD700] hover:border-[#FFD700]/30 transition-all flex items-center gap-1.5 active:scale-95 shadow-sm"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-[#FFD700]" />
            <span className="font-medium">Календарь</span>
          </button>

          <button
            onClick={handleNextWeek}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors active:scale-90"
            title="Следующая неделя"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Week Days Row */}
      <div className="grid grid-cols-7 gap-1.5">
        {weekDays.map((day, idx) => {
          const dateKey = formatDateKey(day);
          const isSelected = isSameDay(day, selectedDate);
          const isToday = isSameDay(day, today);
          const progress = dayProgressMap[dateKey] || { total: 0, done: 0, skipped: 0, percent: 0 };

          // Day of week short index (Mon=0)
          const weekdayLabel = WEEKDAYS_RU_SHORT[idx];

          return (
            <button
              key={dateKey}
              onClick={() => onSelectDate(day)}
              className={`flex flex-col items-center justify-between py-2.5 px-1 rounded-2xl transition-all relative neo-card-interactive ${
                isSelected
                  ? 'active-day text-[#121212] font-bold shadow-lg shadow-[#FFD700]/30 scale-105'
                  : 'neo-btn text-slate-400 hover:text-slate-200'
              }`}
            >
              {/* Day Name */}
              <span className={`text-[10px] font-bold uppercase tracking-wider ${
                isSelected ? 'text-[#121212]' : isToday ? 'accent-gold font-extrabold' : 'text-slate-500'
              }`}>
                {weekdayLabel}
              </span>

              {/* Day Number */}
              <span className={`text-base font-bold my-0.5 font-mono ${
                isSelected ? 'text-[#121212] scale-110' : isToday ? 'accent-gold' : 'text-slate-200'
              }`}>
                {day.getDate()}
              </span>

              {/* Completion Progress Dots/Indicator */}
              <div className="flex items-center gap-0.5 mt-0.5">
                {progress.total > 0 ? (
                  <div className="w-full flex justify-center gap-0.5">
                    {progress.percent === 100 ? (
                      <span className={`w-2.5 h-1 rounded-full ${isSelected ? 'bg-black' : 'bg-[#FFD700] gold-glow'}`} />
                    ) : progress.done > 0 ? (
                      <span className={`w-2 h-1 rounded-full ${isSelected ? 'bg-black/60' : 'bg-amber-400/80'}`} />
                    ) : progress.skipped > 0 ? (
                      <span className={`w-1.5 h-1 rounded-full ${isSelected ? 'bg-black/40' : 'bg-slate-600'}`} />
                    ) : (
                      <span className={`w-1.5 h-1 rounded-full ${isSelected ? 'bg-black/20' : 'bg-white/10'}`} />
                    )}
                  </div>
                ) : (
                  <span className="w-1 h-1 rounded-full bg-transparent" />
                )}
              </div>

              {/* Today Pill marker if not selected */}
              {isToday && !isSelected && (
                <span className="absolute -top-1 right-1/2 translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FFD700]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Header Subtitle */}
      <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium text-slate-300">
          {getFormattedDateTitle(selectedDate)}
        </span>
        <span className="font-mono text-[11px] text-[#FFD700]/90 font-semibold">
          {(dayProgressMap[formatDateKey(selectedDate)]?.done || 0)} из {(dayProgressMap[formatDateKey(selectedDate)]?.total || 0)} выполнено
        </span>
      </div>
    </div>
  );
};
