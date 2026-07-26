import { Habit, HabitLog, Tag } from '../types';
import { formatDateKey } from '../utils/dateUtils';

export const INITIAL_TAGS: Tag[] = [
  { id: 'all', name: 'Все', icon: '•' },
  { id: 'personal', name: 'Личное', icon: '🧘' },
  { id: 'work', name: 'Работа', icon: '💼' },
  { id: 'health', name: 'Здоровье', icon: '❤️' },
  { id: 'finance', name: 'Финансы', icon: '💰' }
];

export const INITIAL_HABITS: Habit[] = [];

export const CATEGORY_LABELS: Record<string, { label: string; icon: string; bg: string }> = {
  all: { label: 'All', icon: '•', bg: 'bg-[#2b2b2e] text-white border-white/20' },
  festivos: { label: 'Días festivos', icon: '🎉', bg: 'bg-red-500/10 text-red-400 border-red-500/20' },
  familia: { label: 'Familia', icon: '🌸', bg: 'bg-pink-500/10 text-pink-400 border-pink-500/20' },
  pagos: { label: 'Pagos', icon: '💰', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  personal: { label: 'Personal', icon: '🧘', bg: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  work: { label: 'Работа', icon: '💼', bg: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  health: { label: 'Здоровье', icon: '❤️', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' }
};

export function generateInitialLogs(): Record<string, HabitLog> {
  const logs: Record<string, HabitLog> = {};

  INITIAL_HABITS.forEach((h) => {
    if (h.date) {
      const key = `${h.id}_${h.date}`;
      logs[key] = {
        habitId: h.id,
        date: h.date,
        status: 'unmarked',
        currentValue: 0,
        updatedAt: Date.now()
      };
    }
  });

  return logs;
}
