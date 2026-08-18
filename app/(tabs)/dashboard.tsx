import React, { useMemo } from "react";
import { ScrollView, Text, View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useWorkoutStore } from "../../store/workoutStore";
import { useRaceStore } from "../../store/raceStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { Countdown } from "../../components/race/Countdown";
import { calculateWeeklyCompletion, startOfWeek } from "../../utils/calculations";

const DAY_LABELS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DISCIPLINE_DOT: Record<string, string> = { swim: "bg-swim", bike: "bg-bike", run: "bg-run" };

export default function DashboardScreen() {
  const router = useRouter();
  const workouts = useWorkoutStore((s) => s.workouts);
  const nextRace = useRaceStore((s) => s.getNextRace());

  const weekDays = useMemo(() => {
    const start = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(start);
      day.setDate(day.getDate() + i);
      const dayWorkouts = workouts.filter((w) => w.date.toDateString() === day.toDateString());
      return { date: day, workouts: dayWorkouts };
    });
  }, [workouts]);

  const completionPct = useMemo(() => calculateWeeklyCompletion(workouts), [workouts]);

  const today = new Date();
  const todaysWorkout = workouts
    .filter((w) => w.date.toDateString() === today.toDateString())
    .sort((a, b) => Number(a.completed) - Number(b.completed))[0];

  return (
    <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Эта неделя</Text>
        <View className="flex-row justify-between">
          {weekDays.map(({ date, workouts: dayWorkouts }) => {
            const isToday = date.toDateString() === today.toDateString();
            return (
              <View key={date.toISOString()} className="items-center">
                <Text
                  className={`text-xs mb-1 ${
                    isToday ? "text-accent-light dark:text-accent-dark font-bold" : "text-gray-400 dark:text-gray-500"
                  }`}
                >
                  {DAY_LABELS[(date.getDay() + 6) % 7]}
                </Text>
                <View
                  className={`w-9 h-9 rounded-full items-center justify-center ${
                    isToday ? "bg-accent-light dark:bg-accent-dark" : "bg-gray-100 dark:bg-[#2A2A2A]"
                  }`}
                >
                  <Text className={isToday ? "text-white" : "text-gray-700 dark:text-gray-300"}>
                    {date.getDate()}
                  </Text>
                </View>
                <View className="flex-row mt-1 gap-0.5">
                  {dayWorkouts.slice(0, 3).map((w, idx) => (
                    <View key={idx} className={`w-1.5 h-1.5 rounded-full ${DISCIPLINE_DOT[w.discipline]}`} />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100">Выполнение плана</Text>
          <Text className="text-accent-light dark:text-accent-dark font-bold">{completionPct}%</Text>
        </View>
        <View className="h-3 rounded-full bg-gray-100 dark:bg-[#2A2A2A] overflow-hidden">
          <View
            className="h-3 rounded-full bg-accent-light dark:bg-accent-dark"
            style={{ width: `${completionPct}%` }}
          />
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">Сегодняшняя тренировка</Text>
        {todaysWorkout ? (
          <View>
            <Text className="text-gray-700 dark:text-gray-300 mb-3">
              {{ swim: "🏊‍♂️ Плавание", bike: "🚴‍♂️ Вело", run: "🏃‍♂️ Бег" }[todaysWorkout.discipline]} ·{" "}
              {todaysWorkout.duration} мин · {todaysWorkout.distance} км
            </Text>
            <Button
              label={todaysWorkout.completed ? "Тренировка выполнена ✓" : "Начать тренировку"}
              onPress={() => router.push(`/workout/${todaysWorkout.id}`)}
              disabled={todaysWorkout.completed}
              fullWidth
            />
          </View>
        ) : (
          <View>
            <Text className="text-gray-500 dark:text-gray-400 mb-3">На сегодня тренировок не запланировано</Text>
            <Button
              label="Добавить тренировку"
              variant="secondary"
              onPress={() => router.push("/(tabs)/training")}
              fullWidth
            />
          </View>
        )}
      </Card>

      {nextRace ? (
        <Pressable onPress={() => router.push(`/race/${nextRace.id}`)}>
          <Card className="mb-8">
            <Text className="text-base font-semibold text-gray-900 dark:text-gray-100">{nextRace.name}</Text>
            <Countdown targetDate={nextRace.date} />
          </Card>
        </Pressable>
      ) : (
        <Card className="mb-8">
          <Text className="text-gray-500 dark:text-gray-400 text-center">Ближайших гонок пока нет</Text>
        </Card>
      )}
    </ScrollView>
  );
}
