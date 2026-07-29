import React, { useState, useEffect } from 'react';
import { X, Sparkles, Trash2 } from 'lucide-react';
import { Habit, TimeOfDay } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface CreateHabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habitData: Partial<Habit>) => void;
  onDelete?: (id: string) => void;
  editingHabit?: Habit | null;
}

const CARE_ICONS = ['💊', '🍳', '🏃', '🧘', '💧', '📚', '☕', '🛌', '🍏', '📌'];

export const CreateHabitModal: React.FC<CreateHabitModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingHabit
}) => {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [icon, setIcon] = useState('💊');
  const [notes, setNotes] = useState('Planned at 8:00 AM');

  useEffect(() => {
    if (editingHabit) {
      setTitle(editingHabit.title);
      setTimeOfDay(editingHabit.timeOfDay || 'morning');
      setIcon(editingHabit.icon || '💊');
      setNotes(editingHabit.notes || '');
    } else {
      setTitle('');
      setTimeOfDay('morning');
      setIcon('💊');
      setNotes('Planned at 8:00 AM');
    }
  }, [editingHabit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    triggerHaptic('success');
    onSave({
      id: editingHabit?.id,
      title: title.trim(),
      timeOfDay,
      icon,
      notes: notes.trim(),
      category: 'personal',
      color: '#10b981',
      targetCount: 1,
      unit: 'times'
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-in select-none">
      <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 border border-neutral-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{icon}</span>
            <h3 className="font-bold text-base text-neutral-900">
              {editingHabit ? 'Edit Care Task' : 'New Care Task'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Morning medication, Breakfast..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-neutral-50 border border-neutral-200 text-neutral-900 placeholder-neutral-400 text-sm font-medium focus:outline-none focus:border-neutral-900 focus:bg-white"
            />
          </div>

          {/* Time of Day */}
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Time of Day
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'morning', label: 'Morning' },
                { id: 'afternoon', label: 'Afternoon' },
                { id: 'evening', label: 'Evening' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeOfDay(t.id as TimeOfDay)}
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

          {/* Time Note / Subtext */}
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Planned Time Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Planned at 8:00 AM"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-neutral-50 border border-neutral-200 text-neutral-900 text-xs focus:outline-none focus:border-neutral-900 focus:bg-white"
            />
          </div>

          {/* Icon Selector */}
          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Icon
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {CARE_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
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
                  if (confirm('Delete this care task?')) {
                    onDelete(editingHabit.id);
                    onClose();
                  }
                }}
                className="p-3 rounded-2xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                title="Delete task"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}

            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-2xl bg-neutral-900 text-white font-semibold text-sm shadow-md hover:bg-black active:scale-98 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{editingHabit ? 'Save Changes' : 'Create Task'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
