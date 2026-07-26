import React from 'react';
import { Sun, Moon, User } from 'lucide-react';
import { TelegramUser, ThemeMode } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface HeaderProps {
  user: TelegramUser | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, theme, onToggleTheme }) => {
  const userDisplayName = user?.first_name
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : 'Telegram User';

  const avatarInitial = userDisplayName.charAt(0).toUpperCase();

  return (
    <header className="relative w-full pt-4 pb-2 px-4 flex items-center justify-center select-none">
      {/* Centered Telegram Profile Avatar */}
      <div className="flex flex-col items-center justify-center group cursor-pointer">
        <div className="relative">
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={userDisplayName}
              className="w-12 h-12 rounded-full object-cover border-2 border-white/20 shadow-lg group-hover:scale-105 transition-all"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-neutral-800 border-2 border-white/20 flex items-center justify-center text-white font-bold text-base shadow-lg group-hover:scale-105 transition-all">
              {avatarInitial || <User className="w-5 h-5 text-neutral-300" />}
            </div>
          )}
          {/* Online / Synced Telegram status dot */}
          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#121214]" />
        </div>
        <span className="text-[11px] font-medium text-neutral-400 mt-1 max-w-[120px] truncate">
          {userDisplayName}
        </span>
      </div>

      {/* Theme Toggle Button (Positioned to the right and slightly top) */}
      <div className="absolute right-4 top-4">
        <button
          onClick={() => {
            triggerHaptic('light');
            onToggleTheme();
          }}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-md border ${
            theme === 'dark'
              ? 'bg-[#212124] text-amber-300 border-white/10 hover:bg-[#2c2c30]'
              : 'bg-white text-amber-600 border-slate-200 hover:bg-slate-100'
          }`}
          title={theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на темную тему'}
        >
          {theme === 'dark' ? (
            <Moon className="w-4 h-4 fill-amber-300 text-amber-300" />
          ) : (
            <Sun className="w-4 h-4 fill-amber-500 text-amber-500" />
          )}
        </button>
      </div>
    </header>
  );
};
