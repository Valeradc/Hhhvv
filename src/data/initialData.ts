import { Habit, HabitLog } from '../types';
import { formatDateKey } from '../utils/dateUtils';

export const INITIAL_HABITS: Habit[] = [
  {
    id: 'habit_1',
    title: 'Утренняя зарядка / Разминка',
    category: 'sport',
    icon: '🏋️‍♂️',
    color: '#FFD700', // Gold
    timeOfDay: 'morning',
    targetCount: 15,
    unit: 'мин',
    createdDate: '2026-07-01',
    notes: 'Сделать суставную разминку и 20 отжиманий'
  },
  {
    id: 'habit_2',
    title: 'Питьевой баланс (2L)',
    category: 'health',
    icon: '💧',
    color: '#3B82F6', // Blue
    timeOfDay: 'anytime',
    targetCount: 2000,
    unit: 'мл',
    createdDate: '2026-07-01',
    notes: 'Стакан воды сразу после пробуждения'
  },
  {
    id: 'habit_3',
    title: 'Чтение книги / Статьи',
    category: 'mind',
    icon: '📚',
    color: '#10B981', // Emerald
    timeOfDay: 'evening',
    targetCount: 20,
    unit: 'стр',
    createdDate: '2026-07-01',
    notes: 'Фокусное чтение без телефона'
  },
  {
    id: 'habit_4',
    title: 'Медитация & Дыхание',
    category: 'lifestyle',
    icon: '🧘‍♀️',
    color: '#8B5CF6', // Purple
    timeOfDay: 'morning',
    targetCount: 10,
    unit: 'мин',
    createdDate: '2026-07-05',
    notes: 'Техника 4-7-8'
  },
  {
    id: 'habit_5',
    title: 'Прогулка 10,000 шагов',
    category: 'sport',
    icon: '👟',
    color: '#F97316', // Orange
    timeOfDay: 'afternoon',
    targetCount: 10000,
    unit: 'шагов',
    createdDate: '2026-07-10',
    notes: 'Вечерняя прогулка на свежем воздухе'
  }
];

export const CATEGORY_LABELS: Record<string, { label: string; icon: string; bg: string }> = {
  health: { label: 'Здоровье', icon: '❤️', bg: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  sport: { label: 'Спорт', icon: '🔥', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  mind: { label: 'Обучение', icon: '🧠', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  productivity: { label: 'Продуктивность', icon: '⚡', bg: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  creative: { label: 'Творчество', icon: '🎨', bg: 'bg-pink-500/10 text-pink-400 border-pink-500/20' },
  lifestyle: { label: 'Дисциплина', icon: '✨', bg: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' }
};

/**
 * Seed realistic initial completion logs for past 10 days
 */
export function generateInitialLogs(): Record<string, HabitLog> {
  const logs: Record<string, HabitLog> = {};
  const today = new Date();

  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = formatDateKey(d);

    INITIAL_HABITS.forEach((h, idx) => {
      // Create interesting pattern (mostly done for past days)
      const key = `${h.id}_${dateStr}`;
      
      // Today: 2 done, 1 in progress
      if (i === 0) {
        if (idx === 0 || idx === 1) {
          logs[key] = {
            habitId: h.id,
            date: dateStr,
            status: 'done',
            currentValue: h.targetCount,
            updatedAt: Date.now() - 3600000 * idx
          };
        }
      } else {
        // Pseudo random completed days
        const isDone = (i + idx) % 3 !== 0;
        const isSkipped = (i + idx) % 7 === 0;

        logs[key] = {
          habitId: h.id,
          date: dateStr,
          status: isDone ? 'done' : isSkipped ? 'skipped' : 'unmarked',
          currentValue: isDone ? h.targetCount : 0,
          updatedAt: Date.now() - 86400000 * i
        };
      }
    });
  }

  return logs;
}
