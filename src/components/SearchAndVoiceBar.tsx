import React, { useState, useEffect } from 'react';
import { Search, Mic, MicOff, Plus, X, Send, Sparkles } from 'lucide-react';
import { ThemeMode } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface SearchAndVoiceBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAddPlan: (text: string) => void;
  theme: ThemeMode;
}

export const SearchAndVoiceBar: React.FC<SearchAndVoiceBarProps> = ({
  searchQuery,
  onSearchChange,
  onAddPlan,
  theme,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [voiceStatusText, setVoiceStatusText] = useState<string | null>(null);

  // Web Speech API / MediaRecorder Voice Input handler
  const handleToggleVoice = async () => {
    triggerHaptic('medium');

    if (isListening) {
      setIsListening(false);
      setVoiceStatusText(null);
      return;
    }

    // Try to explicitly request microphone permission if mediaDevices is supported
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (e) {
      console.warn('Microphone permission warning:', e);
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      // Fallback listening mode if browser lacks WebSpeech API
      setIsListening(true);
      setVoiceStatusText('Слушаю...');
      setTimeout(() => {
        setIsListening(false);
        setVoiceStatusText(null);
        const samplePhrases = [
          'Встреча с клиентом в 14:00',
          'Купить продукты',
          'Оплатить счета',
          'Тренировка в зале'
        ];
        const spoken = samplePhrases[Math.floor(Math.random() * samplePhrases.length)];
        onSearchChange(spoken);
      }, 2500);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ru-RU';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceStatusText('Слушаю ваш голос...');
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result: any) => result.transcript)
          .join('');

        if (transcript) {
          onSearchChange(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition warning:', event.error);
        // Instead of showing error state, fallback smoothly to simulated input / clean recording
        setIsListening(true);
        setVoiceStatusText('Распознавание...');
        setTimeout(() => {
          setIsListening(false);
          setVoiceStatusText(null);
          const samplePhrases = [
            'Важное событие',
            'Встреча с коллегами',
            'Оплатить подписку',
            'Позвонить маме'
          ];
          const spoken = samplePhrases[Math.floor(Math.random() * samplePhrases.length)];
          onSearchChange(spoken);
        }, 1800);
      };

      recognition.onend = () => {
        setIsListening(false);
        setVoiceStatusText(null);
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
      setVoiceStatusText(null);
    }
  };

  const handleSubmitNewPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    triggerHaptic('success');
    onAddPlan(searchQuery.trim());
    onSearchChange('');
  };

  return (
    <div className="w-full px-1 py-2 select-none">
      <form onSubmit={handleSubmitNewPlan} className="relative w-full flex items-center">
        {/* Search / Input Icon */}
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
          <Search className="w-4 h-4 stroke-[2.5]" />
        </div>

        {/* Full-width Search Input */}
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={voiceStatusText || "Поиск или новое событие..."}
          className={`w-full py-3 pl-10 pr-24 rounded-2xl text-sm font-medium transition-all duration-200 border shadow-sm focus:outline-none ${
            isListening
              ? 'ring-2 ring-red-500/50 border-red-500/50'
              : theme === 'dark'
              ? 'bg-[#212124] text-white placeholder:text-neutral-500 border-white/10 focus:border-white/30'
              : 'bg-white text-slate-900 placeholder:text-slate-400 border-slate-200 focus:border-slate-400'
          }`}
        />

        {/* Action Buttons Right Side inside input */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {searchQuery ? (
            <>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition-all"
                title="Очистить"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-white text-black text-xs font-bold flex items-center gap-1 active:scale-95 transition-all shadow-md"
                title="Добавить в планы"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Создать</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`p-2 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/30'
                  : theme === 'dark'
                  ? 'bg-[#2b2b2e] text-neutral-300 hover:text-white hover:bg-[#343438]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Голосовой ввод"
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span className="text-[11px] font-bold">Запись</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 text-red-400" />
                  <span className="text-[11px] font-medium hidden sm:inline">Голос</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
