// Date helper functions for Russian locale calendar calculations

export const MONTH_NAMES_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

export const MONTH_NAMES_RU_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

export const WEEKDAYS_RU_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

/**
 * Format Date to YYYY-MM-DD
 */
export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parse YYYY-MM-DD to Date object
 */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Check if two dates are the same day
 */
export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

/**
 * Get full readable label like "Четверг, 23 июля"
 */
export function getFormattedDateTitle(date: Date): string {
  const today = new Date();
  if (isSameDay(date, today)) {
    return `Сегодня, ${date.getDate()} ${MONTH_NAMES_RU_GENITIVE[date.getMonth()]}`;
  }
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return `Вчера, ${date.getDate()} ${MONTH_NAMES_RU_GENITIVE[date.getMonth()]}`;
  }
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (isSameDay(date, tomorrow)) {
    return `Завтра, ${date.getDate()} ${MONTH_NAMES_RU_GENITIVE[date.getMonth()]}`;
  }

  const daysFull = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const dayName = daysFull[date.getDay()];
  return `${dayName}, ${date.getDate()} ${MONTH_NAMES_RU_GENITIVE[date.getMonth()]}`;
}

/**
 * Generate 7 days for the week containing the reference date
 */
export function getWeekDays(referenceDate: Date): Date[] {
  const current = new Date(referenceDate);
  const dayOfWeek = current.getDay(); // 0 is Sunday
  // Convert Sunday=0 to Monday=0, Sunday=6
  const distanceToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const monday = new Date(current);
  monday.setDate(current.getDate() - distanceToMonday);

  const week: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    week.push(day);
  }
  return week;
}

/**
 * Generate all days in a given month grid (including padding days)
 */
export function getMonthGrid(year: number, month: number): { date: Date; isCurrentMonth: boolean; key: string }[] {
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  let startOffset = firstDayOfMonth.getDay() - 1;
  if (startOffset === -1) startOffset = 6; // Sunday

  const days: { date: Date; isCurrentMonth: boolean; key: string }[] = [];

  // Previous month padding
  for (let i = startOffset; i > 0; i--) {
    const d = new Date(year, month, 1 - i);
    days.push({ date: d, isCurrentMonth: false, key: formatDateKey(d) });
  }

  // Current month
  for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
    const d = new Date(year, month, i);
    days.push({ date: d, isCurrentMonth: true, key: formatDateKey(d) });
  }

  // Next month padding to fill complete weeks (35 or 42 cells)
  const remaining = 7 - (days.length % 7);
  if (remaining < 7) {
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ date: d, isCurrentMonth: false, key: formatDateKey(d) });
    }
  }

  return days;
}

/**
 * Calculate streak for a specific habit
 */
export function calculateHabitStreak(
  habitId: string,
  logs: Record<string, { status: string; currentValue: number }>,
  targetDateStr: string = formatDateKey(new Date())
): { currentStreak: number; bestStreak: number } {
  const targetDate = parseDateKey(targetDateStr);
  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;

  // Scan last 365 days
  const d = new Date(targetDate);
  
  // Check if today is completed
  const todayKey = `${habitId}_${formatDateKey(d)}`;
  const todayLog = logs[todayKey];

  if (todayLog && todayLog.status === 'done') {
    currentStreak++;
  }

  // Check backward from yesterday
  const cursor = new Date(d);
  cursor.setDate(cursor.getDate() - 1);

  while (true) {
    const key = `${habitId}_${formatDateKey(cursor)}`;
    const log = logs[key];

    if (log && log.status === 'done') {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (log && log.status === 'skipped') {
      // Skipping preserves streak or breaks? Generally streak counts active done days
      break;
    } else {
      break;
    }

    if (currentStreak > 365) break; // safety guard
  }

  // For best streak calculation
  tempStreak = currentStreak;
  bestStreak = Math.max(tempStreak, currentStreak);

  return { currentStreak, bestStreak };
}
