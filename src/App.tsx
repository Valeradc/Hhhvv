import React, { useState, useEffect, useCallback } from 'react';
import { Habit, HabitLog, TelegramUser } from './types';
import { formatDateKey } from './utils/dateUtils';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';
import { playReminderChime, showSystemNotification } from './utils/notifications';

import { Header } from './components/Header';
import { WeekDateStrip } from './components/WeekDateStrip';
import { DateSelectorPill } from './components/DateSelectorPill';
import { InsightBanner } from './components/InsightBanner';
import { JourneyTaskList } from './components/JourneyTaskList';
import { MonthPickerModal } from './components/MonthPickerModal';
import { CreateHabitModal } from './components/CreateHabitModal';
import { TelegramSyncModal } from './components/TelegramSyncModal';
import { BotChatView } from './components/BotChatView';
import { NotificationToast, ActiveReminderNotification } from './components/NotificationToast';

const LOCAL_STORAGE_HABITS_KEY = 'journey_care_tasks_v1';
const LOCAL_STORAGE_LOGS_KEY = 'journey_care_logs_v1';
const LOCAL_STORAGE_CHAT_ID_KEY = 'journey_chat_id_v1';
const LOCAL_STORAGE_BOT_TOKEN_KEY = 'journey_bot_token_v1';
const LOCAL_STORAGE_REMINDERS_KEY = 'journey_reminders_enabled_v1';

