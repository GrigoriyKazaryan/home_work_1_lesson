import React, { useMemo, useState } from "react";
import { Alert, ScrollView, Text, View, Pressable } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useRaceStore } from "../../store/raceStore";
import { useWorkoutStore } from "../../store/workoutStore";
import { usePlanStore } from "../../store/planStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Countdown } from "../../components/race/Countdown";
import { WorkoutCard } from "../../components/workout/WorkoutCard";
import { forecastFinishTime } from "../../utils/calculations";
import type { RaceDistance } from "../../types";

const RACE_SPLIT_KM: Record<RaceDistance, { swim: number; bike: number; run: number }> = {
  Sprint: { swim: 0.75, bike: 20, run: 5 },
  Olympic: { swim: 1.5, bike: 40, run: 10 },
  "70.3": { swim: 1.9, bike: 90, run: 21.1 },
  Full: { swim: 3.8, bike: 180, run: 42.2 },
  Custom: { swim: 1.5, bike: 40, run: 10 },
};

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);
  return `${hours}ч ${minutes}мин`;
}

export default function RaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const race = useRaceStore((s) => s.races.find((r) => r.id === id));
  const deleteRace = useRaceStore((s) => s.deleteRace);
  const workouts = useWorkoutStore((s) => s.workouts);
  const plan = usePlanStore((s) => (id ? s.getByRace(id) : undefined));

  const [showAllWorkouts, setShowAllWorkouts] = useState(false);

  const raceWorkouts = useMemo(() => workouts.filter((w) => w.raceId === id), [workouts, id]);

  const prepProgress = useMemo(() => {
    if (plan) {
      const now = Date.now();
      const pastWeeks = plan.weeks.filter((w) => w.endDate.getTime() < now);
      return plan.weeks.length ? Math.round((pastWeeks.length / plan.weeks.length) * 100) : 0;
    }
    if (raceWorkouts.length === 0) return 0;
    const done = raceWorkouts.filter((w) => w.completed).length;
    return Math.round((done / raceWorkouts.length) * 100);
  }, [plan, raceWorkouts]);

  const forecast = useMemo(() => {
    if (!race) return null;
    const split =
      race.distance === "Custom" && race.customDistance
        ? {
            swim: (RACE_SPLIT_KM.Olympic.swim * race.customDistance) / 51.5,
            bike: (RACE_SPLIT_KM.Olympic.bike * race.customDistance) / 51.5,
            run: (RACE_SPLIT_KM.Olympic.run * race.customDistance) / 51.5,
          }
        : RACE_SPLIT_KM[race.distance];

    const swimMin = forecastFinishTime(workouts, "swim", split.swim);
    const bikeMin = forecastFinishTime(workouts, "bike", split.bike);
    const runMin = forecastFinishTime(workouts, "run", split.run);

    if (swimMin === null && bikeMin === null && runMin === null) return null;
    const total = (swimMin ?? 0) + (bikeMin ?? 0) + (runMin ?? 0);
    return { swimMin, bikeMin, runMin, total };
  }, [race, workouts]);

  if (!race) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-light dark:bg-surface-dark">
        <Text className="text-gray-500 dark:text-gray-400">Гонка не найдена</Text>
      </View>
    );
  }

  const visibleWorkouts = showAllWorkouts ? raceWorkouts : raceWorkouts.slice(0, 3);

  const handleDelete = () => {
    Alert.alert("Удалить гонку?", "Связанные тренировки останутся, но потеряют привязку.", [
      { text: "Отмена", style: "cancel" },
      {
        text: "Удалить",
        style: "destructive",
        onPress: () => {
          deleteRace(race.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <Stack.Screen options={{ title: race.name }} />

      <Card className="mb-4 items-center">
        <Text className="text-xl font-bold text-gray-900 dark:text-gray-100">{race.name}</Text>
        <Text className="text-gray-500 dark:text-gray-400 mt-1">
          {race.date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
          {race.distance === "Custom" ? `${race.customDistance ?? "?"} км` : race.distance}
        </Text>
        {race.location ? <Text className="text-gray-400 dark:text-gray-500 mt-1">📍 {race.location}</Text> : null}
        <Countdown targetDate={race.date} />
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">Прогресс подготовки</Text>
        <View className="h-3 rounded-full bg-gray-100 dark:bg-[#2A2A2A] overflow-hidden mb-1">
          <View className="h-3 rounded-full bg-accent-light dark:bg-accent-dark" style={{ width: `${prepProgress}%` }} />
        </View>
        <Text className="text-xs text-gray-500 dark:text-gray-400">{prepProgress}% готовности</Text>
        {!plan && (
          <Pressable onPress={() => router.push("/(tabs)/plan")} className="mt-2">
            <Text className="text-accent-light dark:text-accent-dark text-sm">Сгенерировать план подготовки →</Text>
          </Pressable>
        )}
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">Прогноз финишного времени</Text>
        {forecast ? (
          <View>
            <Text className="text-2xl font-bold text-accent-light dark:text-accent-dark mb-2">
              {formatMinutes(forecast.total)}
            </Text>
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              🏊‍♂️ {forecast.swimMin ? formatMinutes(forecast.swimMin) : "нет данных"} · 🚴‍♂️{" "}
              {forecast.bikeMin ? formatMinutes(forecast.bikeMin) : "нет данных"} · 🏃‍♂️{" "}
              {forecast.runMin ? formatMinutes(forecast.runMin) : "нет данных"}
            </Text>
          </View>
        ) : (
          <Text className="text-gray-500 dark:text-gray-400 text-sm">
            Добавьте завершённые тренировки по каждой дисциплине, чтобы увидеть прогноз.
          </Text>
        )}
      </Card>

      {raceWorkouts.length > 0 && (
        <Card className="mb-4">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Связанные тренировки ({raceWorkouts.length})
          </Text>
          {visibleWorkouts.map((w) => (
            <WorkoutCard key={w.id} workout={w} onPress={() => router.push(`/workout/${w.id}`)} />
          ))}
          {raceWorkouts.length > 3 && (
            <Pressable onPress={() => setShowAllWorkouts((v) => !v)}>
              <Text className="text-accent-light dark:text-accent-dark text-sm text-center">
                {showAllWorkouts ? "Свернуть" : "Показать все"}
              </Text>
            </Pressable>
          )}
        </Card>
      )}

      {race.notes ? (
        <Card className="mb-4">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">Примечания</Text>
          <Text className="text-gray-600 dark:text-gray-300">{race.notes}</Text>
        </Card>
      ) : null}

      <Button label="Удалить гонку" variant="danger" onPress={handleDelete} fullWidth className="mb-10" />
    </ScrollView>
  );
}
