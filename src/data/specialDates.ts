// Datas que se repetem todo ano. Mês de 1 a 12.
// Para adicionar aniversários: { title: 'Aniversário da Gabi', emoji: '🎂', month: 5, day: 20 }
export type YearlyDate = { title: string; emoji: string; month: number; day: number };

export const yearlyDates: YearlyDate[] = [
  { title: 'Aniversário de namoro', emoji: '💍', month: 12, day: 9 },
  { title: 'Aniversário da primeira conversa', emoji: '💬', month: 8, day: 27 },
];

// Marcos em dias de namoro.
export const dayMilestones = [100, 500, 1000, 1111, 1234, 1500, 2000, 2222, 2500, 3000, 3333, 4000, 4444, 5000];
