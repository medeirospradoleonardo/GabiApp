import { dayMilestones, yearlyDates } from '../data/specialDates';

const DAY = 24 * 60 * 60 * 1000;

export function addMonths(date: Date, n: number): Date {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

export function monthsBetween(start: Date, now: Date): number {
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (addMonths(start, months) > now) months--;
  return Math.max(0, months);
}

export type Elapsed = {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDays: number;
};

export function elapsedSince(start: Date, now: Date): Elapsed {
  const totalMonths = monthsBetween(start, now);
  const anchor = addMonths(start, totalMonths);
  let rest = Math.max(0, now.getTime() - anchor.getTime());
  const days = Math.floor(rest / DAY);
  rest -= days * DAY;
  const hours = Math.floor(rest / 3600000);
  rest -= hours * 3600000;
  const minutes = Math.floor(rest / 60000);
  rest -= minutes * 60000;
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
    hours,
    minutes,
    seconds: Math.floor(rest / 1000),
    totalDays: Math.floor((now.getTime() - start.getTime()) / DAY),
  };
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysUntil(target: Date, now: Date): number {
  return Math.round((startOfDay(target).getTime() - startOfDay(now).getTime()) / DAY);
}

export type UpcomingEvent = { key: string; title: string; emoji: string; date: Date; days: number };

export function upcomingEvents(start: Date, now: Date, limit = 4): UpcomingEvent[] {
  const events: UpcomingEvent[] = [];
  const today = startOfDay(now);

  // Próximo mêsversário (ou aniversário, quando fecha 12 meses)
  let n = monthsBetween(start, now);
  let next = addMonths(start, n);
  if (startOfDay(next) < today) {
    n += 1;
    next = addMonths(start, n);
  }
  if (n > 0) {
    const isYear = n % 12 === 0;
    events.push({
      key: 'month',
      title: isYear ? `${n / 12} ${n / 12 === 1 ? 'ano' : 'anos'} de namoro` : `${n} meses de namoro`,
      emoji: isYear ? '🥂' : '💗',
      date: next,
      days: daysUntil(next, now),
    });
  }

  // Datas anuais (pula o aniversário de namoro se já entrou como mêsversário)
  for (const y of yearlyDates) {
    let d = new Date(now.getFullYear(), y.month - 1, y.day);
    if (d < today) d = new Date(now.getFullYear() + 1, y.month - 1, y.day);
    if (y.month - 1 === start.getMonth() && y.day === start.getDate()) continue;
    events.push({ key: y.title, title: y.title, emoji: y.emoji, date: d, days: daysUntil(d, now) });
  }

  // Próximo marco em dias
  const total = Math.floor((today.getTime() - startOfDay(start).getTime()) / DAY);
  const milestone = dayMilestones.find(m => m >= total);
  if (milestone) {
    const d = new Date(startOfDay(start).getTime() + milestone * DAY + 12 * 3600000);
    events.push({ key: 'milestone', title: `${milestone.toLocaleString('pt-BR')} dias juntos`, emoji: '✨', date: d, days: daysUntil(d, now) });
  }

  return events.sort((a, b) => a.days - b.days).slice(0, limit);
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export function formatLongDate(d: Date): string {
  return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
}

export function formatShortDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function relativeDays(days: number): string {
  if (days === 0) return 'Hoje!';
  if (days === 1) return 'Amanhã';
  return `em ${days} dias`;
}
