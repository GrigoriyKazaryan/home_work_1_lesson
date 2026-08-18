import React, { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useWorkoutStore } from "../../store/workoutStore";
import { useRaceStore } from "../../store/raceStore";
import { useSettingsStore } from "../../store/settingsStore";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { WorkoutForm, WorkoutFormValues } from "../../components/workout/WorkoutForm";
import { buildWorkoutShareCaption } from "../../utils/share";
import { calculateCalories } from "../../utils/calculations";
import { scheduleWorkoutReminder, cancelWorkoutReminder } from "../../utils/notifications";

const DISCIPLINE_LABEL: Record<string, string> = { swim: "🏊‍♂️ Плавание", bike: "🚴‍♂️ Вело", run: "🏃‍♂️ Бег" };

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const workout = useWorkoutStore((s) => s.workouts.find((w) => w.id === id));
  const updateWorkout = useWorkoutStore((s) => s.updateWorkout);
  const deleteWorkout = useWorkoutStore((s) => s.deleteWorkout);
  const toggleCompleted = useWorkoutStore((s) => s.toggleCompleted);
  const races = useRaceStore((s) => s.races);
  const profile = useSettingsStore((s) => s.profile);
  const notificationSettings = useSettingsStore((s) => s.notifications);

  const [editing, setEditing] = useState(false);

  if (!workout) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-light dark:bg-surface-dark">
        <Text className="text-gray-500 dark:text-gray-400">Тренировка не найдена</Text>
      </View>
    );
  }

  const race = races.find((r) => r.id === workout.raceId);
  const calories = profile.weightKg
    ? calculateCalories(workout.discipline, workout.intensityZone, workout.duration, profile.weightKg)
    : null;

  const handleSave = async (values: WorkoutFormValues) => {
    updateWorkout(workout.id, values);
    if (notificationSettings.workoutReminderEnabled) {
      await scheduleWorkoutReminder({ ...workout, ...values });
    }
    setEditing(false);
  };

  const handleDelete = () => {
    Alert.alert("Удалить тренировку?", "Это действие нельзя отменить.", [
      { text: "Отмена", style: "cancel" },
      {
        text: "Удалить",
        style: "destructive",
        onPress: async () => {
          await cancelWorkoutReminder(workout.id);
          deleteWorkout(workout.id);
          router.back();
        },
      },
    ]);
  };

  const handleShare = () => {
    Alert.alert("Текст для соцсетей", buildWorkoutShareCaption(workout), [
      { text: "Закрыть", style: "cancel" },
    ]);
  };

  if (editing) {
    return (
      <View className="flex-1 bg-surface-light dark:bg-surface-dark p-4">
        <Stack.Screen options={{ title: "Редактирование" }} />
        <WorkoutForm
          initialValues={workout}
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
          submitLabel="Сохранить изменения"
        />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <Stack.Screen options={{ title: DISCIPLINE_LABEL[workout.discipline] }} />
      <Card className="mb-4">
        <Text className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">
          {DISCIPLINE_LABEL[workout.discipline]}
        </Text>
        <Text className="text-gray-500 dark:text-gray-400 mb-4">
          {workout.date.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}
        </Text>

        <View className="flex-row flex-wrap gap-4">
          <Stat label="Длительность" value={`${workout.duration} мин`} />
          <Stat label="Дистанция" value={`${workout.distance} км`} />
          <Stat label="Зона интенсивности" value={String(workout.intensityZone)} />
          <Stat label="RPE" value={`${workout.rpe}/10`} />
          {calories !== null && <Stat label="Калории" value={`${calories} ккал`} />}
        </View>

        {race && <Text className="text-sm text-accent-light dark:text-accent-dark mt-3">🏁 {race.name}</Text>}
        {workout.notes ? (
          <Text className="text-sm text-gray-600 dark:text-gray-300 mt-3">{workout.notes}</Text>
        ) : null}

        <Button
          label={workout.completed ? "Отметить как невыполненную" : "Отметить как выполненную"}
          variant="secondary"
          onPress={() => toggleCompleted(workout.id)}
          fullWidth
          className="mt-4"
        />
      </Card>

      <View className="gap-3 mb-10">
        <Button label="Редактировать" onPress={() => setEditing(true)} fullWidth />
        <Button label="Поделиться" variant="secondary" onPress={handleShare} fullWidth />
        <Button label="Удалить" variant="danger" onPress={handleDelete} fullWidth />
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-[45%]">
      <Text className="text-lg font-semibold text-gray-900 dark:text-gray-100">{value}</Text>
      <Text className="text-xs text-gray-500 dark:text-gray-400">{label}</Text>
    </View>
  );
}
