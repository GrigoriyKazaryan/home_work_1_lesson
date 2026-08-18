import { MMKV } from "react-native-mmkv";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { StateStorage } from "zustand/middleware";

// Основное хранилище — MMKV (синхронное, быстрое).
export const mmkv = new MMKV({ id: "triathlon-coach-storage" });

/**
 * Адаптер StateStorage для zustand/persist.
 * Читает/пишет синхронно через MMKV, а каждую запись дублирует
 * в AsyncStorage асинхронно как резервную копию на случай повреждения MMKV.
 */
export const mmkvStorage: StateStorage = {
  getItem: (name) => {
    const value = mmkv.getString(name);
    if (value !== undefined) return value;
    // Резервный путь: значения в MMKV нет — пробуем восстановить из AsyncStorage.
    return AsyncStorage.getItem(name);
  },
  setItem: (name, value) => {
    mmkv.set(name, value);
    AsyncStorage.setItem(name, value).catch(() => {
      // Резервная копия не критична для работы приложения — тихо игнорируем сбой.
    });
  },
  removeItem: (name) => {
    mmkv.delete(name);
    AsyncStorage.removeItem(name).catch(() => {});
  },
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** Reviver для JSON.parse: превращает ISO-строки дат обратно в объекты Date. */
export function dateReviver(_key: string, value: unknown): unknown {
  if (typeof value === "string" && ISO_DATE_RE.test(value)) {
    return new Date(value);
  }
  return value;
}

/** Восстанавливает ключ из AsyncStorage в MMKV, если основное хранилище пусто. */
export async function restoreFromBackup(name: string): Promise<void> {
  try {
    if (mmkv.getString(name) !== undefined) return;
    const backup = await AsyncStorage.getItem(name);
    if (backup) mmkv.set(name, backup);
  } catch {
    // Резервное восстановление лучше пропустить, чем упасть при старте приложения.
  }
}
