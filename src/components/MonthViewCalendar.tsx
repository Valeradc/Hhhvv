import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Habit, HabitLog, Tag, ThemeMode } from '../types';
import { formatDateKey, isSameDay } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/telegram';

interface MonthViewCalendarProps {
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  habits: Habit[];
  logs: Record<string, HabitLog>;
  tags: Tag[];
  selectedTag: string;
  onSelectTag: (tagId: string) => void;
  onAddCustomTag?: (name: string) => void;
  theme: ThemeMode;
}

const MONTH_NAMES_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

const WEEKDAYS = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'];

export const MonthViewCalendar: React.FC<MonthViewCalendarProps> = ({
  selectedDate,
  onSelectDate,
  habits,
  logs,
  tags,
  selectedTag,
  onSelectTag,
  onAddCustomTag,
  theme,
}) => {
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  // Selected weekday column highlights (0 = SUN, 1 = MON, ... 6 = SAT)
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([]);

  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();

  // Navigation
  const handlePrevMonth = () => {
    triggerHaptic('light');
    setCurrentMonthDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    triggerHaptic('light');
    setCurrentMonthDate(new Date(year, month + 1, 1));
  };

  // Toggle Weekday Column Highlight
  const handleToggleWeekday = (weekdayIdx: number) => {
    triggerHaptic('medium');
    setSelectedWeekdays((prev) =>
      prev.includes(weekdayIdx)
        ? prev.filter((i) => i !== weekdayIdx)
        : [...prev, weekdayIdx]
    );
  };

  // Calculate calendar grid cells (Monday-first: 0 = ПН, 1 = ВТ ... 6 = ВС)
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const rawFirstDay = new Date(year, month, 1).getDay(); // 0 = Sun
  const firstDayIndex = (rawFirstDay + 6) % 7; // 0 = Mon, 6 = Sun
  const prevMonthDays = new Date(year, month, 0).getDate();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const calendarDays: Array<{
    date: Date;
    isCurrentMonth: boolean;
    dayNumber: number;
    dateKey: string;
    dayOfWeek: number;
    isPast: boolean;
  }> = [];

  // Prev month trailing
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const d = new Date(year, month - 1, dayNum);
    d.setHours(0, 0, 0, 0);
    calendarDays.push({
      date: d,
      isCurrentMonth: false,
      dayNumber: dayNum,
      dateKey: formatDateKey(d),
      dayOfWeek: (d.getDay() + 6) % 7,
      isPast: d < today
    });
  }

  // Current month
  for (let dNum = 1; dNum <= daysInMonth; dNum++) {
    const d = new Date(year, month, dNum);
    d.setHours(0, 0, 0, 0);
    calendarDays.push({
      date: d,
      isCurrentMonth: true,
      dayNumber: dNum,
      dateKey: formatDateKey(d),
      dayOfWeek: (d.getDay() + 6) % 7,
      isPast: d < today
    });
  }

  // Next month leading to complete grid rows
  const remainingCells = (7 - (calendarDays.length % 7)) % 7;
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    d.setHours(0, 0, 0, 0);
    calendarDays.push({
      date: d,
      isCurrentMonth: false,
      dayNumber: i,
      dateKey: formatDateKey(d),
      dayOfWeek: (d.getDay() + 6) % 7,
      isPast: d < today
    });
  }

  // Filter events / habits per date cell
  const getBadgesForDate = (dateKey: string, dateObj: Date) => {
    return habits.filter((h) => {
      if (h.archived) return false;

      // Filter by selected tag if not 'all'
      if (selectedTag !== 'all' && h.category !== selectedTag) {
        return false;
      }

      // If habit has explicit date, match exact date
      if (h.date) {
        return h.date === dateKey;
      }

      // Regular recurring habit
      return true;
    });
  };

  return (
    <div className="w-full flex flex-col space-y-3 select-none">
      
      {/* 1. Month Header Title & Year with Prev/Next Navigation */}
      <div className="flex items-center justify-between px-2 pt-1">
        <button
          onClick={handlePrevMonth}
          className={`p-2 rounded-full transition-all active:scale-90 ${
            theme === 'dark'
              ? 'text-neutral-400 hover:text-white hover:bg-white/10'
              : 'text-neutral-600 hover:text-black hover:bg-black/5'
          }`}
          title="Предыдущий месяц"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
        </button>

        <div className="flex flex-col items-center justify-center">
          <h2 className="text-3xl font-black tracking-tight font-sans">
            {MONTH_NAMES_RU[month]}
          </h2>
          <span className="text-[11px] font-bold tracking-widest uppercase text-neutral-500 -mt-1">
            {year}
          </span>
        </div>

        <button
          onClick={handleNextMonth}
          className={`p-2 rounded-full transition-all active:scale-90 ${
            theme === 'dark'
              ? 'text-neutral-400 hover:text-white hover:bg-white/10'
              : 'text-neutral-600 hover:text-black hover:bg-black/5'
          }`}
          title="Следующий месяц"
        >
          <ChevronRight className="w-5 h-5 stroke-[2.5]" />
        </button>
      </div>

      {/* 2. Interactive Days of Week Labels Header */}
      <div className="grid grid-cols-7 gap-1 px-1 text-center">
        {WEEKDAYS.map((dayLabel, idx) => {
          const isSelectedColumn = selectedWeekdays.includes(idx);
          return (
            <button
              key={dayLabel}
              onClick={() => handleToggleWeekday(idx)}
              className={`text-[10px] font-bold tracking-wider py-1.5 rounded-lg uppercase transition-all ${
                isSelectedColumn
                  ? 'bg-white text-black font-extrabold shadow-sm scale-105'
                  : theme === 'dark'
                  ? 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                  : 'text-neutral-500 hover:text-neutral-800 hover:bg-black/5'
              }`}
              title={`Нажмите, чтобы выделить столбец ${dayLabel}`}
            >
              {dayLabel}
            </button>
          );
        })}
      </div>

      {/* 3. Calendar Grid (7 columns x N rows) */}
      <div className="grid grid-cols-7 gap-1.5 px-1">
        {calendarDays.map((cell, idx) => {
          const isSelectedDate = isSameDay(cell.date, selectedDate);
          const isToday = isSameDay(cell.date, new Date());
          const isHighlightedColumn = selectedWeekdays.includes(cell.dayOfWeek);
          const cellBadges = getBadgesForDate(cell.dateKey, cell.date);

          // Opacity rule: past dates noticeably dimmed, today & future normal full brightness
          const isPastInMonth = cell.isPast && cell.isCurrentMonth;
          const isPastOutsideMonth = cell.isPast && !cell.isCurrentMonth;

          return (
            <button
              key={`${cell.dateKey}_${idx}`}
              onClick={() => {
                triggerHaptic('light');
                onSelectDate(cell.date);
              }}
              className={`min-h-[72px] sm:min-h-[82px] p-1.5 rounded-2xl flex flex-col justify-between items-start text-left transition-all relative overflow-hidden ${
                isSelectedDate
                  ? 'selected-date-frame bg-[#2c2c30] shadow-xl scale-[1.03] z-10'
                  : isHighlightedColumn
                  ? 'weekday-column-highlight border border-white/20'
                  : cell.isCurrentMonth
                  ? theme === 'dark'
                    ? 'bg-[#202023] hover:bg-[#28282c] border border-white/5'
                    : 'bg-white hover:bg-slate-100 border border-slate-200 shadow-sm'
                  : theme === 'dark'
                  ? 'bg-[#151517]/40 border border-transparent text-neutral-600'
                  : 'bg-slate-200/40 border border-transparent text-slate-400'
              } ${isPastInMonth ? 'opacity-40 hover:opacity-70' : isPastOutsideMonth ? 'opacity-20' : 'opacity-100'}`}
            >
              {/* Top Row: Day Number + Today Indicator */}
              <div className="flex items-center justify-between w-full">
                <span
                  className={`text-sm font-bold leading-none ${
                    isSelectedDate
                      ? 'text-white font-black'
                      : cell.isCurrentMonth
                      ? cell.isPast
                        ? theme === 'dark' ? 'text-neutral-400 font-medium' : 'text-slate-400 font-medium'
                        : theme === 'dark' ? 'text-white font-extrabold' : 'text-slate-900 font-extrabold'
                      : 'text-neutral-500 font-medium'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {isToday && !isSelectedDate && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" title="Сегодня" />
                )}
              </div>

              {/* Event / Habit Red/Colored Pill Badges matching screenshot */}
              <div className="w-full space-y-1 mt-1 overflow-hidden max-h-[46px]">
                {cellBadges.slice(0, 2).map((badge) => {
                  const logKey = `${badge.id}_${cell.dateKey}`;
                  const isDone = logs[logKey]?.status === 'done';

                  return (
                    <div
                      key={badge.id}
                      className={`text-[9px] font-medium leading-tight px-1 py-0.5 rounded truncate border ${
                        isDone
                          ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/30 line-through'
                          : 'bg-[#3d1819] text-[#ff453a] border-[#ff453a]/25'
                      }`}
                    >
                      {badge.title}
                    </div>
                  );
                })}

                {cellBadges.length > 2 && (
                  <div className="text-[8px] font-bold text-neutral-400 px-1">
                    +{cellBadges.length - 2} еще
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Tags Section below calendar grid */}
      <div className="w-full pt-1 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1 py-1">
          {tags.map((tag) => {
            const isSelected = selectedTag === tag.id;
            return (
              <button
                key={tag.id}
                onClick={() => {
                  triggerHaptic('light');
                  onSelectTag(tag.id);
                }}
                className={`tag-badge px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 border transition-all ${
                  isSelected
                    ? theme === 'dark'
                      ? 'bg-[#2d2d31] text-white border-white/30 shadow-md scale-105'
                      : 'bg-slate-900 text-white border-slate-900 shadow-md scale-105'
                    : theme === 'dark'
                    ? 'bg-[#1e1e21] text-neutral-400 border-white/5 hover:text-white'
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                {tag.icon && <span>{tag.icon}</span>}
                <span>{tag.name}</span>
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
};
