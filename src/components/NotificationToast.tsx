import React from 'react';
import { Bell, CheckCircle2, X, Bot, ArrowRight } from 'lucide-react';
import { triggerHaptic } from '../utils/telegram';

export interface ActiveReminderNotification {
  id: string;
  title: string;
  message: string;
  taskTitle?: string;
  taskId?: string;
  icon?: string;
}

interface NotificationToastProps {
  notification: ActiveReminderNotification | null;
  onClose: () => void;
  onCompleteTask?: (taskId: string) => void;
  onOpenChat: () => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({
  notification,
  onClose,
  onCompleteTask,
  onOpenChat
}) => {
  if (!notification) return null;

  return (
    <div className="fixed top-3 left-0 right-0 z-50 px-4 flex justify-center pointer-events-none animate-slide-down select-none">
      <div className="bg-neutral-900 text-white rounded-2xl p-3.5 shadow-2xl max-w-sm w-full pointer-events-auto border border-neutral-700/80 flex flex-col gap-2 backdrop-blur-md">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] font-bold tracking-tight text-neutral-200">
              {notification.title}
            </span>
          </div>

          <button
            onClick={() => {
              triggerHaptic('light');
              onClose();
            }}
            className="p-1 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex items-start gap-2.5">
          <div className="text-xl shrink-0 mt-0.5">
            {notification.icon || '⏰'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-neutral-100 leading-snug">
              {notification.message}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-1 border-t border-neutral-800">
          {notification.taskId && onCompleteTask && (
            <button
              onClick={() => {
                triggerHaptic('success');
                onCompleteTask(notification.taskId!);
                onClose();
              }}
              className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Выполнить</span>
            </button>
          )}

          <button
            onClick={() => {
              triggerHaptic('light');
              onOpenChat();
              onClose();
            }}
            className="flex-1 py-1.5 px-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-all flex items-center justify-center gap-1 active:scale-95 border border-neutral-700"
          >
            <span>Открыть чат</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
