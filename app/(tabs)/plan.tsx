import React, { useMemo, useState } from "react";
import { ScrollView, Text, View, Pressable } from "react-native";
import { useRaceStore } from "../../store/raceStore";
import { usePlanStore } from "../../store/planStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { exportPlanToPDF } from "../../utils/export";
import type { ExperienceLevel } from "../../types";

const LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: "beginner", label: "Новичок" },
  { value: "intermediate", label: "Средний" },
  { value: "advanced", label: "Продвинутый" },
];

const PHASE_LABELS: Record<string, string> = { base: "База", build: "Интенсивность", peak: "Пик", taper: "Тапер" };
const PHASE_COLORS: Record<string, string> = {
  base: "bg-swim",
  build: "bg-bike",
  peak: "bg-danger",
  taper: "bg-run",
};

export default function PlanScreen() {
  const races = useRaceStore((s) => s.races);
  const generatePlan = usePlanStore((s) => s.generatePlan);
  const getByRace = usePlanStore((s) => s.getByRace);

  const upcomingRaces = useMemo(
    () => [...races].filter((r) => r.date.getTime() >= Date.now()).sort((a, b) => a.date.getTime() - b.date.getTime()),
    [races]
  );

  const [selectedRaceId, setSelectedRaceId] = useState<string | undefined>(upcomingRaces[0]?.id);
  const [level, setLevel] = useState<ExperienceLevel>("intermediate");

  const selectedRace = races.find((r) => r.id === selectedRaceId);
  const plan = selectedRaceId ? getByRace(selectedRaceId) : undefined;

  const handleGenerate = () => {
    if (!selectedRace) return;
    generatePlan(selectedRace, level);
  };

  if (upcomingRaces.length === 0) {
    return (
      <View className="flex-1 bg-surface-light dark:bg-surface-dark items-center justify-center px-6">
        <Text className="text-center text-gray-500 dark:text-gray-400">
          Сначала добавьте предстоящую гонку на вкладке «Гонки», чтобы сгенерировать план подготовки.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <Text className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">Генератор плана</Text>

      <Card className="mb-4">
        <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Целевая гонка</Text>
        <View className="gap-2">
          {upcomingRaces.map((race) => (
            <Pressable
              key={race.id}
              onPress={() => setSelectedRaceId(race.id)}
              className={`px-3 py-2 rounded-xl border ${
                selectedRaceId === race.id
                  ? "bg-accent-light dark:bg-accent-dark border-transparent"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <Text className={selectedRaceId === race.id ? "text-white" : "text-gray-700 dark:text-gray-300"}>
                {race.name} · {race.date.toLocaleDateString("ru-RU")}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-sm font-medium mb-2 mt-4 text-gray-700 dark:text-gray-300">Уровень подготовки</Text>
        <View className="flex-row gap-2">
          {LEVELS.map((l) => (
            <Pressable
              key={l.value}
              onPress={() => setLevel(l.value)}
              className={`flex-1 py-2 rounded-xl items-center border ${
                level === l.value
                  ? "bg-accent-light dark:bg-accent-dark border-transparent"
                  : "border-gray-300 dark:border-gray-700"
              }`}
            >
              <Text className={level === l.value ? "text-white" : "text-gray-700 dark:text-gray-300"}>{l.label}</Text>
            </Pressable>
          ))}
        </View>

        <Button label="Сгенерировать план" onPress={handleGenerate} fullWidth className="mt-4" />
      </Card>

      {plan && selectedRace && (
        <Card className="mb-10">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-base font-semibold text-gray-900 dark:text-gray-100">
              План: {plan.totalWeeks} недель
            </Text>
            <Pressable onPress={() => exportPlanToPDF(plan, selectedRace)}>
              <Text className="text-accent-light dark:text-accent-dark font-medium">Экспорт PDF</Text>
            </Pressable>
          </View>

          <View className="flex-row border-b border-gray-200 dark:border-gray-700 pb-2 mb-1">
            <Text className="w-10 text-xs font-semibold text-gray-500 dark:text-gray-400">#</Text>
            <Text className="flex-1 text-xs font-semibold text-gray-500 dark:text-gray-400">Фаза</Text>
            <Text className="w-14 text-xs font-semibold text-gray-500 dark:text-gray-400 text-right">Плав</Text>
            <Text className="w-14 text-xs font-semibold text-gray-500 dark:text-gray-400 text-right">Вело</Text>
            <Text className="w-14 text-xs font-semibold text-gray-500 dark:text-gray-400 text-right">Бег</Text>
          </View>

          {plan.weeks.map((week) => (
            <View key={week.weekNumber} className="py-2 border-b border-gray-100 dark:border-gray-800">
              <View className="flex-row items-center">
                <Text className="w-10 text-sm text-gray-700 dark:text-gray-300">{week.weekNumber}</Text>
                <View className="flex-1 flex-row items-center gap-1">
                  <View className={`w-2 h-2 rounded-full ${PHASE_COLORS[week.phase]}`} />
                  <Text className="text-sm text-gray-700 dark:text-gray-300">{PHASE_LABELS[week.phase]}</Text>
                </View>
                <Text className="w-14 text-sm text-gray-700 dark:text-gray-300 text-right">{week.swimHours}ч</Text>
                <Text className="w-14 text-sm text-gray-700 dark:text-gray-300 text-right">{week.bikeHours}ч</Text>
                <Text className="w-14 text-sm text-gray-700 dark:text-gray-300 text-right">{week.runHours}ч</Text>
              </View>
              <Text className="text-xs text-gray-400 dark:text-gray-500 mt-1">{week.keyWorkouts[0]}</Text>
            </View>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}
