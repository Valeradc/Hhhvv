import React, { useState } from 'react';
import { 
  Check, 
  X, 
  Flame, 
  MoreVertical, 
  Plus, 
  Minus, 
  Clock, 
  StickyNote,
  Trash2,
  Edit2
} from 'lucide-react';
import { Habit, HabitLog, HabitStatus } from '../types';
import { CATEGORY_LABELS } from '../data/initialData';
import { triggerHaptic } from '../utils/telegram';

interface HabitCardProps {
  habit: Habit;
  log?: HabitLog;
  streakInfo: { currentStreak: number; bestStreak: number };
  onUpdateStatus: (habitId: string, status: HabitStatus, value?: number) => void;
  onEditHabit: (habit: Habit) => void;
  onDeleteHabit: (habitId: string) => void;
  onSaveNote?: (habitId: string, note: string) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  log,
  streakInfo,
  onUpdateStatus,
  onEditHabit,
  onDeleteHabit,
  onSaveNote,
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState(log?.note || '');

  const status = log?.status || 'unmarked';
  const currentValue = log?.currentValue ?? 0;
  const isDone = status === 'done';
  const isSkipped = status === 'skipped';

  const percent = Math.min(
    100,
    Math.round((currentValue / (habit.targetCount || 1)) * 100)
  );

  const categoryMeta = CATEGORY_LABELS[habit.category] || CATEGORY_LABELS.lifestyle;

  const handleMarkDone = () => {
    triggerHaptic('success');
    onUpdateStatus(habit.id, 'done', habit.targetCount);
  };

  const handleMarkSkipped = () => {
    triggerHaptic('light');
    onUpdateStatus(habit.id, 'skipped', 0);
  };

  const handleReset = () => {
    triggerHaptic('light');
    onUpdateStatus(habit.id, 'unmarked', 0);
  };

  const handleIncrement = (amount: number) => {
    triggerHaptic('light');
    const newVal = Math.max(0, currentValue + amount);
    const newStatus = newVal >= habit.targetCount ? 'done' : 'unmarked';
    onUpdateStatus(habit.id, newStatus, newVal);
  };

  const timeOfDayLabels = {
    morning: 'Утро',
    afternoon: 'День',
    evening: 'Вечер',
    anytime: 'В течение дня'
  };

