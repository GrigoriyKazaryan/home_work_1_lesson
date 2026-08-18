import React from "react";
import { Pressable, Text, View } from "react-native";
import type { ThemeMode } from "../../types";
import { useSettingsStore } from "../../store/settingsStore";

const OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: "light", label: "Светлая" },
  { mode: "dark", label: "Тёмная" },
  { mode: "system", label: "Системная" },
];

export function ThemeToggle() {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);

  return (
    <View className="flex-row bg-gray-100 dark:bg-[#1E1E1E] rounded-xl p-1">
      {OPTIONS.map((opt) => {
        const active = themeMode === opt.mode;
        return (
          <Pressable
            key={opt.mode}
            onPress={() => setThemeMode(opt.mode)}
            accessibilityRole="button"
            accessibilityLabel={`Тема: ${opt.label}`}
            className={`flex-1 py-2 rounded-lg items-center ${
              active ? "bg-accent-light dark:bg-accent-dark" : ""
            }`}
          >
            <Text className={active ? "text-white font-semibold" : "text-gray-600 dark:text-gray-300"}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
