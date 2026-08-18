import React from "react";
import { Pressable, Text, View } from "react-native";
import type { Discipline } from "../../types";

export type DisciplineFilter = Discipline | "all";
export type SortBy = "date" | "intensity";

interface WorkoutFiltersProps {
  filter: DisciplineFilter;
  onFilterChange: (filter: DisciplineFilter) => void;
  sortBy: SortBy;
  onSortByChange: (sort: SortBy) => void;
}

const FILTERS: { value: DisciplineFilter; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "swim", label: "🏊‍♂️ Плавание" },
  { value: "bike", label: "🚴‍♂️ Вело" },
  { value: "run", label: "🏃‍♂️ Бег" },
];

export function WorkoutFilters({ filter, onFilterChange, sortBy, onSortByChange }: WorkoutFiltersProps) {
  return (
    <View className="mb-3">
      <View className="flex-row flex-wrap gap-2 mb-3">
        {FILTERS.map((f) => {
          const active = filter === f.value;
          return (
            <Pressable
              key={f.value}
              onPress={() => onFilterChange(f.value)}
              className={`px-3 py-2 rounded-full border ${
                active
                  ? "bg-accent-light dark:bg-accent-dark border-transparent"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <Text className={active ? "text-white text-sm" : "text-gray-700 dark:text-gray-300 text-sm"}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View className="flex-row items-center">
        <Text className="text-sm text-gray-500 dark:text-gray-400 mr-2">Сортировка:</Text>
        <Pressable onPress={() => onSortByChange("date")} className="mr-3">
          <Text
            className={
              sortBy === "date"
                ? "text-accent-light dark:text-accent-dark font-semibold text-sm"
                : "text-gray-500 dark:text-gray-400 text-sm"
            }
          >
            по дате
          </Text>
        </Pressable>
        <Pressable onPress={() => onSortByChange("intensity")}>
          <Text
            className={
              sortBy === "intensity"
                ? "text-accent-light dark:text-accent-dark font-semibold text-sm"
                : "text-gray-500 dark:text-gray-400 text-sm"
            }
          >
            по интенсивности
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
