import React, { useState, useEffect } from 'react';
import { X, Sparkles, Trash2, Clock } from 'lucide-react';
import { Habit, TimeOfDay } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface CreateHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habitData: Partial<Habit>) => void;
  onDelete?: (id: string) => void;
  editingHabit?: Habit | null;
}

const CARE_ICONS = ['🔧', '💊', '🍳', '🏃', '💧', '📚', '☕', '🛒', '🚗', '📌', '📦', '🎯'];

export const CreateHabitModal: React.FC<CreateHabitModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingHabit
}) => {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('afternoon');
  const [exactTime, setExactTime] = useState('15:00');
  const [icon, setIcon] = useState('🔧');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingHabit) {
      setTitle(editingHabit.title);
      setTimeOfDay(editingHabit.timeOfDay || 'afternoon');
      setIcon(editingHabit.icon || '🔧');
      setNotes(editingHabit.notes || '');

      // Extract time from notes or dueTime
      const extractedTime = (editingHabit as any).dueTime || editingHabit.notes?.match(/(\d{1,2}:\d{2})/)?.[1] || '15:00';
      setExactTime(extractedTime.length === 4 ? `0${extractedTime}` : extractedTime);
    } else {
      setTitle('');
      setTimeOfDay('afternoon');
      setIcon('🔧');
      setNotes('');
      // Default to next nearest hour
      const d = new Date();
      d.setHours(d.getHours() + 1);
      const hoursStr = String(d.getHours()).padStart(2, '0');
      setExactTime(`${hoursStr}:00`);
    }
  }, [editingHabit, isOpen]);

  const handleTimePreset = (timeStr: string, tod: TimeOfDay) => {
    setExactTime(timeStr);
    setTimeOfDay(tod);
    triggerHaptic('light');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    triggerHaptic('success');
    onSave({
      id: editingHabit?.id,
      title: title.trim(),
      timeOfDay,
      icon,
      notes: notes.trim() ? `${notes.trim()} (в ${exactTime})` : `В ${exactTime}`,
      category: 'personal',
      color: '#3b82f6',
      targetCount: 1,
      unit: 'times',
      ...({ dueTime: exactTime, time: exactTime } as any)
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-in select-none">
      <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 border border-neutral-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{icon}</span>
            <h3 className="font-bold text-base text-neutral-900">
              {editingHabit ? 'Редактировать задачу' : 'Новая задача'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Название задачи *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Купить резец в 15:00"
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-900 placeholder-neutral-400 text-sm font-medium focus:outline-none focus:border-neutral-900 focus:bg-white transition-all"
            />
          </div>

          {/* Exact Time of Notification */}
          <div className="bg-blue-50/60 p-3 rounded-2xl border border-blue-100 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span>Время напоминания</span>
              </label>
              <input
                type="time"
                value={exactTime}
                onChange={(e) => setExactTime(e.target.value)}
                className="px-2.5 py-1 bg-white rounded-lg border border-blue-200 font-mono text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* Quick time pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {[
                { time: '08:00', tod: 'morning' as TimeOfDay },
                { time: '12:00', tod: 'afternoon' as TimeOfDay },
                { time: '15:00', tod: 'afternoon' as TimeOfDay },
                { time: '18:00', tod: 'evening' as TimeOfDay },
                { time: '20:00', tod: 'evening' as TimeOfDay }
              ].map((p) => (
                <button
                  key={p.time}
                  type="button"
                  onClick={() => handleTimePreset(p.time, p.tod)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-all shrink-0 ${
                    exactTime === p.time
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-blue-900 border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  {p.time}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-blue-700/80">
              🔔 Бот отправит уведомление в Telegram чат ровно в это время.
            </p>
          </div>

          {/* Time of Day */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Период дня
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'morning', label: '🌅 Утро' },
                { id: 'afternoon', label: '☀️ День' },
                { id: 'evening', label: '🌙 Вечер' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTimeOfDay(t.id as TimeOfDay);
                    triggerHaptic('light');
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                    timeOfDay === t.id
                      ? 'bg-neutral-900 border-neutral-900 text-white shadow-xs'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Icon Selector */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Иконка задачи
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {CARE_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setIcon(emoji);
                    triggerHaptic('light');
                  }}
                  className={`p-2 rounded-xl text-lg transition-transform shrink-0 ${
                    icon === emoji
                      ? 'bg-neutral-900 text-white scale-110 shadow-xs'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Submit & Delete */}
          <div className="pt-2 flex items-center gap-2">
            {editingHabit && onDelete && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Удалить эту задачу?')) {
                    onDelete(editingHabit.id);
                    onClose();
                  }
                }}
                className="p-3 rounded-2xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                title="Удалить"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}

            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-2xl bg-neutral-900 text-white font-bold text-xs shadow-md hover:bg-black active:scale-98 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{editingHabit ? 'Сохранить изменения' : 'Создать задачу'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
