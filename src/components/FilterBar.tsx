import React from 'react';
import { CATEGORY_LABELS } from '../data/initialData';
import { Category } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface FilterBarProps {
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  totalHabitsCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  selectedCategory,
  onSelectCategory,
  totalHabitsCount,
}) => {
  const categories = [
    { id: 'all', label: 'All', icon: '•' },
    { id: 'festivos', label: 'Праздники', icon: '🎉' },
    { id: 'family', label: 'Familia', icon: '🌸' },
    { id: 'sport', label: 'Спорт', icon: '🏃' },
    { id: 'payments', label: 'Pagos', icon: '💰' },
    { id: 'personal', label: 'Personal', icon: '🧘' },
    { id: 'health', label: 'Здоровье', icon: '❤️' },
    { id: 'productivity', label: 'Работа', icon: '💼' },
  ];

  const handleSelect = (id: string) => {
    triggerHaptic('light');
    onSelectCategory(id);
  };

  return (
    <div className="w-full overflow-x-auto no-scrollbar py-2 px-1 flex items-center gap-2 select-none">
      {categories.map((cat) => {
        const isSelected = selectedCategory === cat.id;

        return (
          <button
            key={cat.id}
            onClick={() => handleSelect(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 border ${
              isSelected
                ? 'bg-[#2b2b2e] text-white border-white/20 shadow-md scale-105'
                : 'bg-[#1e1e21] text-neutral-400 border-white/5 hover:text-white hover:border-white/10'
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        );
      })}
    </div>
  );
};
