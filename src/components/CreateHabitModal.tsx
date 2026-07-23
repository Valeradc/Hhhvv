import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, Flame } from 'lucide-react';
import { Habit, Category, TimeOfDay } from '../types';
import { CATEGORY_LABELS } from '../data/initialData';
import { triggerHaptic } from '../utils/telegram';

interface CreateHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habitData: Partial<Habit>) => void;
  editingHabit?: Habit | null;
}

const EMOJI_OPTIONS = ['🏋️‍♂️', '💧', '📚', '🧘‍♀️', '👟', '🍏', '😴', '🧠', '💻', '🎨', '💊', '✍️', '⚡', '☕', '🌅'];
const COLOR_OPTIONS = ['#FFD700', '#F59E0B', '#10B981', '#06B6D4', '#8B5CF6', '#EC4899', '#EF4444', '#3B82F6'];

export const CreateHabitModal: React.FC<CreateHabitModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingHabit,
}) => {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('health');
  const [icon, setIcon] = useState('🏋️‍♂️');
  const [color, setColor] = useState('#FFD700');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [targetCount, setTargetCount] = useState(1);
  const [unit, setUnit] = useState('раз');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingHabit) {
      setTitle(editingHabit.title);
      setCategory(editingHabit.category);
      setIcon(editingHabit.icon);
      setColor(editingHabit.color);
      setTimeOfDay(editingHabit.timeOfDay);
      setTargetCount(editingHabit.targetCount);
      setUnit(editingHabit.unit);
      setNotes(editingHabit.notes || '');
    } else {
      setTitle('');
      setCategory('sport');
      setIcon('🏋️‍♂️');
      setColor('#FFD700');
      setTimeOfDay('morning');
      setTargetCount(1);
      setUnit('раз');
      setNotes('');
    }
  }, [editingHabit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    triggerHaptic('success');
    onSave({
      id: editingHabit?.id,
      title: title.trim(),
      category,
      icon,
      color,
      timeOfDay,
      targetCount: Math.max(1, Number(targetCount)),
      unit: unit.trim() || 'раз',
      notes: notes.trim(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-lg bg-[#16161c] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl overflow-y-auto max-h-[92vh] no-scrollbar">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div 
              className="w-9 h-9 rounded-2xl flex items-center justify-center text-xl shadow-inner border border-white/10"
              style={{ backgroundColor: `${color}20`, color: color }}
            >
              {icon}
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {editingHabit ? 'Редактировать привычку' : 'Новая привычка'}
              </h3>
              <p className="text-xs text-slate-400">Настройте параметры регулярного выполнения</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Название привычки *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="например: Пить 2л воды, Читать 20 стр..."
              className="w-full px-4 py-3 rounded-2xl bg-[#1e1e28] border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-[#FFD700] text-sm font-medium transition-colors"
            />
          </div>

          {/* Emoji & Color Selectors Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Emojis */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Иконка
              </label>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setIcon(emoji)}
                    className={`p-2 rounded-xl text-xl transition-transform shrink-0 ${
                      icon === emoji 
                        ? 'bg-[#FFD700]/20 border border-[#FFD700] scale-110 shadow-md' 
                        : 'bg-[#1e1e28] border border-white/5 hover:bg-white/10'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Colors */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Цветовая метка
              </label>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-7 h-7 rounded-full transition-transform shrink-0 flex items-center justify-center ${
                      color === c ? 'scale-125 ring-2 ring-white shadow-md' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {color === c && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Категория
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => {
                const isSelected = category === cat;
                const meta = CATEGORY_LABELS[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-2 rounded-2xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                      isSelected
                        ? 'bg-[#FFD700]/15 border-[#FFD700] text-[#FFD700] font-bold shadow-md'
                        : 'bg-[#1e1e28] border-white/5 text-slate-400 hover:border-white/10'
                    }`}
                  >
                    <span>{meta.icon}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time of Day */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Время выполнения
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'morning', label: 'Утро' },
                { id: 'afternoon', label: 'День' },
                { id: 'evening', label: 'Вечер' },
                { id: 'anytime', label: 'Любое время' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeOfDay(t.id as TimeOfDay)}
                  className={`py-2 rounded-2xl text-xs font-medium border transition-all ${
                    timeOfDay === t.id
                      ? 'bg-white/15 border-white text-white font-bold'
                      : 'bg-[#1e1e28] border-white/5 text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Goal & Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Цель в день
              </label>
              <input
                type="number"
                min="1"
                value={targetCount}
                onChange={(e) => setTargetCount(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-2xl bg-[#1e1e28] border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-[#FFD700]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Единица измерения
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="раз, мин, мл, стр..."
                className="w-full px-4 py-2.5 rounded-2xl bg-[#1e1e28] border border-white/10 text-white text-sm focus:outline-none focus:border-[#FFD700]"
              />
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Заметка / Мотивация
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Короткий комментарий для себя..."
              className="w-full px-4 py-2.5 rounded-2xl bg-[#1e1e28] border border-white/10 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-[#FFD700]"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FFD700] via-[#FFA500] to-[#FF8C00] text-black font-bold text-sm shadow-xl shadow-[#FFD700]/20 flex items-center justify-center gap-2 hover:brightness-110 active:scale-98 transition-all mt-4"
          >
            <Sparkles className="w-4 h-4 fill-black" />
            <span>{editingHabit ? 'Сохранить изменения' : 'Создать привычку'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
