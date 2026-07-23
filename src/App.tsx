import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Flame, 
  Filter, 
  Sparkles, 
  Clock, 
  Layers,
  ChevronRight,
  Info
} from 'lucide-react';

import { 
  Habit, 
  HabitLog, 
  HabitStatus, 
  TabType, 
  TelegramUser, 
  DayProgress,
  TimeOfDay,
  Category
} from './types';

import { INITIAL_HABITS, generateInitialLogs, CATEGORY_LABELS } from './data/initialData';
import { 
  formatDateKey, 
  getFormattedDateTitle, 
  calculateHabitStreak, 
  isSameDay 
} from './utils/dateUtils';
import { initTelegramWebApp, triggerHaptic } from './utils/telegram';

import { Header } from './components/Header';
import { WeekCalendarStrip } from './components/WeekCalendarStrip';
import { HabitCard } from './components/HabitCard';
import { CreateHabitModal } from './components/CreateHabitModal';
import { FullCalendarModal } from './components/FullCalendarModal';
import { HabitStatsView } from './components/HabitStatsView';
import { ProfileView } from './components/ProfileView';
import { AiCoachModal } from './components/AiCoachModal';
import { DockNavigation } from './components/DockNavigation';

const LOCAL_STORAGE_HABITS_KEY = 'aura_habits_v2';
const LOCAL_STORAGE_LOGS_KEY = 'aura_habit_logs_v2';

