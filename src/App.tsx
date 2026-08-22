import React, { useState, useEffect, useCallback } from 'react';
import { Habit, HabitLog, TelegramUser } from './types';
import { formatDateKey } from './utils/dateUtils';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';

import { Header } from './components/Header';
import { WeekDateStrip } from './components/WeekDateStrip';
import { DateSelectorPill } from './components/DateSelectorPill';
import { JourneyTaskList } from './components/JourneyTaskList';
import { MonthPickerModal } from './components/MonthPickerModal';
import { CreateHabitModal } from './components/CreateHabitModal';

const LOCAL_STORAGE_HABITS_KEY = 'journey_tasks_v2';
const LOCAL_STORAGE_LOGS_KEY = 'journey_logs_v2';
const BOT_TOKEN = '8732883493:AAEMxGa6eTVg39XnBB4Mjum9nHV2d16Tw0I';

export default function App() {
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);

  // Initialize Telegram WebApp
  useEffect(() => {
    const user = initTelegramWebApp();
    if (user) {
      setTelegramUser(user);
    }
  }, []);

  // Selected date in real-time
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const selectedDateKey = formatDateKey(selectedDate);

  // Habits / Tasks
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_HABITS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // Habit logs
  const [logs, setLogs] = useState<Record<string, HabitLog>>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return {};
  });

  // Sync tasks and logs to backend server for Telegram bot
  const syncToBackend = useCallback((currentHabits: Habit[], currentLogs: Record<string, HabitLog>) => {
    const effectiveChatId = telegramUser?.id ? String(telegramUser.id) : '';
    fetch('/api/sync-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: effectiveChatId || 'guest',
        chatId: effectiveChatId,
        botToken: BOT_TOKEN,
        username: telegramUser?.username,
        firstName: telegramUser?.first_name,
        habits: currentHabits,
        logs: currentLogs,
        remindersEnabled: true
      })
    }).catch((err) => console.log('Sync status:', err.message));
  }, [telegramUser]);

  // Persist habits and sync
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_HABITS_KEY, JSON.stringify(habits));
      syncToBackend(habits, logs);
    } catch (e) {
      console.error(e);
    }
  }, [habits, syncToBackend]);

  // Persist logs and sync
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(logs));
      syncToBackend(habits, logs);
    } catch (e) {
      console.error(e);
    }
  }, [logs, syncToBackend]);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  // Toggle status
  const handleToggleStatus = (habitId: string) => {
    const logKey = `${habitId}_${selectedDateKey}`;
    const currentLog = logs[logKey];
    const isDone = currentLog?.status === 'done';

    const newLog: HabitLog = {
      habitId,
      date: selectedDateKey,
      status: isDone ? 'unmarked' : 'done',
      currentValue: isDone ? 0 : 1,
      updatedAt: Date.now()
    };

    setLogs((prev) => ({
      ...prev,
      [logKey]: newLog
    }));
  };

  // Save habit
  const handleSaveHabit = (data: Partial<Habit>) => {
    if (data.id) {
      setHabits((prev) =>
        prev.map((h) => (h.id === data.id ? ({ ...h, ...data } as Habit) : h))
      );
    } else {
      const newHabit: Habit = {
        id: `task_${Date.now()}`,
        title: data.title || 'Новая задача',
        category: data.category || 'personal',
        icon: data.icon || '📌',
        color: data.color || '#3b82f6',
        timeOfDay: data.timeOfDay || 'afternoon',
        targetCount: 1,
        unit: 'times',
        createdDate: selectedDateKey,
        notes: data.notes || '',
        date: selectedDateKey,
        ...({ dueTime: (data as any).dueTime, time: (data as any).time } as any)
      };
      setHabits((prev) => [...prev, newHabit]);
    }
  };

  // Delete habit
  const handleDeleteHabit = (id: string) => {
    triggerHaptic('warning');
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#F8F8FA] text-neutral-900 flex flex-col max-w-md mx-auto relative shadow-2xl font-sans selection:bg-neutral-200">
      {/* Clean Header */}
      <Header
        onOpenCreate={() => {
          setEditingHabit(null);
          setIsCreateModalOpen(true);
        }}
      />

      {/* Main Single-View Tracker */}
      <main className="flex-1 space-y-1 pb-8">
        {/* Horizontal Date Strip */}
        <WeekDateStrip
          selectedDate={selectedDate}
          onSelectDate={(d) => setSelectedDate(d)}
          logs={logs}
        />

        {/* Date Selector Pill */}
        <DateSelectorPill
          selectedDate={selectedDate}
          onOpenMonthPicker={() => setIsMonthPickerOpen(true)}
        />

        {/* Today's Tasks List */}
        <JourneyTaskList
          selectedDate={selectedDate}
          habits={habits}
          logs={logs}
          onToggleStatus={handleToggleStatus}
          onOpenCreate={() => {
            setEditingHabit(null);
            setIsCreateModalOpen(true);
          }}
          onEditHabit={(h) => {
            setEditingHabit(h);
            setIsCreateModalOpen(true);
          }}
          onDeleteHabit={handleDeleteHabit}
        />
      </main>

      {/* Modals */}
      <CreateHabitModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={handleSaveHabit}
        onDelete={handleDeleteHabit}
        editingHabit={editingHabit}
      />

      <MonthPickerModal
        isOpen={isMonthPickerOpen}
        onClose={() => setIsMonthPickerOpen(false)}
        selectedDate={selectedDate}
        onSelectDate={(d) => setSelectedDate(d)}
        logs={logs}
      />
    </div>
  );
}
