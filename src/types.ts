export type HabitStatus = 'done' | 'skipped' | 'unmarked';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type Category = string;

export interface Tag {
  id: string;
  name: string;
  color?: string;
  icon?: string;
}

export interface Habit {
  id: string;
  title: string;
  category: Category; // Matches tag id or custom category
  icon: string; // Emoji or Lucide icon key
  color: string; // Hex string e.g. '#FF453A'
  timeOfDay: TimeOfDay;
  targetCount: number;
  unit: string;
  createdDate: string; // YYYY-MM-DD
  archived?: boolean;
  notes?: string;
  date?: string; // Optional specific date string YYYY-MM-DD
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

export type ThemeMode = 'dark' | 'light';

export type TabType = 'home' | 'bot_chat' | 'calendar' | 'analytics' | 'profile';

export interface TelegramUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export interface BotChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: number;
  type?: 'reminder' | 'task_list' | 'text' | 'greeting' | 'system';
  tasks?: Array<{
    id: string;
    title: string;
    icon: string;
    done: boolean;
    notes?: string;
  }>;
  quickActions?: Array<{
    label: string;
    command: string;
  }>;
}
