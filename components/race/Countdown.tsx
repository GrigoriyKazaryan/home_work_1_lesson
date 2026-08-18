import React from "react";
import { Text, View } from "react-native";

interface CountdownProps {
  targetDate: Date;
  size?: "small" | "large";
}

export function Countdown({ targetDate, size = "large" }: CountdownProps) {
  const diffMs = targetDate.getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  const isPast = diffMs < 0;
  const label = isPast ? "Гонка прошла" : days === 0 ? "Гонка сегодня!" : `${days} ${dayWord(days)} до старта`;

  if (size === "small") {
    return (
      <View className="items-end">
        <Text className="text-2xl font-bold text-accent-light dark:text-accent-dark">
          {isPast ? "🏁" : days}
        </Text>
        <Text className="text-xs text-gray-500 dark:text-gray-400">{isPast ? "финиш" : dayWord(days)}</Text>
      </View>
    );
  }

  return (
    <View className="items-center py-4">
      <Text className="text-5xl font-bold text-accent-light dark:text-accent-dark">
        {isPast ? "🏁" : days}
      </Text>
      <Text className="text-base text-gray-600 dark:text-gray-300 mt-1">{label}</Text>
    </View>
  );
}

function dayWord(days: number): string {
  const abs = Math.abs(days);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "дня";
  return "дней";
}
