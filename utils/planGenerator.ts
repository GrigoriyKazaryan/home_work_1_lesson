import type { ExperienceLevel, PlanWeek, Race, RaceDistance, TrainingPhase, TrainingPlan } from "../types";
import { startOfWeek } from "./calculations";

// Опорная дистанция в км для каждого типа гонки (сумма плавание+вело+бег)
const RACE_DISTANCE_KM: Record<RaceDistance, number> = {
  Sprint: 25.75, // 0.75 + 20 + 5
  Olympic: 51.5, // 1.5 + 40 + 10
  "70.3": 113,
  Full: 226,
  Custom: 51.5,
};

// Базовый недельный объём (часы) на пике сборки (фаза build) по уровню подготовки
const BASE_HOURS_BY_LEVEL: Record<ExperienceLevel, { swim: number; bike: number; run: number }> = {
  beginner: { swim: 1.25, bike: 2.5, run: 1.75 },
  intermediate: { swim: 2.25, bike: 4.5, run: 3.25 },
  advanced: { swim: 3.5, bike: 7.5, run: 5 },
};

// Множитель объёма по фазе тренировочного цикла
const PHASE_MULTIPLIER: Record<TrainingPhase, number> = {
  base: 0.7,
  build: 0.95,
  peak: 1.0,
  taper: 0.5,
};

const KEY_WORKOUTS: Record<TrainingPhase, string[]> = {
  base: [
    "Плавание: техника + аэробная база (зона 2)",
    "Вело: длинная спокойная поездка (зона 2)",
    "Бег: лёгкий кросс + ОФП",
  ],
  build: [
    "Плавание: интервалы 10×100м на пороге",
    "Вело: интервалы FTP 4×8 мин",
    "Бег: темповый бег + ускорения",
    "Брик-тренировка: вело + бег сразу после",
  ],
  peak: [
    "Плавание: гоночный темп на дистанции",
    "Вело: интервалы в соревновательном темпе",
    "Бег: длительный бег в целевом темпе гонки",
    "Брик-тренировка на гоночной интенсивности",
  ],
  taper: [
    "Короткие открывающие интервалы во всех дисциплинах",
    "Лёгкие технические сессии, минимум объёма",
    "Полный отдых за 1-2 дня до старта",
  ],
};

function determinePhase(weeksRemaining: number): TrainingPhase {
  if (weeksRemaining > 8) return "base";
  if (weeksRemaining > 4) return "build";
  if (weeksRemaining > 2) return "peak";
  return "taper";
}

function distanceMultiplier(race: Race): number {
  const distanceKm =
    race.distance === "Custom" && race.customDistance
      ? race.customDistance
      : RACE_DISTANCE_KM[race.distance];
  const multiplier = distanceKm / RACE_DISTANCE_KM.Olympic;
  return Math.min(2.2, Math.max(0.55, multiplier));
}

/**
 * Генерирует понедельный план подготовки к гонке.
 * Фазы определяются по числу недель, оставшихся до старта:
 * база (>8 недель) → интенсивность (8-4) → пик (4-2) → тапер (<=2).
 * Объём каждой недели = базовый объём по уровню × множитель фазы × множитель дистанции гонки,
 * с дополнительным линейным затуханием на последней неделе тапера.
 */
export function generateTrainingPlan(
  race: Race,
  level: ExperienceLevel,
  fromDate: Date = new Date()
): TrainingPlan {
  const raceWeekStart = startOfWeek(race.date);
  const firstWeekStart = startOfWeek(fromDate);

  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const totalWeeks = Math.max(
    1,
    Math.round((raceWeekStart.getTime() - firstWeekStart.getTime()) / msPerWeek) + 1
  );

  const baseHours = BASE_HOURS_BY_LEVEL[level];
  const raceMultiplier = distanceMultiplier(race);

  const weeks: PlanWeek[] = [];

  for (let i = 0; i < totalWeeks; i++) {
    const weekStart = new Date(firstWeekStart);
    weekStart.setDate(weekStart.getDate() + i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const weeksRemaining = totalWeeks - i - 1; // сколько недель осталось после текущей
    const phase = determinePhase(weeksRemaining);

    let multiplier = PHASE_MULTIPLIER[phase] * raceMultiplier;
    // Гоночная неделя (последняя неделя тапера) — минимальный объём
    if (weeksRemaining === 0) multiplier *= 0.4;

    const swimHours = Math.round(baseHours.swim * multiplier * 10) / 10;
    const bikeHours = Math.round(baseHours.bike * multiplier * 10) / 10;
    const runHours = Math.round(baseHours.run * multiplier * 10) / 10;

    weeks.push({
      weekNumber: i + 1,
      phase,
      swimHours,
      bikeHours,
      runHours,
      keyWorkouts: KEY_WORKOUTS[phase],
      startDate: weekStart,
      endDate: weekEnd,
    });
  }

  return {
    id: `plan_${race.id}_${Date.now()}`,
    raceId: race.id,
    level,
    weeks,
    totalWeeks,
    createdAt: new Date(),
  };
}