export default function App() {
  const [telegramUser, setTelegramUser] = useState<TelegramUser | null>(null);

  // Initialize Telegram Mini App SDK
  useEffect(() => {
    const user = initTelegramWebApp();
    if (user) setTelegramUser(user);
  }, []);

  // State: Habits list
  const [habits, setHabits] = useState<Habit[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_HABITS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load habits from localStorage', e);
    }
    return INITIAL_HABITS;
  });

  // State: Completion Logs map: { "habitId_YYYY-MM-DD": HabitLog }
  const [logs, setLogs] = useState<Record<string, HabitLog>>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load logs from localStorage', e);
    }
    return generateInitialLogs();
  });

  // Persist Habits & Logs to LocalStorage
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

  // Selected Calendar Date
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const selectedDateKey = formatDateKey(selectedDate);

  // Active Bottom Dock Tab
  const [activeTab, setActiveTab] = useState<TabType>('home');

  // Filters
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<string>('all');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [isAiCoachOpen, setIsAiCoachOpen] = useState(false);

  // Day Progress map computation
  const dayProgressMap = useMemo(() => {
    const map: Record<string, DayProgress> = {};

    // Calculate for surrounding dates in logs
    const activeHabits = habits.filter(h => !h.archived);

    // Collect all dates present in logs
    const allDates = new Set<string>();
    allDates.add(selectedDateKey);
    allDates.add(formatDateKey(new Date()));

    (Object.values(logs) as HabitLog[]).forEach(l => allDates.add(l.date));

    allDates.forEach((dKey) => {
      let total = activeHabits.length;
      let done = 0;
      let skipped = 0;

      activeHabits.forEach((h) => {
        const logKey = `${h.id}_${dKey}`;
        const log = logs[logKey];
        if (log?.status === 'done') done++;
        if (log?.status === 'skipped') skipped++;
      });

      const percent = total > 0 ? Math.round((done / total) * 100) : 0;
      map[dKey] = { total, done, skipped, percent };
    });

    return map;
  }, [habits, logs, selectedDateKey]);

  // Overall streak computation
  const totalStreak = useMemo(() => {
    if (habits.length === 0) return 0;
    let maxS = 0;
    habits.forEach((h) => {
      const { currentStreak } = calculateHabitStreak(h.id, logs, formatDateKey(new Date()));
      if (currentStreak > maxS) maxS = currentStreak;
    });
    return maxS;
  }, [habits, logs]);

  // Filtered habits for current view
  const visibleHabits = useMemo(() => {
    return habits.filter((h) => {
      if (h.archived) return false;
      if (selectedCategoryFilter !== 'all' && h.category !== selectedCategoryFilter) return false;
      if (selectedTimeFilter !== 'all' && h.timeOfDay !== selectedTimeFilter) return false;
      return true;
    });
  }, [habits, selectedCategoryFilter, selectedTimeFilter]);

  // Update habit completion status
  const handleUpdateHabitStatus = (habitId: string, status: HabitStatus, value?: number) => {
    const logKey = `${habitId}_${selectedDateKey}`;
    const habit = habits.find(h => h.id === habitId);
    const targetVal = habit?.targetCount || 1;

    const newLog: HabitLog = {
      habitId,
      date: selectedDateKey,
      status,
      currentValue: value !== undefined ? value : (status === 'done' ? targetVal : 0),
      note: logs[logKey]?.note || '',
      updatedAt: Date.now()
    };

    setLogs(prev => ({
      ...prev,
      [logKey]: newLog
    }));
  };

  // Add or Edit Habit
  const handleSaveHabit = (data: Partial<Habit>) => {
    if (data.id) {
      // Edit existing
      setHabits(prev => prev.map(h => h.id === data.id ? { ...h, ...data } as Habit : h));
    } else {
      // Create new
      const newHabit: Habit = {
        id: `habit_${Date.now()}`,
        title: data.title || 'Новая привычка',
        category: (data.category as Category) || 'sport',
        icon: data.icon || '🏃‍♂️',
        color: data.color || '#FFD700',
        timeOfDay: (data.timeOfDay as TimeOfDay) || 'morning',
        targetCount: data.targetCount || 1,
        unit: data.unit || 'раз',
        createdDate: selectedDateKey,
        notes: data.notes || ''
      };
      setHabits(prev => [newHabit, ...prev]);
    }
  };

  // Delete Habit
  const handleDeleteHabit = (habitId: string) => {
    if (confirm('Удалить эту привычку?')) {
      triggerHaptic('warning');
      setHabits(prev => prev.filter(h => h.id !== habitId));
    }
  };

  // Save Daily Note for Habit
  const handleSaveNote = (habitId: string, note: string) => {
    const logKey = `${habitId}_${selectedDateKey}`;
    const existingLog = logs[logKey] || {
      habitId,
      date: selectedDateKey,
      status: 'unmarked',
      currentValue: 0,
      updatedAt: Date.now()
    };

    setLogs(prev => ({
      ...prev,
      [logKey]: {
        ...existingLog,
        note,
        updatedAt: Date.now()
      }
    }));
  };

  // Reset demo data
  const handleResetData = () => {
    setHabits(INITIAL_HABITS);
    setLogs(generateInitialLogs());
    localStorage.removeItem(LOCAL_STORAGE_HABITS_KEY);
    localStorage.removeItem(LOCAL_STORAGE_LOGS_KEY);
  };

  // Import JSON
  const handleImportData = (newHabits: Habit[], newLogs: Record<string, HabitLog>) => {
    setHabits(newHabits);
    setLogs(newLogs);
  };

  const selectedDayProgress = dayProgressMap[selectedDateKey] || { total: 0, done: 0, skipped: 0, percent: 0 };

  return (
    <div className="min-h-screen bg-[#0c0c0e] text-slate-100 flex flex-col max-w-md mx-auto relative shadow-2xl selection:bg-[#FFD700]/30 selection:text-[#FFD700]">
      {/* Top Header */}
      <Header
        user={telegramUser}
        selectedDateTitle={getFormattedDateTitle(selectedDate)}
        totalStreak={totalStreak}
        onOpenCreateHabit={() => {
          setEditingHabit(null);
          setIsCreateModalOpen(true);
        }}
        onOpenAiCoach={() => setIsAiCoachOpen(true)}
        onOpenCalendarModal={() => setIsCalendarModalOpen(true)}
      />

      {/* Main Tab Switcher Content */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'home' && (
          <div className="flex-1 flex flex-col">
            {/* Week Calendar Bar */}
            <WeekCalendarStrip
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              dayProgressMap={dayProgressMap}
              onOpenFullCalendar={() => setIsCalendarModalOpen(true)}
            />

            {/* Daily Progress Overview Banner */}
            <div className="px-4 pt-4 pb-2">
              <div className="neo-card rounded-3xl p-4 border-white/10 bg-gradient-to-r from-[#181822] via-[#14141a] to-[#1a1820] relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#FFD700] gold-glow animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                      Прогресс дня
                    </span>
                  </div>
                  <span className="text-sm font-extrabold font-mono text-[#FFD700]">
                    {selectedDayProgress.percent}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden border border-white/10 p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FFD700] via-[#FFA500] to-[#FF8C00] transition-all duration-500 gold-glow"
                    style={{ width: `${selectedDayProgress.percent}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2.5 font-mono">
                  <span>Выполнено: <strong className="text-white">{selectedDayProgress.done}</strong> из {selectedDayProgress.total}</span>
                  {selectedDayProgress.skipped > 0 && (
                    <span className="text-slate-500">Пропущено: {selectedDayProgress.skipped}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Category & Time Filter Chips */}
            <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                onClick={() => setSelectedCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-2xl text-xs font-semibold whitespace-nowrap border transition-all ${
                  selectedCategoryFilter === 'all'
                    ? 'bg-white text-black border-white font-bold shadow-md'
                    : 'bg-[#181820] text-slate-400 border-white/5 hover:border-white/15'
                }`}
              >
                Все ({habits.length})
              </button>

              {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => {
                const isSelected = selectedCategoryFilter === cat;
                const meta = CATEGORY_LABELS[cat];
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-2xl text-xs font-semibold whitespace-nowrap border flex items-center gap-1.5 transition-all ${
                      isSelected
                        ? 'bg-[#FFD700] text-black border-[#FFD700] font-bold shadow-md'
                        : 'bg-[#181820] text-slate-400 border-white/5 hover:border-white/15'
                    }`}
                  >
                    <span>{meta.icon}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Habits List Section */}
            <div className="px-4 py-3 space-y-3 pb-28 flex-1">
              {visibleHabits.length > 0 ? (
                visibleHabits.map((habit) => {
                  const logKey = `${habit.id}_${selectedDateKey}`;
                  const log = logs[logKey];
                  const streakInfo = calculateHabitStreak(habit.id, logs, selectedDateKey);

                  return (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      log={log}
                      streakInfo={streakInfo}
                      onUpdateStatus={handleUpdateHabitStatus}
                      onEditHabit={(h) => {
                        setEditingHabit(h);
                        setIsCreateModalOpen(true);
                      }}
                      onDeleteHabit={handleDeleteHabit}
                      onSaveNote={handleSaveNote}
                    />
                  );
                })
              ) : (
                <div className="text-center py-12 px-4 rounded-3xl neo-card border-white/5 my-4 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400">
                    <Filter className="w-6 h-6 text-slate-500" />
                  </div>
                  <h3 className="font-bold text-base text-white">Привычки не найдены</h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    В выбранной категории нет активных привычек. Создайте новую или сбросьте фильтры.
                  </p>
                  <button
                    onClick={() => {
                      setEditingHabit(null);
                      setIsCreateModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-2xl bg-[#FFD700] text-black font-bold text-xs inline-flex items-center gap-2 shadow-md shadow-[#FFD700]/20"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Добавить привычку</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'calendar' && (
          <div className="flex-1 p-4 pb-28 space-y-4">
            <div className="neo-card rounded-3xl p-5 border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-white">Обзор календаря</h2>
                <p className="text-xs text-slate-400">Отследите тепловую карту выполнения по дням</p>
              </div>
              <button
                onClick={() => setIsCalendarModalOpen(true)}
                className="px-3.5 py-2 rounded-2xl bg-[#FFD700] text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#FFD700]/20"
              >
                <CalendarIcon className="w-4 h-4" />
                <span>Открыть сетку</span>
              </button>
            </div>

            {/* Quick Month Matrix Preview */}
            <div className="neo-card rounded-3xl p-5 border-white/10 space-y-3">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Календарная активность этого месяца</span>
              </h3>
              <p className="text-xs text-slate-400">Кликните на "Открыть сетку" для удобного выбора любой даты.</p>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <HabitStatsView habits={habits} logs={logs} />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            user={telegramUser}
            habits={habits}
            logs={logs}
            onResetData={handleResetData}
            onImportData={handleImportData}
          />
        )}
      </main>

      {/* Floating Bottom Dock Navigation */}
      <DockNavigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Modals */}
      <CreateHabitModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={handleSaveHabit}
        editingHabit={editingHabit}
      />

      <FullCalendarModal
        isOpen={isCalendarModalOpen}
        onClose={() => setIsCalendarModalOpen(false)}
        selectedDate={selectedDate}
        onSelectDate={(d) => {
          setSelectedDate(d);
          setActiveTab('home');
        }}
        dayProgressMap={dayProgressMap}
      />

      <AiCoachModal
        isOpen={isAiCoachOpen}
        onClose={() => setIsAiCoachOpen(false)}
        habits={habits}
        logs={logs}
      />
    </div>
  );
}
