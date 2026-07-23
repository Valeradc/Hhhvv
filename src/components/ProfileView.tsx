import React, { useState } from 'react';
import { 
  User as UserIcon, 
  Download, 
  Upload, 
  RotateCcw, 
  Vibrate, 
  ShieldCheck, 
  Send, 
  Sparkles,
  Check,
  ExternalLink
} from 'lucide-react';
import { TelegramUser, Habit, HabitLog } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface ProfileViewProps {
  user: TelegramUser | null;
  habits: Habit[];
  logs: Record<string, HabitLog>;
  onResetData: () => void;
  onImportData: (habits: Habit[], logs: Record<string, HabitLog>) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  habits,
  logs,
  onResetData,
  onImportData,
}) => {
  const [copied, setCopied] = useState(false);

  const userDisplayName = user?.first_name 
    ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
    : 'Пользователь Telegram';

  const avatarInitial = userDisplayName.charAt(0).toUpperCase();

  // Export JSON file
  const handleExport = () => {
    triggerHaptic('success');
    const data = {
      habits,
      logs,
      exportDate: new Date().toISOString(),
      appName: 'Aura Habit Tracker'
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura_habits_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON file
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.habits && json.logs) {
          triggerHaptic('success');
          onImportData(json.habits, json.logs);
          alert('Данные успешно импортированы!');
        } else {
          alert('Неверный формат файла бекапа.');
        }
      } catch (err) {
        alert('Ошибка при чтении файла.');
      }
    };
    reader.readAsText(file);
  };

  const handleTestHaptic = () => {
    triggerHaptic('heavy');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="px-4 py-4 space-y-5 animate-fade-in pb-28">
      {/* Profile Telegram Card */}
      <div className="neo-card rounded-3xl p-5 border-white/10 relative overflow-hidden bg-gradient-to-br from-[#1a1a24] to-[#121218]">
        <div className="flex items-center gap-4">
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={userDisplayName}
              className="w-16 h-16 rounded-3xl border-2 border-[#FFD700] object-cover shadow-lg"
            />
          ) : (
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#2a2a38] to-[#3a3a4d] border-2 border-[#FFD700] flex items-center justify-center text-[#FFD700] font-bold text-2xl shadow-xl">
              {avatarInitial}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-white truncate">{userDisplayName}</h2>
            {user?.username && (
              <p className="text-xs text-[#FFD700] font-mono">@{user.username}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Telegram Verified
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Data Management Section */}
      <div className="neo-card rounded-3xl p-5 border-white/10 space-y-3">
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <Download className="w-4 h-4 text-[#FFD700]" />
          <span>Управление данными и резервными копиями</span>
        </h3>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={handleExport}
            className="p-3 rounded-2xl bg-[#1e1e28] border border-white/10 hover:border-white/20 text-xs font-semibold text-slate-200 flex flex-col items-center justify-center gap-2 transition-all active:scale-95"
          >
            <Download className="w-5 h-5 text-[#FFD700]" />
            <span>Экспорт в JSON</span>
          </button>

          <label className="p-3 rounded-2xl bg-[#1e1e28] border border-white/10 hover:border-white/20 text-xs font-semibold text-slate-200 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all active:scale-95">
            <Upload className="w-5 h-5 text-blue-400" />
            <span>Импорт из JSON</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        <button
          onClick={() => {
            if (confirm('Вы уверены, что хотите сбросить все привычки к начальным?')) {
              triggerHaptic('warning');
              onResetData();
            }
          }}
          className="w-full py-3 px-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-rose-500/20 transition-all active:scale-95 mt-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Сбросить данные к демо-режиму</span>
        </button>
      </div>

      {/* Telegram Mini App Settings */}
      <div className="neo-card rounded-3xl p-5 border-white/10 space-y-3">
        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <Vibrate className="w-4 h-4 text-amber-400" />
          <span>Настройки интерактива</span>
        </h3>

        <div className="flex items-center justify-between p-3 rounded-2xl bg-[#1e1e28] border border-white/5">
          <div className="space-y-0.5">
            <h4 className="text-xs font-semibold text-white">Тактильный отклик (Haptics)</h4>
            <p className="text-[11px] text-slate-400">Вибрация при выполнении привычек</p>
          </div>
          <button
            onClick={handleTestHaptic}
            className="px-3 py-1.5 rounded-xl bg-[#FFD700]/15 border border-[#FFD700]/30 text-[#FFD700] text-xs font-bold font-mono active:scale-95 transition-all"
          >
            {copied ? 'Тест OK!' : 'Проверить'}
          </button>
        </div>
      </div>

      {/* App Info Footer */}
      <div className="text-center text-xs text-slate-500 pt-2 space-y-1">
        <p className="font-bold text-slate-400">Aura Habit Tracker v1.2 TWA</p>
        <p>Разработано для Telegram Mini App с локальным хранением localStorage</p>
      </div>
    </div>
  );
};
