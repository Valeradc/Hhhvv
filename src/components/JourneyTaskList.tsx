import React from 'react';
import { ChevronRight, Check, Pill, Plus, Clock } from 'lucide-react';
import { Habit, HabitLog, TimeOfDay } from '../types';
import { formatDateKey, isSameDay } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/telegram';

interface JourneyTaskListProps {
  selectedDate: Date;
  habits: Habit[];
  logs: Record<string, HabitLog>;
  onToggleStatus: (habitId: string) => void;
  onOpenCreate: () => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (id: string) => void;
}

const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: '🌅 Утро',
  afternoon: '☀️ День',
  evening: '🌙 Вечер',
  anytime: '📌 В любое время'
};

const TIME_OF_DAY_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'anytime'];

export const JourneyTaskList: React.FC<JourneyTaskListProps> = ({
  selectedDate,
  habits,
  logs,
  onToggleStatus,
  onOpenCreate,
  onEditHabit
}) => {
  const selectedDateKey = formatDateKey(selectedDate);
  const isTodaySelected = isSameDay(selectedDate, new Date());

  const sectionTitle = isTodaySelected ? "План задач на сегодня" : "Задачи на день";

  // Filter active habits for the selected date
  const habitsForDate = habits.filter((h) => {
    if (h.archived) return false;
    if (h.date) return h.date === selectedDateKey;
    return true;
  });

  return (
    <div className="w-full px-5 py-2 space-y-4 pb-24">
      {/* Section Title */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold tracking-tight text-neutral-900">
          {sectionTitle}
        </h2>
        <button
          onClick={() => {
            triggerHaptic('light');
            onOpenCreate();
          }}
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Добавить</span>
        </button>
      </div>

      {habitsForDate.length === 0 ? (
        /* Empty State */
        <div className="w-full bg-white rounded-3xl p-6 border border-neutral-100 shadow-2xs text-center space-y-3 my-2">
          <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto text-neutral-400">
            <Pill className="w-6 h-6 stroke-[1.5]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-neutral-800">Нет задач на этот день</h3>
            <p className="text-xs text-neutral-500 mt-1">
              Нажмите «+», чтобы добавить напоминание или задачу.
            </p>
          </div>
          <button
            onClick={() => {
              triggerHaptic('light');
              onOpenCreate();
            }}
            className="px-4 py-2 bg-neutral-900 text-white rounded-2xl text-xs font-semibold shadow-xs hover:bg-black transition-all inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Добавить задачу</span>
          </button>
        </div>
      ) : (
        TIME_OF_DAY_ORDER.map((timeCategory) => {
          const categoryHabits = habitsForDate.filter(
            (h) => h.timeOfDay === timeCategory
          );

          if (categoryHabits.length === 0) return null;

          return (
            <div key={timeCategory} className="space-y-2">
              {/* Category Time Header */}
              <h3 className="text-xs font-bold text-neutral-500 tracking-wide uppercase px-1">
                {TIME_OF_DAY_LABELS[timeCategory]}
              </h3>

              {/* Task Cards */}
              <div className="space-y-2.5">
                {categoryHabits.map((habit) => {
                  const logKey = `${habit.id}_${selectedDateKey}`;
                  const isCompleted = logs[logKey]?.status === 'done';
                  const taskTime = (habit as any).dueTime || habit.notes?.match(/(\d{1,2}:\d{2})/)?.[1];

                  return (
                    <div
                      key={habit.id}
                      className={`w-full bg-white rounded-3xl p-4 border border-neutral-100 shadow-2xs flex items-center justify-between gap-3 group transition-all hover:border-neutral-200 ${
                        isCompleted ? 'bg-neutral-50/70 border-neutral-100' : ''
                      }`}
                    >
                      {/* Left: Completion Toggle Circle */}
                      <button
                        onClick={() => {
                          triggerHaptic(isCompleted ? 'light' : 'success');
                          onToggleStatus(habit.id);
                        }}
                        className="flex items-center gap-2.5 shrink-0"
                        title={isCompleted ? 'Отметить невыполненной' : 'Отметить выполненной'}
                      >
                        {isCompleted ? (
                          <div className="w-9 h-9 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-xs transition-transform active:scale-90">
                            <Check className="w-4 h-4 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-2xl bg-neutral-100 border border-neutral-200 hover:border-emerald-500 flex items-center justify-center text-neutral-600 transition-all active:scale-90">
                            <span className="text-base">{habit.icon || '📌'}</span>
                          </div>
                        )}
                      </button>

                      {/* Middle: Title & Time Subtext */}
                      <div
                        onClick={() => onEditHabit(habit)}
                        className="flex-1 cursor-pointer min-w-0"
                      >
                        <h4
                          className={`text-sm font-bold leading-tight truncate transition-colors ${
                            isCompleted
                              ? 'text-neutral-400 line-through'
                              : 'text-neutral-900'
                          }`}
                        >
                          {habit.title}
                        </h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {taskTime && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-mono font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">
                              <Clock className="w-3 h-3 text-blue-500" />
                              {taskTime}
                            </span>
                          )}
                          <p className="text-xs text-neutral-400 truncate">
                            {habit.notes ? habit.notes : 'Запланировано'}
                          </p>
                        </div>
                      </div>

                      {/* Right: Chevron right */}
                      <button
                        onClick={() => onEditHabit(habit)}
                        className="p-1.5 rounded-full text-neutral-300 group-hover:text-neutral-600 transition-colors"
                      >
                        <ChevronRight className="w-5 h-5 stroke-[2]" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