  return (
    <div 
      className={`relative rounded-3xl p-4 transition-all duration-300 habit-card overflow-hidden ${
        isDone 
          ? 'bg-gradient-to-r from-[#171c18] to-[#121614] border-emerald-500/30' 
          : isSkipped 
          ? 'opacity-60 bg-[#121216] border-slate-800' 
          : 'border-white/10 hover:border-white/20'
      }`}
    >
      {/* Accent Color Left Strip */}
      <div 
        className="absolute left-0 top-0 bottom-0 w-1.5 transition-all"
        style={{ backgroundColor: isDone ? '#10B981' : isSkipped ? '#475569' : habit.color }}
      />

      {/* Main Header Row */}
      <div className="flex items-start justify-between pl-1">
        <div className="flex items-start gap-3">
          {/* Icon Box */}
          <div 
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner border border-white/10 shrink-0 transition-transform active:scale-95"
            style={{ 
              backgroundColor: `${habit.color}15`,
              color: habit.color 
            }}
          >
            {habit.icon}
          </div>

          <div>
            {/* Title */}
            <h3 className={`font-bold text-base leading-tight transition-colors ${
              isDone ? 'line-through text-slate-300' : 'text-white'
            }`}>
              {habit.title}
            </h3>

            {/* Badges: Category & Time */}
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 ${categoryMeta.bg}`}>
                <span>{categoryMeta.icon}</span>
                <span>{categoryMeta.label}</span>
              </span>

              <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                <Clock className="w-3 h-3 text-slate-500" />
                {timeOfDayLabels[habit.timeOfDay]}
              </span>

              {streakInfo.currentStreak > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono font-semibold flex items-center gap-1">
                  <Flame className="w-3 h-3 fill-amber-400" />
                  {streakInfo.currentStreak} дн.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Options Toggle */}
        <div className="relative">
          <button
            onClick={() => setShowOptions(!showOptions)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {/* Options Dropdown */}
          {showOptions && (
            <div className="absolute right-0 top-8 w-40 bg-[#1e1e28] border border-white/15 rounded-2xl shadow-2xl z-20 overflow-hidden text-xs py-1 animate-fade-in">
              <button
                onClick={() => {
                  setShowOptions(false);
                  onEditHabit(habit);
                }}
                className="w-full px-3 py-2 text-left text-slate-200 hover:bg-white/10 flex items-center gap-2"
              >
                <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                Редактировать
              </button>
              <button
                onClick={() => {
                  setShowOptions(false);
                  setShowNoteInput(!showNoteInput);
                }}
                className="w-full px-3 py-2 text-left text-slate-200 hover:bg-white/10 flex items-center gap-2"
              >
                <StickyNote className="w-3.5 h-3.5 text-amber-400" />
                Заметка дня
              </button>
              <button
                onClick={() => {
                  setShowOptions(false);
                  onDeleteHabit(habit.id);
                }}
                className="w-full px-3 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 border-t border-white/5"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                Удалить
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar (if targetCount > 1) */}
      {habit.targetCount > 1 && (
        <div className="mt-3 pl-1">
          <div className="flex items-center justify-between text-xs mb-1 font-mono text-slate-400">
            <span>Прогресс</span>
            <span className="font-semibold text-white">
              {currentValue} / {habit.targetCount} {habit.unit} ({percent}%)
            </span>
          </div>
          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
            <div
              className="h-full transition-all duration-300 rounded-full"
              style={{
                width: `${percent}%`,
                backgroundColor: isDone ? '#10B981' : habit.color,
                boxShadow: isDone ? '0 0 10px rgba(16, 185, 129, 0.5)' : `0 0 10px ${habit.color}50`
              }}
            />
          </div>
        </div>
      )}

      {/* Note display if existing */}
      {log?.note && !showNoteInput && (
        <div className="mt-2.5 ml-1 p-2 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-300 flex items-start gap-1.5 font-sans">
          <StickyNote className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>{log.note}</span>
        </div>
      )}

      {/* Note Edit Input Box */}
      {showNoteInput && (
        <div className="mt-3 ml-1 p-2 rounded-2xl bg-[#1e1e26] border border-white/10 flex gap-2">
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Заметка к этой привычке..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            onClick={() => {
              if (onSaveNote) onSaveNote(habit.id, noteText);
              setShowNoteInput(false);
            }}
            className="px-2.5 py-1 rounded-xl bg-[#FFD700] text-black font-bold text-xs shrink-0"
          >
            ОК
          </button>
        </div>
      )}

      {/* Footer Action Controls Row */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between gap-2 pl-1">
        {/* Incremental buttons if habit needs tracking like steps/water */}
        {habit.targetCount > 1 ? (
          <div className="flex items-center gap-1 bg-[#1c1c24] border border-white/10 rounded-2xl p-1">
            <button
              onClick={() => handleIncrement(-Math.max(1, Math.round(habit.targetCount / 4)))}
              className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 active:scale-90 transition-all"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-xs px-2 text-slate-200">
              +{Math.max(1, Math.round(habit.targetCount / 4))}
            </span>
            <button
              onClick={() => handleIncrement(Math.max(1, Math.round(habit.targetCount / 4)))}
              className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 active:scale-90 transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-[#FFD700]" />
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-400 font-mono">
            {isDone ? 'Выполнено 🎉' : isSkipped ? 'Пропущено ⏸️' : 'Ожидает'}
          </div>
        )}

        {/* Primary Status Toggle Buttons */}
        <div className="flex items-center gap-2">
          {isDone || isSkipped ? (
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-400 transition-all active:scale-95"
            >
              Сбросить
            </button>
          ) : (
            <>
              <button
                onClick={handleMarkSkipped}
                className="px-3 py-1.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 text-xs font-medium flex items-center gap-1 transition-all active:scale-95"
              >
                <X className="w-3.5 h-3.5" />
                Пропуск
              </button>

              <button
                onClick={handleMarkDone}
                className="px-4 py-1.5 rounded-2xl bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#FFD700]/20 transition-all hover:brightness-110 active:scale-95"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                Сделано
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
