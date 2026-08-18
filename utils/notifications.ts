import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import type { Race, Workout } from "../types";
import { daysSinceLastWorkout } from "./calculations";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const NOTIFICATION_IDS = {
  daily: "daily-reminder",
  inactivity: "inactivity-reminder",
  workoutPrefix: "workout-reminder-",
  racePrefix: "race-countdown-",
};

/** Запрашивает разрешение на уведомления (обязательно на реальном устройстве). */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (!Device.isDevice) {
    // На симуляторе push/локальные уведомления могут работать ограниченно
    return true;
  }
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Triathlon Coach",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  return finalStatus === "granted";
}

// ============================================================
// Ежедневное напоминание
// ============================================================

export async function scheduleDailyReminder(time: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.daily).catch(() => {});
  const [hourStr, minuteStr] = time.split(":");
  const hour = Number(hourStr) || 7;
  const minute = Number(minuteStr) || 0;

  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_IDS.daily,
    content: {
      title: "Время тренировки 🏊‍♂️🚴‍♂️🏃‍♂️",
      body: "Не забудь сегодня выполнить запланированную тренировку!",
    },
    trigger: { hour, minute, repeats: true },
  });
}

export async function cancelDailyReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.daily).catch(() => {});
}

// ============================================================
// Напоминание за 1 час до тренировки
// ============================================================

function workoutNotificationId(workoutId: string): string {
  return `${NOTIFICATION_IDS.workoutPrefix}${workoutId}`;
}

export async function scheduleWorkoutReminder(workout: Workout): Promise<void> {
  const id = workoutNotificationId(workout.id);
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});

  const triggerDate = new Date(workout.date.getTime() - 60 * 60 * 1000);
  if (triggerDate.getTime() <= Date.now()) return; // тренировка уже скоро или в прошлом

  const disciplineLabel = { swim: "Плавание", bike: "Вело", run: "Бег" }[workout.discipline];

  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: "Тренировка через час ⏰",
      body: `${disciplineLabel}: ${workout.duration} мин запланировано на сегодня`,
    },
    trigger: { date: triggerDate },
  });
}

export async function cancelWorkoutReminder(workoutId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(workoutNotificationId(workoutId)).catch(() => {});
}

// ============================================================
// Мотивация при неактивности ("не тренировался N дней")
// ============================================================

/** Проверяет число дней без тренировок и, если >= 3, немедленно показывает мотивационное уведомление. */
export async function checkInactivityAndNotify(workouts: Workout[]): Promise<void> {
  const days = daysSinceLastWorkout(workouts);
  if (days === null || days < 3) return;

  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_IDS.inactivity).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_IDS.inactivity,
    content: {
      title: "Пора вернуться к тренировкам! 💪",
      body: `Ты не тренировался ${days} ${daysLabel(days)}. Запланируй тренировку прямо сейчас.`,
    },
    trigger: { seconds: 2, repeats: false },
  });
}

function daysLabel(days: number): string {
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "дня";
  return "дней";
}

// ============================================================
// Обратный отсчёт до гонки (за 7, 3 и 1 день)
// ============================================================

const RACE_COUNTDOWN_DAYS = [7, 3, 1];

function raceNotificationId(raceId: string, daysBefore: number): string {
  return `${NOTIFICATION_IDS.racePrefix}${raceId}-${daysBefore}`;
}

export async function scheduleRaceCountdownNotifications(race: Race): Promise<void> {
  for (const daysBefore of RACE_COUNTDOWN_DAYS) {
    const id = raceNotificationId(race.id, daysBefore);
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});

    const triggerDate = new Date(race.date);
    triggerDate.setDate(triggerDate.getDate() - daysBefore);
    triggerDate.setHours(9, 0, 0, 0);

    if (triggerDate.getTime() <= Date.now()) continue;

    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title: `${race.name} — через ${daysBefore} ${daysLabel(daysBefore)}! 🏁`,
        body: "Проверь план подготовки и снаряжение перед стартом.",
      },
      trigger: { date: triggerDate },
    });
  }
}

export async function cancelRaceCountdownNotifications(raceId: string): Promise<void> {
  for (const daysBefore of RACE_COUNTDOWN_DAYS) {
    await Notifications.cancelScheduledNotificationAsync(raceNotificationId(raceId, daysBefore)).catch(() => {});
  }
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
