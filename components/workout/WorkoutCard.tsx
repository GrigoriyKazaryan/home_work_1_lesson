import React from "react";
import { Pressable, Text, View } from "react-native";
import type { Workout } from "../../types";
import { Card } from "../ui/Card";

interface WorkoutCardProps {
  workout: Workout;
  onPress: () => void;
  onLongPress?: () => void;
  onToggleCompleted?: () => void;
}

const DISCIPLINE_META: Record<Workout["discipline"], { label: string; emoji: string; className: string }> = {
  swim: { label: "Плавание", emoji: "🏊‍♂️", className: "bg-swim" },
  bike: { label: "Вело", emoji: "🚴‍♂️", className: "bg-bike" },
  run: { label: "Бег", emoji: "🏃‍♂️", className: "bg-run" },
};

export function WorkoutCard({ workout, onPress, onLongPress, onToggleCompleted }: WorkoutCardProps) {
  const meta = DISCIPLINE_META[workout.discipline];
  const dateLabel = workout.date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress}>
      <Card className="mb-3 flex-row items-center">
        <View className={`w-12 h-12 rounded-full items-center justify-center mr-3 ${meta.className}`}>
          <Text className="text-xl">{meta.emoji}</Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-center justify-between">
            <Text className="font-semibold text-base text-gray-900 dark:text-gray-100">{meta.label}</Text>
            <Text className="text-xs text-gray-500 dark:text-gray-400">{dateLabel}</Text>
          </View>
          <Text className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {workout.distance} км · {workout.duration} мин · зона {workout.intensityZone} · RPE {workout.rpe}
          </Text>
          {workout.notes ? (
            <Text numberOfLines={1} className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              {workout.notes}
            </Text>
          ) : null}
        </View>
        {onToggleCompleted ? (
          <Pressable
            onPress={onToggleCompleted}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: workout.completed }}
            className={`w-6 h-6 rounded-full ml-2 items-center justify-center border-2 ${
              workout.completed ? "bg-accent-light dark:bg-accent-dark border-transparent" : "border-gray-300 dark:border-gray-600"
            }`}
          >
            {workout.completed ? <Text className="text-white text-xs">✓</Text> : null}
          </Pressable>
        ) : null}
      </Card>
    </Pressable>
  );
}
