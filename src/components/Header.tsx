import React from 'react';
import { Flame, Plus, Sparkles, Calendar as CalendarIcon, User as UserIcon } from 'lucide-react';
import { TelegramUser } from '../types';

interface HeaderProps {
  user: TelegramUser | null;
  selectedDateTitle: string;
  totalStreak: number;
  onOpenCreateHabit: () => void;
  onOpenAiCoach: () => void;
  onOpenCalendarModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  selectedDateTitle,
  totalStreak,
  onOpenCreateHabit,
  onOpenAiCoach,
  onOpenCalendarModal,
}) => {
  const userDisplayName = user?.first_name 
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : 'Алекс';

  const avatarInitial = userDisplayName.charAt(0).toUpperCase();

  return (
    <header className="px-4 pt-4 pb-2 flex items-center justify-between sticky top-0 bg-[#0a0a0a]/90 backdrop-blur-md z-30 border-b border-white/5">
      {/* Left: User Profile badge */}
      <div className="flex items-center gap-3">
        {user?.photo_url ? (
          <img
            src={user.photo_url}
            alt={userDisplayName}
            className="w-10 h-10 rounded-full border border-[#FFD700]/30 object-cover shadow-sm"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#1f1f26] to-[#2b2b36] border border-white/10 flex items-center justify-center text-[#FFD700] font-bold text-sm shadow-inner">
            {avatarInitial}
          </div>
        )}
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-400">Привет, {userDisplayName} 👋</span>
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            Aura Habit
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#FFD700]/10 text-[#FFD700] border border-[#FFD700]/20 font-mono uppercase tracking-wider">
              TWA
            </span>
          </h1>
        </div>
      </div>

      {/* Right Actions: AI Coach, Calendar Quick, Streak counter, Add Habit */}
      <div className="flex items-center gap-2">
        {/* Streak Pill */}
        <div 
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs font-semibold amber-glow"
          title="Текущая серия выполненных дней"
        >
          <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-400 animate-pulse" />
          <span>{totalStreak} дн.</span>
        </div>

        {/* AI Habit Coach button */}
        <button
          onClick={onOpenAiCoach}
          className="p-2 rounded-full bg-[#1c1c24] border border-white/10 text-[#FFD700] hover:bg-[#252530] transition-transform active:scale-95 shadow-sm"
          title="AI Советник по привычкам"
        >
          <Sparkles className="w-4 h-4" />
        </button>

        {/* Add Habit Button */}
        <button
          onClick={onOpenCreateHabit}
          className="p-2 rounded-full bg-[#FFD700] text-black font-semibold hover:bg-[#ffe033] transition-all active:scale-95 shadow-md shadow-[#FFD700]/20 flex items-center justify-center"
          title="Создать новую привычку"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </header>
  );
};
