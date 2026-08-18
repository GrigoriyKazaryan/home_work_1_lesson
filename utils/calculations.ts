import type {
  Discipline,
  HeartRateZones,
  IntensityZone,
  LoadPoint,
  Workout,
  WeeklyVolume,
} from "../types";

// ============================================================
// Недельный объём по дисциплинам
// ============================================================

/** Начало недели (понедельник, 00:00) для произвольной даты. */
export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 = воскресенье
  const diff = day === 0 ? -6 : 1 - day; // сдвиг до понедельника
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Считает суммарный объём (дистанция/часы) тренировок за неделю, содержащую anchorDate. */
export function calculateWeeklyVolume(workouts: Workout[], anchorDate: Date = new Date()): WeeklyVolume {
  const weekStart = startOfWeek(anchorDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const weekWorkouts = workouts.filter((w) => w.date >= weekStart && w.date < weekEnd);

  const sumBy = (discipline: Discipline, field: "distance" | "duration") =>
    weekWorkouts
      .filter((w) => w.discipline === discipline)
      .reduce((acc, w) => acc + w[field], 0);

  const swimHours = sumBy("swim", "duration") / 60;
  const bikeHours = sumBy("bike", "duration") / 60;
  const runHours = sumBy("run", "duration") / 60;

  const avgRpe = weekWorkouts.length
    ? weekWorkouts.reduce((acc, w) => acc + w.rpe, 0) / weekWorkouts.length
    : 0;

  return {
    weekStart,
    swimKm: sumBy("swim", "distance"),
    bikeKm: sumBy("bike", "distance"),
    runKm: sumBy("run", "distance"),
    swimHours,
    bikeHours,
    runHours,
    totalHours: swimHours + bikeHours + runHours,
    avgRpe,
  };
}

/** Группирует все тренировки по неделям для графиков объёма (Analytics). */
export function calculateVolumeByWeek(workouts: Workout[]): WeeklyVolume[] {
  if (workouts.length === 0) return [];
  const weeks = new Map<number, Date>();
  for (const w of workouts) {
    const start = startOfWeek(w.date);
    weeks.set(start.getTime(), start);
  }
  return Array.from(weeks.values())
    .sort((a, b) => a.getTime() - b.getTime())
    .map((weekStart) => calculateWeeklyVolume(workouts, weekStart));
}

// ============================================================
// Зоны ЧСС по формуле Карвонена
// ============================================================

/**
 * Формула Карвонена: ЦелеваяЧСС = (ЧССmax - ЧССpokoя) * %интенсивности + ЧССpokoя.
 * Возвращает диапазоны ЧСС для 5 стандартных тренировочных зон.
 */
export function calculateKarvonenZones(maxHR: number, restingHR: number): HeartRateZones {
  const reserve = maxHR - restingHR;
  const target = (pct: number) => Math.round(reserve * pct + restingHR);

  return {
    zone1: [target(0.5), target(0.6)],
    zone2: [target(0.6), target(0.7)],
    zone3: [target(0.7), target(0.8)],
    zone4: [target(0.8), target(0.9)],
    zone5: [target(0.9), target(1.0)],
  };
}

// ============================================================
// Прогноз финишного времени по последним 3 тренировкам дисциплины
// ============================================================

/**
 * Прогнозирует время на дистанцию targetDistanceKm на основе среднего темпа
 * последних 3 завершённых тренировок выбранной дисциплины.
 * Возвращает время в минутах или null, если данных недостаточно.
 */
export function forecastFinishTime(
  workouts: Workout[],
  discipline: Discipline,
  targetDistanceKm: number
): number | null {
  const recent = workouts
    .filter((w) => w.discipline === discipline && w.completed && w.distance > 0 && w.duration > 0)
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 3);

  if (recent.length === 0) return null;

  // Средний темп (мин/км) по последним тренировкам
  const avgPaceMinPerKm =
    recent.reduce((acc, w) => acc + w.duration / w.distance, 0) / recent.length;

  return Math.round(avgPaceMinPerKm * targetDistanceKm);
}

// ============================================================
// Тренировочная нагрузка: CTL, ATL, TSB (экспоненциальное сглаживание)
// ============================================================

const CTL_TIME_CONSTANT = 42; // дней — "хроническая" (фитнес)
const ATL_TIME_CONSTANT = 7; // дней — "острая" (утомление)

/** Условная нагрузка тренировки (аналог TSS) методом session-RPE: длительность × RPE. */
export function trainingLoad(workout: Workout): number {
  return workout.duration * workout.rpe;
}

