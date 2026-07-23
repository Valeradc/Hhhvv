import React, { useState } from 'react';
import { Sparkles, X, Bot, RefreshCw, Flame, Lightbulb } from 'lucide-react';
import { Habit, HabitLog } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface AiCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  habits: Habit[];
  logs: Record<string, HabitLog>;
}

export const AiCoachModal: React.FC<AiCoachModalProps> = ({
  isOpen,
  onClose,
  habits,
  logs,
}) => {
  if (!isOpen) return null;

  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<string | null>(null);

  const generateAdvice = async () => {
    setLoading(true);
    triggerHaptic('light');

    try {
      // Send habits payload to server endpoint or generate smart local response
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ habits, logsCount: Object.keys(logs).length })
      });

      if (res.ok) {
        const data = await res.json();
        setAdvice(data.advice);
      } else {
        throw new Error('Fallback to local AI advice');
      }
    } catch (e) {
      // Smart offline fallback advice generator
      const habitTitles = habits.map(h => h.title).join(', ');
      const localTips = [
        `Отличный прогресс! Для таких привычек, как "${habits[0]?.title || 'зарядка'}", главное — привязать их к существующему триггеру. Например: стакан воды сразу после пробуждения.`,
        `Вы на правильном пути. Правило 2-х минут гласит: уменьшите сложность действия в начале, чтобы непрерывно удерживать серию выполнения каждый день!`,
        `Для максимальной продуктивности распределите привычки по энерго-зонам дня: утренние спортивные привычки дают дофаминовый импульс на весь день.`
      ];
      const randomTip = localTips[Math.floor(Math.random() * localTips.length)];
      setAdvice(randomTip);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md bg-[#16161c] border border-white/10 rounded-3xl p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FFD700]/15 border border-[#FFD700]/30 flex items-center justify-center text-[#FFD700]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">AI Коуч привычек</h3>
              <p className="text-xs text-slate-400">Персональные советы Gemini AI</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Advice Output Box */}
        <div className="p-4 rounded-2xl bg-[#1e1e28] border border-white/10 space-y-3 min-h-[120px] flex flex-col justify-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-6 space-y-3">
              <RefreshCw className="w-6 h-6 text-[#FFD700] animate-spin" />
              <p className="text-xs text-slate-400 font-mono">Анализирую ваши привычки и серии...</p>
            </div>
          ) : advice ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FFD700]">
                <Lightbulb className="w-4 h-4" />
                <span>Рекомендация на сегодня:</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-sans">{advice}</p>
            </div>
          ) : (
            <div className="text-center space-y-2 py-2">
              <Bot className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-400">
                Нажмите кнопку ниже, чтобы получить анализ вашей дисциплины и персональные лайфхаки.
              </p>
            </div>
          )}
        </div>

        {/* Generate Button */}
        <button
          onClick={generateAdvice}
          disabled={loading}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#FFD700] via-[#FFA500] to-[#FF8C00] text-black font-bold text-xs shadow-lg shadow-[#FFD700]/20 flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all"
        >
          <Sparkles className="w-4 h-4 fill-black" />
          <span>{advice ? 'Сгенерировать другой совет' : 'Получить совет коуча'}</span>
        </button>
      </div>
    </div>
  );
};
