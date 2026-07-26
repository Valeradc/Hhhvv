import React from 'react';
import { Check, Plus, Trash2, Edit2, Calendar } from 'lucide-react';
import { Habit, HabitLog, HabitStatus, ThemeMode } from '../types';
import { getFormattedDateTitle, formatDateKey } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/telegram';

interface DayAgendaViewProps {
  selectedDate: Date;
  habits: Habit[];
  logs: Record<string, HabitLog>;
  selectedTag: string;
  searchQuery: string;
  onUpdateStatus: (habitId: string, status: HabitStatus) => void;
  onOpenCreateHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (id: string) => void;
  theme: ThemeMode;
}

export const DayAgendaView: React.FC<DayAgendaViewProps> = ({
  selectedDate,
  habits,
  logs,
  selectedTag,
  searchQuery,
  onUpdateStatus,
  onOpenCreateHabit,
  onEditHabit,
  onDeleteHabit,
  theme,
}) => {
  const dateKey = formatDateKey(selectedDate);

  const visibleHabits = habits.filter((h) => {
    if (h.archived) return false;

    // Filter by tag if selected
    if (selectedTag !== 'all' && h.category !== selectedTag) {
      return false;
    }

    // Filter by search query if non-empty
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = h.title.toLowerCase().includes(q);
      const matchNotes = h.notes?.toLowerCase().includes(q);
      const matchCategory = h.category.toLowerCase().includes(q);
      if (!matchTitle && !matchNotes && !matchCategory) return false;
    } else {
      // If no search query, filter habits meant for selected date or general active
      if (h.date && h.date !== dateKey) return false;
    }

    return true;
  });

  const formattedDate = getFormattedDateTitle(selectedDate);

  return (
    <div className="w-full space-y-3 pb-24 pt-1">
      {/* Date Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-base font-extrabold">{formattedDate}</h3>
          <p className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'}`}>
            {visibleHabits.length} {visibleHabits.length === 1 ? 'задача' : 'задач(и)'} на день
          </p>
        </div>
        <button
          onClick={onOpenCreateHabit}
          className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 shadow-md transition-all active:scale-95 ${
            theme === 'dark'
              ? 'bg-white text-black hover:bg-neutral-200'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span>Добавить</span>
        </button>
      </div>

      {/* Task List */}
      {visibleHabits.length > 0 ? (
        <div className="space-y-2">
          {visibleHabits.map((habit) => {
            const logKey = `${habit.id}_${dateKey}`;
            const log = logs[logKey];
            const isDone = log?.status === 'done';

            return (
              <div
                key={habit.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  theme === 'dark'
                    ? isDone
                      ? 'bg-[#18181b] border-white/5 opacity-60'
                      : 'bg-[#212124] border-white/10 hover:border-white/20'
                    : isDone
                    ? 'bg-slate-100 border-slate-200 opacity-60'
                    : 'bg-white border-slate-200 shadow-sm hover:border-slate-300'
                }`}
              >
                {/* Left Checkbox & Habit Title */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    onClick={() => {
                      triggerHaptic('success');
                      onUpdateStatus(habit.id, isDone ? 'unmarked' : 'done');
                    }}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                      isDone
                        ? 'bg-emerald-500 text-black font-bold ring-2 ring-emerald-500/30'
                        : theme === 'dark'
                        ? 'border-2 border-neutral-500 hover:border-white bg-[#2a2a2d]'
                        : 'border-2 border-slate-400 hover:border-slate-800 bg-slate-50'
                    }`}
                  >
                    {isDone && <Check className="w-4 h-4 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{habit.icon || '📍'}</span>
                      <h4
                        className={`text-sm font-bold truncate ${
                          isDone
                            ? 'line-through text-neutral-400'
                            : theme === 'dark'
                            ? 'text-white'
                            : 'text-slate-900'
                        }`}
                      >
                        {habit.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-neutral-400">
                      <span className="bg-[#3d1819] text-[#ff453a] px-1.5 py-0.5 rounded text-[10px] font-semibold border border-[#ff453a]/20">
                        {habit.category.toUpperCase()}
                      </span>
                      {habit.notes && <span className="truncate max-w-[140px]">• {habit.notes}</span>}
                    </div>
                  </div>
                </div>

                {/* Actions: Edit & Delete */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onEditHabit(habit)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-all"
                    title="Редактировать"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteHabit(habit.id)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-white/10 transition-all"
                    title="Удалить"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-6 rounded-3xl border text-center space-y-2 ${
            theme === 'dark'
              ? 'bg-[#1a1a1d] border-white/5 text-neutral-400'
              : 'bg-white border-slate-200 text-slate-500 shadow-sm'
          }`}
        >
          <Calendar className="w-7 h-7 text-neutral-400 mx-auto" />
          <h4 className={`text-sm font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
            Задач не найдено
          </h4>
          <p className="text-xs max-w-xs mx-auto">
            {searchQuery
              ? `По запросу "${searchQuery}" ничего не найдено`
              : 'На выбранную дату нет планов. Введите текст в строку поиска внизу, чтобы добавить!'}
          </p>
        </div>
      )}
    </div>
  );
};
