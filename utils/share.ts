import { Linking, Alert, Platform } from "react-native";
import * as Sharing from "expo-sharing";
import * as MediaLibrary from "expo-media-library";
import { captureRef } from "react-native-view-shot";
import type { RefObject } from "react";
import type { WeeklyVolume, Workout } from "../types";

/** Делает скриншот произвольного View (например, экрана Analytics) и возвращает локальный URI картинки. */
export async function captureViewAsImage(viewRef: RefObject<any>): Promise<string | null> {
  try {
    if (!viewRef.current) return null;
    const uri = await captureRef(viewRef, { format: "png", quality: 1 });
    return uri;
  } catch (error) {
    Alert.alert("Ошибка", "Не удалось создать скриншот.");
    return null;
  }
}

/** Открывает системное меню шеринга (WhatsApp, Telegram, Instagram и др. появятся, если установлены). */
export async function shareImage(uri: string, dialogTitle = "Поделиться результатом"): Promise<void> {
  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert("Шеринг недоступен", "На этом устройстве нет доступных приложений для шеринга.");
      return;
    }
    await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle });
  } catch (error) {
    Alert.alert("Ошибка", "Не удалось поделиться изображением.");
  }
}

/** Сохраняет изображение в галерею устройства (требует разрешения media library). */
export async function saveImageToGallery(uri: string): Promise<boolean> {
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Нет доступа", "Разрешите доступ к галерее в настройках, чтобы сохранять изображения.");
      return false;
    }
    await MediaLibrary.saveToLibraryAsync(uri);
    return true;
  } catch (error) {
    Alert.alert("Ошибка", "Не удалось сохранить изображение в галерею.");
    return false;
  }
}

/** Пробует открыть Instagram Stories с готовым изображением (iOS-схема instagram-stories://share). */
export async function shareToInstagramStory(uri: string): Promise<void> {
  try {
    const canOpen = await Linking.canOpenURL("instagram-stories://share");
    if (!canOpen) {
      Alert.alert("Instagram не найден", "Приложение Instagram не установлено. Используем общее меню шеринга.");
      await shareImage(uri);
      return;
    }
    if (Platform.OS === "ios") {
      await Linking.openURL(`instagram-stories://share?backgroundImage=${encodeURIComponent(uri)}`);
    } else {
      await shareImage(uri);
    }
  } catch (error) {
    await shareImage(uri);
  }
}

/** Открывает Telegram с готовым текстом (при наличии изображения используется общее меню шеринга). */
export async function shareToTelegram(text: string, imageUri?: string): Promise<void> {
  if (imageUri) {
    await shareImage(imageUri);
    return;
  }
  const url = `tg://msg?text=${encodeURIComponent(text)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  } else {
    Alert.alert("Telegram не найден", "Приложение Telegram не установлено.");
  }
}

/** Открывает WhatsApp с готовым текстом. */
export async function shareToWhatsApp(text: string): Promise<void> {
  const url = `whatsapp://send?text=${encodeURIComponent(text)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  } else {
    Alert.alert("WhatsApp не найден", "Приложение WhatsApp не установлено.");
  }
}

// ============================================================
// Текстовые пресеты для соцсетей
// ============================================================

const DISCIPLINE_EMOJI: Record<string, string> = { swim: "🏊‍♂️", bike: "🚴‍♂️", run: "🏃‍♂️" };

export function buildWeeklyShareCaption(volume: WeeklyVolume): string {
  const totalKm = volume.swimKm + volume.bikeKm + volume.runKm;
  return `🏊‍♂️🚴‍♂️🏃‍♂️ Мой прогресс за неделю: ${totalKm.toFixed(1)} км, ${volume.totalHours.toFixed(1)} часов тренировок! #триатлон #triathlon`;
}

export function buildWorkoutShareCaption(workout: Workout): string {
  const emoji = DISCIPLINE_EMOJI[workout.discipline] ?? "🏅";
  const disciplineLabel = { swim: "Плавание", bike: "Вело", run: "Бег" }[workout.discipline];
  return `${emoji} ${disciplineLabel}: ${workout.distance.toFixed(1)} км за ${workout.duration} мин (RPE ${workout.rpe}/10) #триатлон #triathlon`;
}
