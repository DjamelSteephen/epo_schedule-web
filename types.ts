
export enum DayOfWeek {
  Lundi = 'Lundi',
  Mardi = 'Mardi',
  Mercredi = 'Mercredi',
  Jeudi = 'Jeudi',
  Vendredi = 'Vendredi',
  Samedi = 'Samedi'
}

export interface ScheduleItem {
  id: string;
  courseName: string;
  teacher: string;
  room: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  type: 'Cours' | 'TD' | 'TP' | 'Examen';
}

export type AppTab = 'schedule' | 'manage' | 'strategy' | 'ai';
