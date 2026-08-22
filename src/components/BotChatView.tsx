import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Bot,
  Sparkles,
  CheckCircle2,
  Clock,
  Bell,
  RefreshCw,
  Sliders,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Habit, HabitLog, TelegramUser, BotChatMessage } from '../types';
import { formatDateKey } from '../utils/dateUtils';
import { triggerHaptic } from '../utils/telegram';

interface BotChatViewProps {
  habits: Habit[];
  logs: Record<string, HabitLog>;
  selectedDate: Date;
  onToggleStatus: (habitId: string) => void;
  telegramUser: TelegramUser | null;
  botToken: string;
  customChatId: string;
  onOpenSettings: () => void;
  onTriggerInstantReminder: (delaySeconds?: number) => void;
}

export const BotChatView: React.FC<BotChatViewProps> = ({
  habits,
  logs,
  selectedDate,
  onToggleStatus,
  telegramUser,
  botToken,
  customChatId,
  onOpenSettings,
  onTriggerInstantReminder
}) => {
  const selectedDateKey = formatDateKey(selectedDate);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Bot chat messages history (stored locally)
  const [messages, setMessages] = useState<BotChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('journey_bot_chat_messages');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'msg_welcome',
        sender: 'bot',
        type: 'greeting',
        timestamp: Date.now() - 60000,
        text: `👋 Привет! Я твой персональный ассистент Journey Care Bot.\n\nЯ помогу не забывать о приеме лекарств, процедурах и полезных привычках. Здесь ты можешь получать напоминания, просматривать задачи и отмечать их выполненными!`,
        quickActions: [
          { label: '📋 Задачи на сегодня', command: '/today' },
          { label: '🔔 Прислать напоминание', command: '/remind' },
          { label: '💡 Совет коуча', command: '/coach' }
        ]
      }
    ];
  });

  // Save messages to local storage
  useEffect(() => {
    try {
      localStorage.setItem('journey_bot_chat_messages', JSON.stringify(messages));
    } catch {}
  }, [messages]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const activeHabitsForToday = habits.filter((h) => {
    if (h.archived) return false;
    if (h.date) return h.date === selectedDateKey;
    return true;
  });

  // Format today's tasks for bot response
  const generateTodayTasksMessage = (): BotChatMessage => {
    const taskItems = activeHabitsForToday.map((h) => {
      const logKey = `${h.id}_${selectedDateKey}`;
      const isDone = logs[logKey]?.status === 'done';
      return {
        id: h.id,
        title: h.title,
        icon: h.icon || '💊',
        done: isDone,
        notes: h.notes
      };
    });

    const pending = taskItems.filter((t) => !t.done).length;
    let summaryText = `📋 *Ваш план на сегодня (${selectedDateKey})*:\n`;
    if (taskItems.length === 0) {
      summaryText += '\nУ вас пока нет задач на сегодня. Нажмите "+", чтобы добавить новую задачу!';
    } else if (pending === 0) {
      summaryText += `\n🎉 *Все ${taskItems.length} задач выполнены!* Вы отлично заботитесь о здоровье!`;
    } else {
      summaryText += `\nОсталось выполнить: *${pending}* из *${taskItems.length}*`;
    }

    return {
      id: `bot_${Date.now()}`,
      sender: 'bot',
      type: 'task_list',
      text: summaryText,
      timestamp: Date.now(),
      tasks: taskItems,
      quickActions: [
        { label: '🔔 Напомнить через 5 сек', command: '/test_remind' },
        { label: '💡 Совет от коуча', command: '/coach' }
      ]
    };
  };

  const handleSendMessage = async (textToSend?: string) => {
    const msgText = (textToSend || inputText).trim();
    if (!msgText) return;

    triggerHaptic('light');
    const userMsg: BotChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: msgText,
      timestamp: Date.now()
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setIsTyping(true);

    const lower = msgText.toLowerCase();

    setTimeout(async () => {
      setIsTyping(false);
      triggerHaptic('success');

      if (lower.startsWith('/today') || lower.startsWith('/tasks') || lower.includes('задач') || lower.includes('план')) {
        setMessages((prev) => [...prev, generateTodayTasksMessage()]);
      } else if (lower.startsWith('/remind') || lower.includes('напомни')) {
        const pendingTasks = activeHabitsForToday.filter((h) => {
          const logKey = `${h.id}_${selectedDateKey}`;
          return logs[logKey]?.status !== 'done';
        });

        if (pendingTasks.length === 0) {
          setMessages((prev) => [
            ...prev,
            {
              id: `bot_${Date.now()}`,
              sender: 'bot',
              type: 'text',
              text: `✨ *Напоминание*: Все запланированные задачи на сегодня уже выполнены! Вы молодец. Отдыхайте и восстанавливайте силы.`,
              timestamp: Date.now(),
              quickActions: [
                { label: '📋 Показать список', command: '/today' },
                { label: '💡 Совет коуча', command: '/coach' }
              ]
            }
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `bot_${Date.now()}`,
              sender: 'bot',
              type: 'reminder',
              text: `⏰ *Напоминание о заботе!* Пора выполнить текущие дела:`,
              timestamp: Date.now(),
              tasks: pendingTasks.map((h) => ({
                id: h.id,
                title: h.title,
                icon: h.icon || '💊',
                done: false,
                notes: h.notes
              })),
              quickActions: [
                { label: '📋 Полный список', command: '/today' },
                { label: '⚡ Напомнить через 5 сек', command: '/test_remind' }
              ]
            }
          ]);
        }
      } else if (lower.startsWith('/test_remind') || lower.includes('тест')) {
        onTriggerInstantReminder(5);
        setMessages((prev) => [
          ...prev,
          {
            id: `bot_${Date.now()}`,
            sender: 'bot',
            type: 'text',
            text: `⏱️ *Таймер установлен!* Через 5 секунд вам придет живое всплывающее push-уведомление с напоминанием.`,
            timestamp: Date.now()
          }
        ]);
      } else if (lower.startsWith('/coach') || lower.includes('совет') || lower.includes('помоги')) {
        try {
          const res = await fetch('/api/ai-coach', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ habits: activeHabitsForToday })
          });
          const data = await res.json();
          setMessages((prev) => [
            ...prev,
            {
              id: `bot_${Date.now()}`,
              sender: 'bot',
              type: 'text',
              text: `💡 *Совет от AI Coach:*\n\n${data.advice}`,
              timestamp: Date.now(),
              quickActions: [{ label: '📋 План на сегодня', command: '/today' }]
            }
          ]);
        } catch {
          setMessages((prev) => [
            ...prev,
            {
              id: `bot_${Date.now()}`,
              sender: 'bot',
              type: 'text',
              text: `💡 Регулярность важнее интенсивности. Делайте маленькие шаги каждый день!`,
              timestamp: Date.now()
            }
          ]);
        }
      } else if (lower.startsWith('/start')) {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot_${Date.now()}`,
            sender: 'bot',
            type: 'greeting',
            text: `👋 Бот Journey активен и готов к работе! Я автоматически отслеживаю ваш распорядок и присылаю напоминания.`,
            timestamp: Date.now(),
            quickActions: [
              { label: '📋 Задачи на сегодня', command: '/today' },
              { label: '🔔 Напомнить', command: '/remind' }
            ]
          }
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot_${Date.now()}`,
            sender: 'bot',
            type: 'text',
            text: `Я записал ваше сообщение: "${msgText}".\nВы можете использовать команды для управления задачами:`,
            timestamp: Date.now(),
            quickActions: [
              { label: '📋 /today — Список задач', command: '/today' },
              { label: '🔔 /remind — Напоминание', command: '/remind' },
              { label: '💡 /coach — Совет коуча', command: '/coach' }
            ]
          }
        ]);
      }
    }, 600);
  };

  const handleTaskClickFromChat = (taskId: string, taskTitle: string) => {
    triggerHaptic('medium');
    onToggleStatus(taskId);

    const logKey = `${taskId}_${selectedDateKey}`;
    const willBeDone = logs[logKey]?.status !== 'done';

    setMessages((prev) => [
      ...prev,
      {
        id: `bot_ack_${Date.now()}`,
        sender: 'bot',
        type: 'text',
        text: willBeDone
          ? `✅ Отлично! Задача *«${taskTitle}»* отмечена как выполненная!`
          : `↩️ Статус задачи *«${taskTitle}»* возвращен в невыполненные.`,
        timestamp: Date.now()
      }
    ]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] max-w-md mx-auto bg-neutral-100/70 select-none">
      {/* Bot Chat Header Info Bar */}
      <div className="bg-white px-4 py-2.5 border-b border-neutral-200/80 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-neutral-900 text-white flex items-center justify-center relative shadow-sm">
            <Bot className="w-5 h-5" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white absolute -bottom-0.5 -right-0.5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm text-neutral-900 leading-tight">
                Journey Care Bot
              </h3>
              <span className="text-[10px] font-semibold bg-neutral-100 text-neutral-600 px-1.5 py-0.2 rounded-md">
                Online
              </span>
            </div>
            <p className="text-[11px] text-emerald-600 font-medium">
              Синхронизирован с задачами
            </p>
          </div>
        </div>

        <button
          onClick={onOpenSettings}
          className="p-2 rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/70 text-neutral-700 active:scale-95 transition-all flex items-center gap-1 text-xs font-semibold"
          title="Настройки Telegram"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Настройки</span>
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => {
          const isBot = msg.sender === 'bot';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isBot ? 'items-start' : 'items-end'} animate-fade-in`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-2xs space-y-2 ${
                  isBot
                    ? 'bg-white text-neutral-900 border border-neutral-200/80 rounded-tl-xs'
                    : 'bg-neutral-900 text-white rounded-tr-xs'
                }`}
              >
                {/* Message Text */}
                <div className="text-xs leading-relaxed whitespace-pre-wrap">
                  {msg.text.split('\n').map((line, idx) => {
                    const isBold = line.startsWith('📋') || line.startsWith('⏰') || line.startsWith('🎉') || line.startsWith('✨');
                    return (
                      <p
                        key={idx}
                        className={isBold ? 'font-bold text-neutral-900 mb-1' : ''}
                      >
                        {line}
                      </p>
                    );
                  })}
                </div>

                {/* Interactive Task Cards inside Chat */}
                {msg.tasks && msg.tasks.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-neutral-100">
                    {msg.tasks.map((task) => {
                      const logKey = `${task.id}_${selectedDateKey}`;
                      const isTaskDone = logs[logKey]?.status === 'done';

                      return (
                        <button
                          key={task.id}
                          onClick={() => handleTaskClickFromChat(task.id, task.title)}
                          className={`w-full flex items-center justify-between p-2 rounded-xl border text-left transition-all active:scale-98 ${
                            isTaskDone
                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                              : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-200 text-neutral-900'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <span className="text-sm">{task.icon}</span>
                            <div className="truncate">
                              <span className={`text-xs font-semibold block truncate ${isTaskDone ? 'line-through opacity-70' : ''}`}>
                                {task.title}
                              </span>
                              {task.notes && (
                                <span className="text-[10px] text-neutral-500 block truncate">
                                  {task.notes}
                                </span>
                              )}
                            </div>
                          </div>

                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                              isTaskDone
                                ? 'bg-emerald-500 text-white'
                                : 'border border-neutral-300 bg-white'
                            }`}
                          >
                            {isTaskDone && <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Timestamp */}
                <div
                  className={`text-[9px] text-right font-normal ${
                    isBot ? 'text-neutral-400' : 'text-neutral-400'
                  }`}
                >
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </div>

              {/* Quick Actions / Inline Buttons */}
              {msg.quickActions && msg.quickActions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1.5 pl-1">
                  {msg.quickActions.map((qa, qIdx) => (
                    <button
                      key={qIdx}
                      onClick={() => handleSendMessage(qa.command)}
                      className="px-2.5 py-1 rounded-full bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-800 text-[11px] font-semibold shadow-2xs active:scale-95 transition-all flex items-center gap-1"
                    >
                      <span>{qa.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-1 text-neutral-400 bg-white px-3 py-2 rounded-2xl rounded-tl-xs w-fit border border-neutral-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce" />
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:0.4s]" />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Suggestion Pills */}
      <div className="bg-white px-3 py-1.5 border-t border-neutral-200/60 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
        <button
          onClick={() => handleSendMessage('/today')}
          className="px-2.5 py-1 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-medium shrink-0 flex items-center gap-1 transition-colors"
        >
          <Calendar className="w-3 h-3 text-neutral-500" />
          <span>📋 План на сегодня</span>
        </button>
        <button
          onClick={() => handleSendMessage('/remind')}
          className="px-2.5 py-1 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[11px] font-medium shrink-0 flex items-center gap-1 transition-colors"
        >
          <Bell className="w-3 h-3 text-neutral-500" />
          <span>🔔 Прислать напоминание</span>
        </button>
        <button
          onClick={() => onTriggerInstantReminder(0)}
          className="px-2.5 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-medium shrink-0 flex items-center gap-1 shadow-2xs transition-all active:scale-95"
        >
          <Clock className="w-3 h-3 text-amber-300" />
          <span>⚡ Напомнить сейчас</span>
        </button>
      </div>

      {/* Message Input Bar */}
      <div className="bg-white p-3 border-t border-neutral-200 flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSendMessage();
          }}
          placeholder="Напишите /today, /remind или вопрос..."
          className="flex-1 px-3.5 py-2 rounded-2xl bg-neutral-100 border border-neutral-200/80 text-neutral-900 text-xs font-medium focus:outline-none focus:bg-white focus:border-neutral-900 transition-all placeholder:text-neutral-400"
        />
        <button
          onClick={() => handleSendMessage()}
          disabled={!inputText.trim()}
          className="w-9 h-9 rounded-full bg-neutral-900 hover:bg-black disabled:bg-neutral-200 text-white flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs"
        >
          <Send className="w-4 h-4 ml-0.5" />
        </button>
      </div>
    </div>
  );
};
