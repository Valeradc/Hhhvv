import React, { useState, useEffect } from 'react';
import { X, Send, Bell, CheckCircle2, Bot, ShieldCheck, Sparkles, RefreshCw } from 'lucide-react';
import { TelegramUser, Habit, HabitLog } from '../types';
import { triggerHaptic } from '../utils/telegram';

interface TelegramSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  telegramUser: TelegramUser | null;
  habits: Habit[];
  logs: Record<string, HabitLog>;
  customChatId: string;
  onSaveCustomChatId: (id: string) => void;
  remindersEnabled: boolean;
  onToggleReminders: (enabled: boolean) => void;
}

export const TelegramSyncModal: React.FC<TelegramSyncModalProps> = ({
  isOpen,
  onClose,
  telegramUser,
  habits,
  logs,
  customChatId,
  onSaveCustomChatId,
  remindersEnabled,
  onToggleReminders
}) => {
  if (!isOpen) return null;

  const [chatIdInput, setChatIdInput] = useState(
    customChatId || (telegramUser?.id ? String(telegramUser.id) : '')
  );
  const [botInfo, setBotInfo] = useState<{ configured: boolean; bot?: any } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [isSettingWebhook, setIsSettingWebhook] = useState(false);
  const [webhookStatus, setWebhookStatus] = useState<string | null>(null);

  // Fetch bot info on open
  useEffect(() => {
    fetch('/api/bot-info')
      .then((res) => res.json())
      .then((data) => setBotInfo(data))
      .catch(() => setBotInfo({ configured: false }));
  }, [isOpen]);

  const handleSendTestReminder = async () => {
    const targetChatId = chatIdInput.trim() || (telegramUser?.id ? String(telegramUser.id) : '');
    if (!targetChatId) {
      alert('Пожалуйста, укажите ваш Telegram Chat ID для отправки напоминания');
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
          habits,
          logs
        })
      });
      const data = await res.json();
      if (data.success) {
        setSendResult('Напоминание успешно отправлено в чат бота!');
        triggerHaptic('success');
      } else {
        setSendResult(data.error || 'Ошибка при отправке. Проверьте токен бота в настройках.');
        triggerHaptic('warning');
      }
    } catch (e: any) {
      setSendResult('Ошибка связи с сервером: ' + e.message);
      triggerHaptic('warning');
    } finally {
      setIsSending(false);
    }
  };

  const handleSetupWebhook = async () => {
    setIsSettingWebhook(true);
    setWebhookStatus(null);
    try {
      const res = await fetch('/api/setup-telegram-webhook');
      const data = await res.json();
      if (data.telegramResponse?.ok) {
        setWebhookStatus('Вебхук успешно подключен к вашему боту!');
        triggerHaptic('success');
      } else {
        setWebhookStatus(data.error || data.telegramResponse?.description || 'Ошибка настройки вебхука');
      }
    } catch (e: any) {
      setWebhookStatus('Ошибка: ' + e.message);
    } finally {
      setIsSettingWebhook(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-in select-none">
      <div className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 border border-neutral-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-neutral-900 leading-tight">
                Синхронизация с ботом
              </h3>
              <p className="text-[11px] text-neutral-500 font-normal">
                Уведомления и задачи прямо в Telegram
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-neutral-100 text-neutral-400 hover:text-neutral-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Telegram User / Status */}
        <div className="bg-neutral-50 rounded-2xl p-3.5 border border-neutral-200/70 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">Статус аккаунта:</span>
            {telegramUser ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                <CheckCircle2 className="w-3 h-3" />
                @{telegramUser.username || telegramUser.first_name || 'Подключен'}
              </span>
            ) : (
              <span className="text-xs font-semibold text-neutral-600 bg-neutral-200/70 px-2 py-0.5 rounded-full">
                Web Режим
              </span>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
              Telegram Chat ID / User ID:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={chatIdInput}
                onChange={(e) => {
                  setChatIdInput(e.target.value);
                  onSaveCustomChatId(e.target.value);
                }}
                placeholder="Например: 123456789"
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-900 text-xs font-medium focus:outline-none focus:border-neutral-900"
              />
            </div>
            <p className="text-[10px] text-neutral-400 mt-1 leading-tight">
              {telegramUser
                ? 'Автоматически определен из Telegram WebApp.'
                : 'Узнать свой Chat ID можно у бота @userinfobot в Telegram.'}
            </p>
          </div>
        </div>

        {/* Reminders Toggle */}
        <div className="flex items-center justify-between p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/70">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-neutral-900 text-white flex items-center justify-center">
              <Bell className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-900 leading-tight">
                Авто-напоминания в чат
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

        {/* Action: Send Test Notification */}
        <div className="space-y-2">
          <button
            onClick={handleSendTestReminder}
            disabled={isSending}
            className="w-full py-3 px-4 rounded-2xl bg-neutral-900 hover:bg-black text-white font-semibold text-xs shadow-sm active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Отправить список задач в чат бота</span>
          </button>

          {sendResult && (
            <p className="text-xs text-center font-medium p-2 rounded-xl bg-purple-50 text-purple-900 border border-purple-100">
              {sendResult}
            </p>
          )}
        </div>

        {/* Bot Commands Guide */}
        <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-purple-950 font-bold text-xs">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Команды в чате Telegram:</span>
          </div>
          <ul className="text-[11px] text-purple-900 space-y-1">
            <li>• <strong className="font-semibold">/today</strong> — присылает список задач на сегодня с кнопками выполнения</li>
            <li>• <strong className="font-semibold">/remind</strong> — запросить немедленное напоминание о невыполненных задачах</li>
            <li>• Кнопки <strong className="font-semibold">[✅ Выполнить]</strong> прямо в чате отмечают задачи выполненными!</li>
          </ul>
        </div>

        {/* Webhook Connection Button (if bot token configured) */}
        <div className="pt-1">
          <button
            onClick={handleSetupWebhook}
            disabled={isSettingWebhook}
            className="w-full py-2 px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-semibold text-[11px] transition-colors flex items-center justify-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-neutral-500" />
            <span>
              {isSettingWebhook ? 'Подключение вебхука...' : 'Обновить связь бота с сервером (Webhook)'}
            </span>
          </button>
          {webhookStatus && (
            <p className="text-[10px] text-center text-neutral-600 mt-1">
              {webhookStatus}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
