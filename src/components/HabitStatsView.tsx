import React from 'react';
import { Flame, Award, CheckCircle2, TrendingUp, Calendar, Zap, PieChart } from 'lucide-react';
import { Habit, HabitLog } from '../types';
import { CATEGORY_LABELS } from '../data/initialData';
import { formatDateKey, parseDateKey, calculateHabitStreak } from '../utils/dateUtils';

interface HabitStatsViewProps {
  habits: Habit[];
  logs: Record<string, HabitLog>;
}

export const HabitStatsView: React.FC<HabitStatsViewProps> = ({ habits, logs }) => {
  const today = new Date();
  
  // Calculate stats for past 30 days
  let totalOpportunities = 0;
  let totalCompletions = 0;

  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = formatDateKey(d);

    habits.forEach((h) => {
      totalOpportunities++;
      const key = `${h.id}_${dateStr}`;
      const log = logs[key];
      if (log && log.status === 'done') {
        totalCompletions++;
      }
    });
  }

  const completionRate = totalOpportunities > 0 
    ? Math.round((totalCompletions / totalOpportunities) * 100) 
    : 0;

  // Best streak across all habits
  let topStreak = 0;
  let topHabitTitle = '';

  habits.forEach((h) => {
    const { currentStreak } = calculateHabitStreak(h.id, logs);
    if (currentStreak > topStreak) {
      topStreak = currentStreak;
      topHabitTitle = h.title;
    }
  });

  // Calculate stats by category
  const categoryStats: Record<string, { total: number; done: number }> = {};
  habits.forEach((h) => {
    if (!categoryStats[h.category]) {
      categoryStats[h.category] = { total: 0, done: 0 };
    }
    
    // Check past 7 days for each
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${h.id}_${formatDateKey(d)}`;
      categoryStats[h.category].total++;
      if (logs[key]?.status === 'done') {
        categoryStats[h.category].done++;
      }
    }
  });

  return (
    <div className="px-4 py-4 space-y-5 animate-fade-in pb-28">
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Card 1: Completion Rate */}
        <div className="neo-card rounded-3xl p-4 flex flex-col justify-between border-white/10 relative overflow-hidden">
          <div className="w-8 h-8 rounded-2xl bg-[#FFD700]/10 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700] mb-2">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <span className="text-2xl font-bold font-mono text-white">{completionRate}%</span>
            <p className="text-[11px] text-slate-400 mt-0.5">Успешность (30 дн)</p>
          </div>
        </div>

        {/* Card 2: Total Completed */}
        <div className="neo-card rounded-3xl p-4 flex flex-col justify-between border-white/10">
          <div className="w-8 h-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-2">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <span className="text-2xl font-bold font-mono text-white">{totalCompletions}</span>
            <p className="text-[11px] text-slate-400 mt-0.5">Всего выполнений</p>
          </div>
        </div>

        {/* Card 3: Top Streak */}
        <div className="neo-card rounded-3xl p-4 flex flex-col justify-between border-white/10">
          <div className="w-8 h-8 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-2">
            <Flame className="w-4 h-4 fill-amber-400" />
          </div>
          <div>
            <span className="text-2xl font-bold font-mono text-amber-400">{topStreak} дн</span>
            <p className="text-[11px] text-slate-400 mt-0.5">Лучшая серия</p>
          </div>
        </div>

        {/* Card 4: Active Habits */}
        <div className="neo-card rounded-3xl p-4 flex flex-col justify-between border-white/10">
          <div className="w-8 h-8 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-2">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <span className="text-2xl font-bold font-mono text-white">{habits.length}</span>
            <p className="text-[11px] text-slate-400 mt-0.5">Активных привычек</p>
          </div>
        </div>
      </div>

      {/* Habits Consistency Progress Bars */}
      <div className="neo-card rounded-3xl p-5 border-white/10 space-y-4">
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-[#FFD700]" />
          <span>Дисциплина по привычкам (за 7 дней)</span>
        </h3>

        <div className="space-y-3">
          {habits.map((h) => {
            let done7 = 0;
            for (let i = 0; i < 7; i++) {
              const d = new Date(today);
              d.setDate(today.getDate() - i);
              const key = `${h.id}_${formatDateKey(d)}`;
              if (logs[key]?.status === 'done') done7++;
            }
            const pct = Math.round((done7 / 7) * 100);

            return (
              <div key={h.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span>{h.icon}</span>
                    <span className="font-medium text-slate-200">{h.title}</span>
                  </div>
                  <span className="font-mono text-slate-400">{done7}/7 ({pct}%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${pct}%`, 
                      backgroundColor: h.color,
                      boxShadow: `0 0 10px ${h.color}60`
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="neo-card rounded-3xl p-5 border-white/10 space-y-4">
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <PieChart className="w-4 h-4 text-emerald-400" />
          <span>Баланс сфер жизни</span>
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {Object.entries(categoryStats).map(([cat, stat]) => {
            const meta = CATEGORY_LABELS[cat] || CATEGORY_LABELS.lifestyle;
            const rate = stat.total > 0 ? Math.round((stat.done / stat.total) * 100) : 0;

            return (
              <div key={cat} className="p-3 rounded-2xl bg-[#1e1e28] border border-white/5 flex items-center gap-3">
                <div className="text-xl">{meta.icon}</div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">{meta.label}</h4>
                  <p className="text-[11px] font-mono text-[#FFD700]">{rate}% успеха</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
