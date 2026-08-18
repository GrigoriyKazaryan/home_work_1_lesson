import { useEffect } from "react";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import { useSettingsStore } from "../store/settingsStore";

export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
}

const LIGHT_COLORS: ThemeColors = {
  background: "#FFFFFF",
  card: "#F5F7FA",
  text: "#111827",
  muted: "#6B7280",
  accent: "#1565C0",
  border: "#E5E7EB",
};

const DARK_COLORS: ThemeColors = {
  background: "#121212",
  card: "#1E1E1E",
  text: "#E5E7EB",
  muted: "#9CA3AF",
  accent: "#4FC3F7",
  border: "#2A2A2A",
};

/**
 * Синхронизирует выбор темы из настроек (light/dark/system) с NativeWind
 * и возвращает актуальную палитру цветов для использования вне className (графики, native-компоненты).
 */
export function useAppTheme() {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const { colorScheme, setColorScheme } = useNativeWindColorScheme();

  useEffect(() => {
    setColorScheme(themeMode);
  }, [themeMode, setColorScheme]);

  const resolved = colorScheme === "dark" ? "dark" : "light";
  const colors = resolved === "dark" ? DARK_COLORS : LIGHT_COLORS;

  return { themeMode, resolvedTheme: resolved as "light" | "dark", colors };
}
