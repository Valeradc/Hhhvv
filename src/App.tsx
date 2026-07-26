import React, { useState, useEffect } from 'react';
import { 
  Habit, 
  HabitLog, 
  HabitStatus, 
  TelegramUser, 
  Tag, 
  ThemeMode, 
  Category, 
  TimeOfDay 
} from './types';

import { INITIAL_HABITS, INITIAL_TAGS, generateInitialLogs } from './data/initialData';
import { formatDateKey } from './utils/dateUtils';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';

import { Header } from './components/Header';
import { MonthViewCalendar } from './components/MonthViewCalendar';
import { SearchAndVoiceBar } from './components/SearchAndVoiceBar';
import { CreateHabitModal } from './components/CreateHabitModal';

const LOCAL_STORAGE_HABITS_KEY = 'aura_habits_v5';
const LOCAL_STORAGE_LOGS_KEY = 'aura_habit_logs_v5';
const LOCAL_STORAGE_TAGS_KEY = 'aura_tags_v5';
const LOCAL_STORAGE_THEME_KEY = 'aura_theme_v5';

export default function App() {
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);

  // Initialize Telegram WebApp
  useEffect(() => {
    const user = initTelegramWebApp();
    if (user) setTelegramUser(user);
  }, []);

  // Theme mode state ('dark' | 'light')
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {
      console.error(e);
    }
    return 'dark';
  });

  const handleToggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    try {
      localStorage.setItem(LOCAL_STORAGE_THEME_KEY, newTheme);
    } catch (e) {
      console.error(e);
    }
  };

  // State: Tags
  const [tags, setTags] = useState<Tag[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_TAGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_TAGS;
  });

  const handleAddCustomTag = (tagName: string) => {
    const newTag: Tag = {
      id: tagName.toLowerCase().replace(/\s+/g, '_'),
      name: tagName,
      icon: '🏷️'
    };
    setTags((prev) => [...prev, newTag]);
  };

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_TAGS_KEY, JSON.stringify(tags));
    } catch (e) {
      console.error(e);
    }
  }, [tags]);

  // State: Habits & Plans
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_HABITS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_HABITS;
  });

  // State: Logs map
  const [logs, setLogs] = useState<Record<string, HabitLog>>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return generateInitialLogs();
  });

  // Persist habits and logs
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_HABITS_KEY, JSON.stringify(habits));
    } catch (e) {
      console.error(e);
    }
  }, [habits]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(logs));
    } catch (e) {
      console.error(e);
    }
  }, [logs]);

  // Selected date
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const selectedDateKey = formatDateKey(selectedDate);

  // Filter tag & Search query
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  // Quick add plan
  const handleQuickAddPlan = (title: string) => {
    const newHabit: Habit = {
      id: `plan_${Date.now()}`,
      title,
      category: selectedTag !== 'all' ? selectedTag : 'personal',
      icon: '📌',
      color: '#ff453a',
      timeOfDay: 'anytime',
      targetCount: 1,
      unit: 'раз',
      createdDate: selectedDateKey,
      notes: '',
      date: selectedDateKey
    };

    setHabits((prev) => [newHabit, ...prev]);
    triggerHaptic('success');
  };

  // Toggle task completion
  const handleUpdateStatus = (habitId: string, status: HabitStatus) => {
    const logKey = `${habitId}_${selectedDateKey}`;
    const habit = habits.find((h) => h.id === habitId);
    const targetVal = habit?.targetCount || 1;

    const newLog: HabitLog = {
      habitId,
      date: selectedDateKey,
      status,
      currentValue: status === 'done' ? targetVal : 0,
      updatedAt: Date.now()
    };

    setLogs((prev) => ({
      ...prev,
      [logKey]: newLog
    }));
  };

  // Save / edit habit
  const handleSaveHabit = (data: Partial<Habit>) => {
    if (data.id) {
      setHabits((prev) =>
        prev.map((h) => (h.id === data.id ? ({ ...h, ...data } as Habit) : h))
      );
    } else {
      const newHabit: Habit = {
        id: `habit_${Date.now()}`,
        title: data.title || 'Новая задача',
        category: (data.category as Category) || selectedTag || 'personal',
        icon: data.icon || '📍',
        color: data.color || '#ff453a',
        timeOfDay: (data.timeOfDay as TimeOfDay) || 'morning',
        targetCount: data.targetCount || 1,
        unit: data.unit || 'раз',
        createdDate: selectedDateKey,
        notes: data.notes || '',
        date: selectedDateKey
      };
      setHabits((prev) => [newHabit, ...prev]);
    }
  };

  // Delete habit
  const handleDeleteHabit = (id: string) => {
    if (confirm('Удалить эту задачу?')) {
      triggerHaptic('warning');
      setHabits((prev) => prev.filter((h) => h.id !== id));
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col max-w-md mx-auto relative shadow-2xl font-sans selection:bg-white/20 transition-colors duration-200 ${
        theme === 'dark' ? 'bg-[#121214] text-white' : 'light-theme bg-[#f4f4f6] text-slate-900'
      }`}
    >
      {/* 1. Top Section: Telegram Profile (Centered) & Theme Switcher (Right) */}
      <Header
        user={telegramUser}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1 px-3 space-y-3 pt-1">
        
        {/* 2. Calendar Section (Month, Year, Prev/Next, Interactive Weekdays, Month Grid, Tags Bar) */}
        <MonthViewCalendar
          selectedDate={selectedDate}
          onSelectDate={(d) => setSelectedDate(d)}
          habits={habits}
          logs={logs}
          tags={tags}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          onAddCustomTag={handleAddCustomTag}
          theme={theme}
        />

        {/* 3. Bottom Tools Section: Full-width Search Bar with Live Voice Input */}
        <SearchAndVoiceBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onAddPlan={handleQuickAddPlan}
          theme={theme}
        />
      </main>

      {/* Modals */}
      <CreateHabitModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={handleSaveHabit}
        editingHabit={editingHabit}
      />
    </div>
  );
}
