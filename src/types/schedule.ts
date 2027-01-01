export interface ScheduleBreak {
  id: string;
  dayId: string;
  label: string;
  startTime: string; // "HH:mm"
  endTime: string;   // "HH:mm"
  sortOrder: number;
}

export interface ScheduleDay {
  id: string;
  shiftId: string;
  dayOfWeek: number; // 0=Lunes ... 5=Sabado, 6=Domingo
  enabled: boolean;
  startTime: string;
  endTime: string;
  breaks: ScheduleBreak[];
}

export interface ScheduleShift {
  id: string;
  name: string;
  preset: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  days: ScheduleDay[];
}

export interface ScheduleResponse {
  success: boolean;
  shifts: ScheduleShift[];
}

export const DAY_LABELS: Record<number, string> = {
  0: 'Lunes', 1: 'Martes', 2: 'Miércoles', 3: 'Jueves',
  4: 'Viernes', 5: 'Sábado', 6: 'Domingo',
};
export const DAY_SHORT: Record<number, string> = {
  0: 'Lun', 1: 'Mar', 2: 'Mié', 3: 'Jue',
  4: 'Vie', 5: 'Sáb', 6: 'Dom',
};