/**
 * Рассчитывает динамику CTL/ATL/TSB по дням на основе истории тренировок.
 * CTL и ATL сглаживаются экспоненциально с постоянными времени 42 и 7 дней
 * (стандартная модель Banister/TrainingPeaks). TSB = CTL - ATL показывает
 * готовность спортсмена: положительное значение — "свежесть", отрицательное — усталость.
 */
export function calculateLoadSeries(workouts: Workout[]): LoadPoint[] {
  const completed = workouts.filter((w) => w.completed);
  if (completed.length === 0) return [];

  const loadByDay = new Map<string, number>();
  for (const w of completed) {
    const key = new Date(w.date).toDateString();
    loadByDay.set(key, (loadByDay.get(key) ?? 0) + trainingLoad(w));
  }

  const sortedDates = Array.from(loadByDay.keys())
    .map((k) => new Date(k))
    .sort((a, b) => a.getTime() - b.getTime());

  const firstDay = sortedDates[0];
  const lastDay = sortedDates[sortedDates.length - 1];
  if (!firstDay || !lastDay) return [];

  const ctlAlpha = 1 - Math.exp(-1 / CTL_TIME_CONSTANT);
  const atlAlpha = 1 - Math.exp(-1 / ATL_TIME_CONSTANT);

  const series: LoadPoint[] = [];
  let ctl = 0;
  let atl = 0;

  const cursor = new Date(firstDay);
  while (cursor.getTime() <= lastDay.getTime()) {
    const dayLoad = loadByDay.get(cursor.toDateString()) ?? 0;
    ctl = ctl + (dayLoad - ctl) * ctlAlpha;
    atl = atl + (dayLoad - atl) * atlAlpha;
    series.push({
      date: new Date(cursor),
      ctl: Math.round(ctl * 10) / 10,
      atl: Math.round(atl * 10) / 10,
      tsb: Math.round((ctl - atl) * 10) / 10,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return series;
}

// ============================================================
// Конвертация темпа
// ============================================================

/** Темп (мин/км) → скорость (км/ч). */
export function paceToSpeed(paceMinPerKm: number): number {
  if (paceMinPerKm <= 0) return 0;
  return 60 / paceMinPerKm;
}

/** Скорость (км/ч) → темп (мин/км). */
export function speedToPace(speedKmh: number): number {
  if (speedKmh <= 0) return 0;
  return 60 / speedKmh;
}

/** Форматирует темп в минутах (12.5) как "12:30". */
export function formatPace(paceMinPerKm: number): string {
  const minutes = Math.floor(paceMinPerKm);
  const seconds = Math.round((paceMinPerKm - minutes) * 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

// ============================================================
// Калории по MET (метаболический эквивалент)
// ============================================================

// Примерные значения MET по дисциплине и зоне интенсивности (1-5)
const MET_TABLE: Record<Discipline, Record<IntensityZone, number>> = {
  swim: { 1: 5, 2: 6.5, 3: 8, 4: 9.8, 5: 11 },
  bike: { 1: 4, 2: 6, 3: 8, 4: 10, 5: 12.5 },
  run: { 1: 6, 2: 8, 3: 10, 4: 12.5, 5: 15 },
};

/**
 * Калории = MET × вес(кг) × время(ч).
 * Стандартная формула метаболического эквивалента.
 */
export function calculateCalories(
  discipline: Discipline,
  intensityZone: IntensityZone,
  durationMinutes: number,
  weightKg: number
): number {
  const met = MET_TABLE[discipline][intensityZone];
  const hours = durationMinutes / 60;
  return Math.round(met * weightKg * hours);
}

// ============================================================
// Стрик / инактивность
// ============================================================

/** Количество полных дней с последней завершённой тренировки. */
export function daysSinceLastWorkout(workouts: Workout[]): number | null {
  const completed = workouts.filter((w) => w.completed);
  if (completed.length === 0) return null;
  const last = completed.reduce((latest, w) => (w.date > latest ? w.date : latest), completed[0]!.date);
  const diffMs = Date.now() - last.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/** Процент выполнения плана на неделю: доля завершённых тренировок от запланированных. */
export function calculateWeeklyCompletion(workouts: Workout[], anchorDate: Date = new Date()): number {
  const weekStart = startOfWeek(anchorDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekWorkouts = workouts.filter((w) => w.date >= weekStart && w.date < weekEnd);
  if (weekWorkouts.length === 0) return 0;
  const done = weekWorkouts.filter((w) => w.completed).length;
  return Math.round((done / weekWorkouts.length) * 100);
}