export default function App() {
  const [activeView, setActiveView] = useState<'tracker' | 'chat'>('tracker');
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);

  const [botToken, setBotToken] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_BOT_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });

  const [customChatId, setCustomChatId] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_CHAT_ID_KEY) || '';
    } catch {
      return '';
    }
  });

  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() => {
    try {
      const val = localStorage.getItem(LOCAL_STORAGE_REMINDERS_KEY);
      return val !== null ? JSON.parse(val) : true;
    } catch {
      return true;
    }
  });

  const [activeToast, setActiveToast] = useState<ActiveReminderNotification | null>(null);

  // Initialize Telegram WebApp
  useEffect(() => {
    const user = initTelegramWebApp();
    if (user) {
      setTelegramUser(user);
      if (user.id && !customChatId) {
        setCustomChatId(String(user.id));
      }
    }
  }, []);

  // Selected date in real-time
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const selectedDateKey = formatDateKey(selectedDate);

  // Habits / Care Tasks
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_HABITS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      {
        id: 'care_1',
        title: 'Morning medication',
        category: 'health',
        icon: '💊',
        color: '#10b981',
        timeOfDay: 'morning',
        targetCount: 1,
        unit: 'times',
        createdDate: formatDateKey(new Date()),
        notes: 'Planned at 8:00 AM'
      },
      {
        id: 'care_2',
        title: 'Breakfast',
        category: 'personal',
        icon: '🍳',
        color: '#f59e0b',
        timeOfDay: 'morning',
        targetCount: 1,
        unit: 'times',
        createdDate: formatDateKey(new Date()),
        notes: 'Planned at 8:15 AM'
      }
    ];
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

  // Calculate pending tasks for today
  const pendingTasksToday = habits.filter((h) => {
    if (h.archived) return false;
    if (h.date && h.date !== selectedDateKey) return false;
    const logKey = `${h.id}_${selectedDateKey}`;
    return logs[logKey]?.status !== 'done';
  });

  // Sync to backend server
  const syncToBackend = useCallback((currentHabits: Habit[], currentLogs: Record<string, HabitLog>) => {
    const effectiveChatId = customChatId || (telegramUser?.id ? String(telegramUser.id) : '');
    fetch('/api/sync-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: effectiveChatId || 'guest',
        chatId: effectiveChatId,
        botToken: botToken || undefined,
        username: telegramUser?.username,
        firstName: telegramUser?.first_name,
        habits: currentHabits,
        logs: currentLogs,
        remindersEnabled
      })
    }).catch((err) => console.log('Sync to backend status:', err.message));
  }, [customChatId, telegramUser, botToken, remindersEnabled]);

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

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_CHAT_ID_KEY, customChatId);
    } catch (e) {
      console.error(e);
    }
  }, [customChatId]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_BOT_TOKEN_KEY, botToken);
    } catch (e) {
      console.error(e);
    }
  }, [botToken]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_REMINDERS_KEY, JSON.stringify(remindersEnabled));
    } catch (e) {
      console.error(e);
    }
  }, [remindersEnabled]);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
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

  // Trigger test/instant reminder (both in-app toast, audio chime, and optional Telegram dispatch)
  const handleTriggerInstantReminder = (delaySeconds = 0) => {
    const pending = habits.find((h) => {
      const logKey = `${h.id}_${selectedDateKey}`;
      return logs[logKey]?.status !== 'done';
    }) || habits[0];

    const messageText = pending
      ? `Пора уделить время: «${pending.title}» (${pending.notes || 'запланировано на сегодня'})`
      : 'Все дела на сегодня выполнены! Вы отлично справляетесь!';

    const fireReminder = () => {
      playReminderChime();
      triggerHaptic('success');

      setActiveToast({
        id: `toast_${Date.now()}`,
        title: 'Напоминание Journey Care',
        message: messageText,
        taskId: pending?.id,
        taskTitle: pending?.title,
        icon: pending?.icon || '💊'
      });

      showSystemNotification('⏰ Journey Care', messageText, pending?.icon || '💊');

      // Auto-hide toast after 8 seconds
      setTimeout(() => {
        setActiveToast((current) => (current?.id.startsWith('toast_') ? null : current));
      }, 8000);

      // Also trigger backend telegram notification if configured
      const targetChatId = customChatId || (telegramUser?.id ? String(telegramUser.id) : '');
      if (botToken && targetChatId) {
        fetch('/api/send-reminder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chatId: targetChatId,
            userId: targetChatId,
            botToken,
            habits,
            logs
          })
        }).catch(() => {});
      }
    };

    if (delaySeconds > 0) {
      setActiveToast({
        id: `scheduled_${Date.now()}`,
        title: 'Таймер запущен ⏱️',
        message: `Напоминание появится через ${delaySeconds} секунд...`
      });
      setTimeout(() => {
        fireReminder();
      }, delaySeconds * 1000);
    } else {
      fireReminder();
    }
  };

  // Save habit
  const handleSaveHabit = (data: Partial<Habit>) => {
    if (data.id) {
      setHabits((prev) =>
        prev.map((h) => (h.id === data.id ? ({ ...h, ...data } as Habit) : h))
      );
    } else {
      const newHabit: Habit = {
        id: `care_${Date.now()}`,
        title: data.title || 'New Care Task',
        category: data.category || 'personal',
        icon: data.icon || '💊',
        color: data.color || '#10b981',
        timeOfDay: data.timeOfDay || 'morning',
        targetCount: 1,
        unit: 'times',
        createdDate: selectedDateKey,
        notes: data.notes || '',
        date: selectedDateKey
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
      {/* Floating Interactive Notification Toast */}
      <NotificationToast
        notification={activeToast}
        onClose={() => setActiveToast(null)}
        onCompleteTask={(id) => handleToggleStatus(id)}
        onOpenChat={() => setActiveView('chat')}
      />

      {/* Top Header with Segmented View Switcher */}
      <Header
        activeView={activeView}
        onViewChange={setActiveView}
        onOpenCreate={() => {
          setEditingHabit(null);
          setIsCreateModalOpen(true);
        }}
        onOpenSync={() => setIsSyncModalOpen(true)}
        remindersEnabled={remindersEnabled}
        pendingCount={pendingTasksToday.length}
      />

      {/* Main View Area */}
      {activeView === 'tracker' ? (
        <main className="flex-1 space-y-1 pb-8">
          {/* Horizontal Date Strip */}
          <WeekDateStrip
            selectedDate={selectedDate}
            onSelectDate={(d) => setSelectedDate(d)}
            logs={logs}
          />

          {/* Date Selector Pill (e.g. June 18 ∨) */}
          <DateSelectorPill
            selectedDate={selectedDate}
            onOpenMonthPicker={() => setIsMonthPickerOpen(true)}
          />

          {/* Insight Banner (Lumina Insight) */}
          <InsightBanner
            selectedDate={selectedDate}
            logs={logs}
          />

          {/* Today's Journey / Care Tasks List */}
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
      ) : (
        /* Interactive Telegram Bot Chat View */
        <BotChatView
          habits={habits}
          logs={logs}
          selectedDate={selectedDate}
          onToggleStatus={handleToggleStatus}
          telegramUser={telegramUser}
          botToken={botToken}
          customChatId={customChatId}
          onOpenSettings={() => setIsSyncModalOpen(true)}
          onTriggerInstantReminder={handleTriggerInstantReminder}
        />
      )}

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

      <TelegramSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        telegramUser={telegramUser}
        habits={habits}
        logs={logs}
        customChatId={customChatId}
        onSaveCustomChatId={setCustomChatId}
        botToken={botToken}
        onSaveBotToken={setBotToken}
        remindersEnabled={remindersEnabled}
        onToggleReminders={setRemindersEnabled}
        onTriggerTestReminder={handleTriggerInstantReminder}
      />
    </div>
  );
}
