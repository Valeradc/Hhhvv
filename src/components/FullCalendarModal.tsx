import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, CheckCircle2, Flame } from 'lucide-react';
import { 
  getMonthGrid, 
  MONTH_NAMES_RU, 
  WEEKDAYS_RU_SHORT, 
  formatDateKey, 
  isSameDay 
} from '../utils/dateUtils';
import { DayProgress } from '../types';

interface FullCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  dayProgressMap: Record<string, DayProgress>;
}

export const FullCalendarModal: React.FC<FullCalendarModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  dayProgressMap,
}) => {
  if (!isOpen) return null;

  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth());

  const grid = getMonthGrid(currentYear, currentMonth);
  const today = new Date();

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
  };

  const handleSelectDay = (date: Date) => {
    onSelectDate(date);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md bg-[#16161c] border border-white/10 rounded-3xl p-5 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700]">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Календарь привычек</h3>
              <p className="text-xs text-slate-400">Выберите день для просмотра статусов</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between py-4">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 active:scale-90 transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <h4 className="font-bold text-base text-white tracking-wide font-mono">
            {MONTH_NAMES_RU[currentMonth]} {currentYear}
          </h4>

          <button
            onClick={handleNextMonth}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 active:scale-90 transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Weekday Labels */}
        <div className="grid grid-cols-7 gap-1 text-center py-1 border-b border-white/5 mb-2">
          {WEEKDAYS_RU_SHORT.map((wd) => (
            <span key={wd} className="text-xs font-semibold text-slate-500 uppercase font-mono">
              {wd}
            </span>
          ))}
        </div>

        {/* Grid Days */}
        <div className="grid grid-cols-7 gap-1.5 overflow-y-auto no-scrollbar py-1">
          {grid.map(({ date, isCurrentMonth, key }) => {
            const isSelected = isSameDay(date, selectedDate);
            const isToday = isSameDay(date, today);
            const progress = dayProgressMap[key] || { total: 0, done: 0, skipped: 0, percent: 0 };

            return (
              <button
                key={key}
                onClick={() => handleSelectDay(date)}
                disabled={!isCurrentMonth}
                className={`aspect-square rounded-2xl p-1 flex flex-col items-center justify-between transition-all relative ${
                  !isCurrentMonth
                    ? 'opacity-20 cursor-not-allowed bg-transparent'
                    : isSelected
                    ? 'bg-[#FFD700] text-black font-bold shadow-lg shadow-[#FFD700]/30 scale-105 z-10'
                    : isToday
                    ? 'bg-[#252532] border-2 border-[#FFD700] text-white font-bold'
                    : 'bg-[#1e1e26] border border-white/5 hover:border-white/20 text-slate-200'
                }`}
              >
                <span className={`text-xs font-mono font-bold ${
                  isSelected ? 'text-black' : isToday ? 'text-[#FFD700]' : 'text-slate-200'
                }`}>
                  {date.getDate()}
                </span>

                {/* Heatmap / Status Dots */}
                {isCurrentMonth && progress.total > 0 && (
                  <div className="flex items-center justify-center gap-0.5 w-full my-0.5">
                    {progress.percent === 100 ? (
                      <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-black' : 'bg-[#FFD700] gold-glow'}`} />
                    ) : progress.done > 0 ? (
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-black/70' : 'bg-amber-400'}`} />
                    ) : progress.skipped > 0 ? (
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-black/40' : 'bg-slate-500'}`} />
                    ) : (
                      <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-black/20' : 'bg-white/10'}`} />
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-around text-[11px] text-slate-400 font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFD700] gold-glow" />
            <span>100% Выполнено</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>Частично</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span>Пропущено</span>
          </div>
        </div>
      </div>
    </div>
  );
};
