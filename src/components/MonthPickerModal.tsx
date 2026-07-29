import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthGrid, isSameDay, formatDateKey } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/telegram';
import { HabitLog } from '../types';

interface MonthPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  logs: Record<string, HabitLog>;
}

export const MonthPickerModal: React.FC<MonthPickerModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  logs
}) => {
  if (!isOpen) return null;

  const [currentViewDate, setCurrentViewDate] = useState<Date>(selectedDate);

  const year = currentViewDate.getFullYear();
  const month = currentViewDate.getMonth();

  const monthsEN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekdaysEN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const monthGrid = getMonthGrid(year, month);
  const today = new Date();

  const handlePrevMonth = () => {
    triggerHaptic('light');
    setCurrentViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    triggerHaptic('light');
    setCurrentViewDate(new Date(year, month + 1, 1));
  };

  const hasCompleted = (date: Date) => {
    const key = formatDateKey(date);
    const logValues: HabitLog[] = Object.values(logs);
    return logValues.some((l) => l.date === key && l.status === 'done');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in select-none">
      <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-4 border border-neutral-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-lg text-neutral-900">
              {monthsEN[month]} {year}
            </h3>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-600 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-600 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Weekday Labels */}
        <div className="grid grid-cols-7 text-center gap-1">
          {weekdaysEN.map((wd) => (
            <span key={wd} className="text-[11px] font-bold text-neutral-400 uppercase">
              {wd}
            </span>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {monthGrid.map((cell) => {
            const isSelected = isSameDay(cell.date, selectedDate);
            const isToday = isSameDay(cell.date, today);
            const isDone = hasCompleted(cell.date);

            return (
              <button
                key={cell.key}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectDate(cell.date);
                  onClose();
                }}
                className={`w-9 h-9 rounded-2xl flex flex-col items-center justify-center relative text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-neutral-900 text-white font-bold shadow-md scale-105'
                    : cell.isCurrentMonth
                    ? 'text-neutral-800 hover:bg-neutral-100'
                    : 'text-neutral-300'
                }`}
              >
                <span>{cell.date.getDate()}</span>
                {isDone && !isSelected && (
                  <span className="w-1 h-1 rounded-full bg-emerald-500 absolute bottom-1" />
                )}
                {isToday && !isSelected && !isDone && (
                  <span className="w-1 h-1 rounded-full bg-neutral-900 absolute bottom-1" />
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Actions */}
        <div className="pt-2 flex justify-between items-center border-t border-neutral-100">
          <button
            onClick={() => {
              triggerHaptic('light');
              onSelectDate(today);
              setCurrentViewDate(today);
              onClose();
            }}
            className="text-xs font-bold text-neutral-900 hover:underline"
          >
            Go to Today
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-100 text-neutral-800 rounded-xl text-xs font-semibold hover:bg-neutral-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
