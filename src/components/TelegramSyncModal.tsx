import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  Bell,
  CheckCircle2,
  Bot,
  ShieldCheck,
  RefreshCw,
  Key,
  ExternalLink,
  Clock,
  Volume2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  MessageCircle
} from 'lucide-react';
import { TelegramUser, Habit, HabitLog } from '../types';
import { triggerHaptic } from '../utils/telegram';
import { requestNotificationPermission, playReminderChime } from '../utils/notifications';

interface TelegramSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  telegramUser: TelegramUser | null;
  habits: Habit[];
  logs: Record<string, HabitLog>;
  customChatId: string;
  onSaveCustomChatId: (id: string) => void;
  botToken: string;
  onSaveBotToken: (token: string) => void;
  remindersEnabled: boolean;
  onToggleReminders: (enabled: boolean) => void;
  onTriggerTestReminder: (delaySeconds?: number) => void;
}

export const TelegramSyncModal: React.FC<TelegramSyncModalProps> = ({
  isOpen,
  onClose,
  telegramUser,
  habits,
  logs,
  customChatId,
  onSaveCustomChatId,
  botToken,
  onSaveBotToken,
  remindersEnabled,
  onToggleReminders,
  onTriggerTestReminder
}) => {
  if (!isOpen) return null;

  const [tokenInput, setTokenInput] = useState(botToken || '');
  const [chatIdInput, setChatIdInput] = useState(
    customChatId || (telegramUser?.id ? String(telegramUser.id) : '')
  );

  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    bot?: any;
    message?: string;
    error?: string;
  } | null>(null);

  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ success: boolean; text: string } | null>(null);

  const [showGuide, setShowGuide] = useState(false);

  const [notificationsGranted, setNotificationsGranted] = useState(
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );

  // Check bot connection on modal open
  useEffect(() => {
    if (botToken) {
      fetch(`/api/bot-info?token=${encodeURIComponent(botToken)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.configured && data.bot) {
            setVerifyResult({
              success: true,
              bot: data.bot,
              message: `Бот @${data.bot.username} подключен и активен`
            });
          }
        })
        .catch(() => {});
    }
  }, [isOpen, botToken]);

  // Test & Verify Bot
  const handleVerifyBot = async () => {
    const cleanToken = tokenInput.trim();
    if (!cleanToken) {
      setVerifyResult({
        success: false,
        error: 'Пожалуйста, вставьте токен вашего бота из @BotFather'
      });
      return;
    }

    setIsVerifying(true);
    setVerifyResult(null);
    triggerHaptic('light');

    try {
      const res = await fetch('/api/test-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: cleanToken,
          chatId: chatIdInput.trim()
        })
      });
      const data = await res.json();

      if (data.success) {
        onSaveBotToken(cleanToken);
        onSaveCustomChatId(chatIdInput.trim());
        setVerifyResult({
          success: true,
          bot: data.bot,
          message: data.message
        });
        triggerHaptic('success');
        playReminderChime();
      } else {
        setVerifyResult({
          success: false,
          error: data.error || 'Не удалось связаться с Telegram API'
        });
        triggerHaptic('warning');
      }
    } catch (e: any) {
      setVerifyResult({
        success: false,
        error: 'Ошибка связи с сервером: ' + e.message
      });
      triggerHaptic('warning');
    } finally {
      setIsVerifying(false);
    }
  };

  // Send Direct Reminder to Telegram
  const handleSendTelegramReminder = async () => {
    const targetChatId = chatIdInput.trim() || (telegramUser?.id ? String(telegramUser.id) : '');
    const targetToken = tokenInput.trim() || botToken;

    if (!targetToken) {
      setSendResult({
        success: false,
        text: 'Сначала укажите токен бота от @BotFather'
      });
      return;
    }

    if (!targetChatId) {
      setSendResult({
        success: false,
        text: 'Укажите ваш числовой Telegram Chat ID'
      });
      return;
    }

    setIsSending(true);
    setSendResult(null);
    triggerHaptic('medium');

    try {
      const res = await fetch('/api/send-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chatId: targetChatId,
          userId: telegramUser?.id || targetChatId,
          botToken: targetToken,
          habits,
          logs
        })
      });
      const data = await res.json();
      if (data.success) {
        setSendResult({
          success: true,
          text: '✅ Уведомление «Вы всё успели сделать?» отправлено в чат вашего Telegram бота!'
        });
        triggerHaptic('success');
        playReminderChime();
      } else {
        setSendResult({
          success: false,
          text: data.error || 'Ошибка при отправке сообщения в Telegram'
        });
        triggerHaptic('warning');
      }
    } catch (e: any) {
      setSendResult({
        success: false,
        text: 'Ошибка: ' + e.message
      });
      triggerHaptic('warning');
    } finally {
      setIsSending(false);
    }
  };

  const handleRequestPush = async () => {
    const granted = await requestNotificationPermission();
    setNotificationsGranted(granted);
    if (granted) {
      triggerHaptic('success');
      playReminderChime();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-fade-in select-none">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 border border-neutral-100 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-neutral-900 text-white flex items-center justify-center shadow-xs">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-neutral-900 leading-tight">
                Напоминания в чат Telegram
              </h3>
              <p className="text-[11px] text-neutral-500 font-normal">
                Бот присылает задачи и проверяет их выполнение
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step-by-Step Guide Accordion */}
        <div className="bg-blue-50/70 rounded-2xl border border-blue-100 overflow-hidden">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="w-full p-3 flex items-center justify-between text-left text-xs font-bold text-blue-900"
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-blue-600" />
              <span>Инструкция: как настроить в @BotFather за 1 минуту</span>
            </div>
            {showGuide ? <ChevronUp className="w-4 h-4 text-blue-600" /> : <ChevronDown className="w-4 h-4 text-blue-600" />}
          </button>

          {showGuide && (
            <div className="p-3.5 pt-0 text-[11px] text-blue-950 space-y-2 border-t border-blue-100/70">
              <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                <li>
                  Откройте официальный бот <strong>@BotFather</strong> в Telegram и отправьте команду <code>/newbot</code>.
                </li>
                <li>
                  Задайте имя и юзернейм (например <code>MyJourneyBot</code>).
                </li>
                <li>
                  Скопируйте полученный <strong>HTTP API Token</strong> и вставьте в поле ниже.
                </li>
                <li>
                  <strong>Важно:</strong> Откройте диалог с созданным ботом в Telegram и нажмите кнопку <strong>«Запустить» (/start)</strong>.
                </li>
                <li>
                  <em>(По желанию) Кнопка меню в боте:</em> В @BotFather отправьте <code>/setmenubutton</code>, выберите вашего бота, отправьте URL этого приложения и назовите кнопку (например <code>Открыть задачи</code>).
                </li>
              </ol>
            </div>
          )}
        </div>

        {/* Bot Credentials Form */}
        <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
              <Key className="w-3.5 h-3.5 text-blue-600" />
              <span>Токен вашего бота (@BotFather)</span>
            </div>
            {verifyResult?.success && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                @{verifyResult.bot?.username || 'Бот подключен'}
              </span>
            )}
          </div>

          <div className="space-y-1">
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="1234567890:ABCdefGhIJKlmNoPQRsTUVwxyZ"
              className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-900 text-xs font-mono focus:outline-none focus:border-neutral-900"
            />
            <p className="text-[10px] text-neutral-500 flex items-center justify-between">
              <span>Создать бота в Telegram:</span>
              <a
                href="https://t.me/BotFather"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5"
              >
                <span>@BotFather</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </p>
          </div>

          {/* Chat ID Field */}
          <div className="space-y-1 pt-1 border-t border-neutral-200/60">
            <label className="block text-xs font-bold text-neutral-900">
              Ваш Telegram Chat ID
            </label>
            <input
              type="text"
              value={chatIdInput}
              onChange={(e) => setChatIdInput(e.target.value)}
              placeholder="Например: 582194812"
              className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-900 text-xs font-mono focus:outline-none focus:border-neutral-900"
            />
            <p className="text-[10px] text-neutral-500">
              {telegramUser?.id
                ? '✅ Определен автоматически из вашего аккаунта Telegram.'
                : 'Числовой ID можно мгновенно узнать у @userinfobot в Telegram.'}
            </p>
          </div>

          {/* Connect & Test Button */}
          <button
            onClick={handleVerifyBot}
            disabled={isVerifying || !tokenInput.trim()}
            className="w-full py-2.5 px-3 rounded-xl bg-neutral-900 hover:bg-black text-white text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50 shadow-xs"
          >
            {isVerifying ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>Сохранить токен и привязать бота</span>
          </button>

          {verifyResult && (
            <div
              className={`p-2.5 rounded-xl text-xs font-medium border ${
                verifyResult.success
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              {verifyResult.success ? (
                <div className="font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{verifyResult.message}</span>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="font-bold flex items-center gap-1 text-amber-800">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>{verifyResult.error}</span>
                  </div>
                  <p className="text-[11px] text-amber-700">
                    💡 Не забудьте открыть диалог со своим ботом в Telegram и нажать <strong>/start</strong>.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action: Send Real Telegram Reminder */}
        <div className="space-y-2">
          <button
            onClick={handleSendTelegramReminder}
            disabled={isSending}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Отправить напоминание «Вы всё успели?» в Telegram прямо сейчас</span>
          </button>

          {sendResult && (
            <div
              className={`p-3 rounded-2xl text-xs font-medium border ${
                sendResult.success
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border-rose-200'
              }`}
            >
              {sendResult.text}
            </div>
          )}
        </div>

        {/* Live Instant In-App Test & Browser Push */}
        <div className="bg-neutral-50 rounded-2xl p-3.5 border border-neutral-200/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-neutral-700" />
              <span className="text-xs font-bold text-neutral-900">
                Тест живого напоминания
              </span>
            </div>
            <button
              onClick={() => {
                onTriggerTestReminder(5);
                onClose();
              }}
              className="px-2.5 py-1 rounded-xl bg-neutral-900 text-white text-[11px] font-bold shadow-xs active:scale-95 transition-all flex items-center gap-1"
            >
              <Volume2 className="w-3 h-3 text-amber-300" />
              <span>Через 5 сек</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-neutral-200/60">
            <div>
              <p className="text-xs font-semibold text-neutral-800">
                Push-уведомления
              </p>
              <p className="text-[10px] text-neutral-500">
                Всплывают на экране даже при закрытой вкладке
              </p>
            </div>
            <button
              onClick={handleRequestPush}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                notificationsGranted
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-800'
              }`}
            >
              {notificationsGranted ? 'Включено ✓' : 'Разрешить'}
            </button>
          </div>
        </div>

        {/* Automatic Reminders Toggle */}
        <div className="flex items-center justify-between p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-neutral-900 text-white flex items-center justify-center">
              <Bell className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-900 leading-tight">
                Авто-напоминания по расписанию
              </p>
              <p className="text-[11px] text-neutral-500">
                Утром (08:00), днем (13:00) и вечером (20:00)
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              triggerHaptic('light');
              onToggleReminders(!remindersEnabled);
            }}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${
              remindersEnabled ? 'bg-neutral-900' : 'bg-neutral-300'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                remindersEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};
