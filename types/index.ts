// Общие типы данных приложения "Triathlon Coach"

export type Discipline = "swim" | "bike" | "run";

export type RaceDistance = "Sprint" | "Olympic" | "70.3" | "Full" | "Custom";

export type IntensityZone = 1 | 2 | 3 | 4 | 5;

export type RPE = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type TrainingPhase = "base" | "build" | "peak" | "taper";

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export interface Race {
  id: string;
  name: string;
  date: Date;
  distance: RaceDistance;
  customDistance?: number; // в км, только если distance === 'Custom'
  location?: string;
  notes?: string;
  createdAt: Date;
}

export interface Workout {
  id: string;
  discipline: Discipline;
  date: Date;
  duration: number; // минуты
  distance: number; // километры
  intensityZone: IntensityZone;
  rpe: RPE;
  notes?: string;
  raceId?: string; // ссылка на гонку
  completed: boolean;
  createdAt: Date;
}

export interface PlanWeek {
  weekNumber: number;
  phase: TrainingPhase;
  swimHours: number;
  bikeHours: number;
  runHours: number;
  keyWorkouts: string[]; // описания ключевых тренировок недели
  startDate: Date;
  endDate: Date;
}

export interface TrainingPlan {
  id: string;
  raceId: string;
  level: ExperienceLevel;
  weeks: PlanWeek[];
  totalWeeks: number;
  createdAt: Date;
}

// ==== Настройки ====

export type ThemeMode = "light" | "dark" | "system";

export interface NotificationSettings {
  dailyReminderEnabled: boolean;
  dailyReminderTime: string; // "HH:mm"
  workoutReminderEnabled: boolean; // за 1 час до тренировки
  inactivityReminderEnabled: boolean; // "не тренировался 3 дня"
  raceCountdownEnabled: boolean; // за 7/3/1 день до гонки
}

export interface UserProfile {
  maxHeartRate?: number; // макс. ЧСС
  restingHeartRate?: number; // ЧСС покоя
  weightKg?: number; // для расчёта калорий по MET
}

export interface AppSettings {
  themeMode: ThemeMode;
  notifications: NotificationSettings;
  profile: UserProfile;
}

// ==== Аналитика / нагрузка ====

export interface LoadPoint {
  date: Date;
  ctl: number; // хроническая тренировочная нагрузка (fitness)
  atl: number; // острая тренировочная нагрузка (fatigue)
  tsb: number; // готовность (form) = ctl - atl
}

export interface WeeklyVolume {
  weekStart: Date;
  swimKm: number;
  bikeKm: number;
  runKm: number;
  swimHours: number;
  bikeHours: number;
  runHours: number;
  totalHours: number;
  avgRpe: number;
}

export interface HeartRateZones {
  zone1: [number, number];
  zone2: [number, number];
  zone3: [number, number];
  zone4: [number, number];
  zone5: [number, number];
}
