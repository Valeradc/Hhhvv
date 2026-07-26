import React, { useState } from 'react';
import { Mic, LayoutGrid, Calendar, Target, Sparkles, Plus, Send } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

interface BottomCommandBarProps {
  onQuickAddPlan: (title: string) => void;
  activeView: string;
  onViewChange: (view: string) => void;
  onOpenAiCoach: () => void;
}

export const BottomCommandBar: React.FC<BottomCommandBarProps> = ({
  onQuickAddPlan,
  activeView,
  onViewChange,
  onOpenAiCoach,
}) => {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    triggerHaptic('success');
    onQuickAddPlan(inputText.trim());
    setInputText('');
  };

  const handleVoiceInput = () => {
    triggerHaptic('medium');
    setIsRecording(true);
    // Simulate web speech voice input
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      try {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'ru-RU';
        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setInputText(transcript);
          }
          setIsRecording(false);
        };
        recognition.onerror = () => setIsRecording(false);
        recognition.onend = () => setIsRecording(false);
        recognition.start();
        return;
      } catch (e) {
        console.error(e);
      }
    }
    
    // Fallback simulation if Speech API unavailable
    setTimeout(() => {
      setIsRecording(false);
      const samplePlans = [
        'Оплатить аренду квартиры',
        'Вечерняя пробежка 5км',
        'Встреча с командой в 15:00',
        'Купить продукты и витамины',
        'Прочитать 20 страниц книги'
      ];
      const randomPlan = samplePlans[Math.floor(Math.random() * samplePlans.length)];
      setInputText(randomPlan);
    }, 1200);
  };

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 px-3 flex justify-center pointer-events-none select-none">
      <div className="bg-[#1a1a1d]/95 backdrop-blur-2xl border border-white/10 rounded-full p-1.5 pl-2 pr-2 flex items-center gap-2 pointer-events-auto shadow-2xl max-w-md w-full justify-between">
        
        {/* Input Field Capsule: "What are your plans?" */}
        <form onSubmit={handleSubmit} className="flex-1 flex items-center relative">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Какие у вас планы?"
            className="w-full bg-[#28282c] text-white text-xs placeholder:text-neutral-500 rounded-full pl-3.5 pr-8 py-2.5 focus:outline-none focus:ring-1 focus:ring-white/30 border border-white/5 transition-all"
          />

          {inputText.trim() ? (
            <button
              type="submit"
              className="absolute right-1.5 p-1.5 rounded-full bg-white text-black hover:bg-neutral-200 transition-all active:scale-95"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleVoiceInput}
              className={`absolute right-1.5 p-1.5 rounded-full transition-all active:scale-95 ${
                isRecording
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Голосовой ввод"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Right Action Icons: Grid, Mask, Target, AI */}
        <div className="flex items-center gap-1">
          {/* Grid View Toggle */}
          <button
            onClick={() => {
              triggerHaptic('light');
              onViewChange('month');
            }}
            className={`p-2 rounded-full transition-all active:scale-95 ${
              activeView === 'month'
                ? 'bg-white text-black font-bold shadow-md'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Календарная сетка"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          {/* Agenda / Task List View */}
          <button
            onClick={() => {
              triggerHaptic('light');
              onViewChange('agenda');
            }}
            className={`p-2 rounded-full transition-all active:scale-95 ${
              activeView === 'agenda'
                ? 'bg-white text-black font-bold shadow-md'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Список дел"
          >
            <Calendar className="w-4 h-4" />
          </button>

          {/* Stats View */}
          <button
            onClick={() => {
              triggerHaptic('light');
              onViewChange('analytics');
            }}
            className={`p-2 rounded-full transition-all active:scale-95 ${
              activeView === 'analytics'
                ? 'bg-white text-black font-bold shadow-md'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
            title="Статистика"
          >
            <Target className="w-4 h-4" />
          </button>

          {/* AI Coach */}
          <button
            onClick={() => {
              triggerHaptic('medium');
              onOpenAiCoach();
            }}
            className="p-2 rounded-full bg-[#2d2d31] border border-white/10 text-amber-300 hover:bg-[#36363b] active:scale-95 transition-all shadow-sm"
            title="AI Помощник"
          >
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
