export type HabitStatus = 'done' | 'skipped' | 'unmarked';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type Category = 'health' | 'sport' | 'mind' | 'productivity' | 'creative' | 'lifestyle';

export interface Habit {
  id: string;
  title: string;
  category: Category;
  icon: string; // Emoji or Lucide icon key
  color: string; // Hex string e.g. '#FFD700'
  timeOfDay: TimeOfDay;
  targetCount: number;
  unit: string;
  createdDate: string; // YYYY-MM-DD
  archived?: boolean;
  notes?: string;
}

export interface HabitLog {
  habitId: string;
  date: string; // YYYY-MM-DD
  status: HabitStatus;
  currentValue: number;
  note?: string;
  updatedAt: number;
}

export interface DayProgress {
  total: number;
  done: number;
  skipped: number;
  percent: number;
}

export type TabType = 'home' | 'calendar' | 'analytics' | 'profile';

export interface TelegramUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}
