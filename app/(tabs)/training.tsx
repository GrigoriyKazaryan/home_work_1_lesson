import React, { useMemo, useState } from "react";
import { Alert, FlatList, Modal, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useWorkoutStore } from "../../store/workoutStore";
import { WorkoutCard } from "../../components/workout/WorkoutCard";
import { WorkoutFilters, DisciplineFilter, SortBy } from "../../components/workout/WorkoutFilters";
import { WorkoutForm, WorkoutFormValues } from "../../components/workout/WorkoutForm";
import { exportWorkoutsToCSV, exportWorkoutsToFIT } from "../../utils/export";
import { pickAndParseCsvFile, mapCsvRowsToWorkouts, DEFAULT_COLUMN_MAPPING } from "../../utils/import";
import { buildWorkoutShareCaption, shareImage } from "../../utils/share";

export default function TrainingScreen() {
  const router = useRouter();
  const workouts = useWorkoutStore((s) => s.workouts);
  const addWorkout = useWorkoutStore((s) => s.addWorkout);
  const deleteWorkout = useWorkoutStore((s) => s.deleteWorkout);
  const toggleCompleted = useWorkoutStore((s) => s.toggleCompleted);
  const importWorkouts = useWorkoutStore((s) => s.importWorkouts);

  const [filter, setFilter] = useState<DisciplineFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [modalVisible, setModalVisible] = useState(false);

  const filtered = useMemo(() => {
    let list = filter === "all" ? workouts : workouts.filter((w) => w.discipline === filter);
    list = [...list].sort((a, b) =>
      sortBy === "date" ? b.date.getTime() - a.date.getTime() : b.intensityZone - a.intensityZone
    );
    return list;
  }, [workouts, filter, sortBy]);

  const handleAdd = (values: WorkoutFormValues) => {
    addWorkout(values);
    setModalVisible(false);
  };

  const handleLongPress = (workoutId: string) => {
    const workout = workouts.find((w) => w.id === workoutId);
    if (!workout) return;
    Alert.alert(workout.notes || "Тренировка", "Выберите действие", [
      { text: "Открыть", onPress: () => router.push(`/workout/${workoutId}`) },
      {
        text: "Поделиться",
        onPress: () => {
          Alert.alert("Текст для соцсетей", buildWorkoutShareCaption(workout));
        },
      },
      {
        text: "Удалить",
        style: "destructive",
        onPress: () =>
          Alert.alert("Удалить тренировку?", "Это действие нельзя отменить.", [
            { text: "Отмена", style: "cancel" },
            { text: "Удалить", style: "destructive", onPress: () => deleteWorkout(workoutId) },
          ]),
      },
      { text: "Отмена", style: "cancel" },
    ]);
  };

  const handleMenu = () => {
    Alert.alert("Импорт / экспорт", undefined, [
      { text: "Экспорт CSV", onPress: () => exportWorkoutsToCSV(workouts) },
      { text: "Экспорт FIT", onPress: () => exportWorkoutsToFIT(workouts) },
      {
        text: "Импорт CSV",
        onPress: async () => {
          const parsed = await pickAndParseCsvFile();
          if (!parsed) return;
          const { workouts: imported, errors } = mapCsvRowsToWorkouts(parsed.rows, DEFAULT_COLUMN_MAPPING);
          const count = importWorkouts(imported);
          Alert.alert(
            "Импорт завершён",
            `Импортировано: ${count}${errors.length ? `\nОшибок: ${errors.length}` : ""}`
          );
        },
      },
      { text: "Отмена", style: "cancel" },
    ]);
  };

  return (
    <View className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-lg font-bold text-gray-900 dark:text-gray-100">Тренировки</Text>
        <Pressable onPress={handleMenu} accessibilityLabel="Импорт и экспорт">
          <Text style={{ fontSize: 20 }}>⋯</Text>
        </Pressable>
      </View>

      <WorkoutFilters filter={filter} onFilterChange={setFilter} sortBy={sortBy} onSortByChange={setSortBy} />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <WorkoutCard
            workout={item}
            onPress={() => router.push(`/workout/${item.id}`)}
            onLongPress={() => handleLongPress(item.id)}
            onToggleCompleted={() => toggleCompleted(item.id)}
          />
        )}
        ListEmptyComponent={
          <Text className="text-center text-gray-400 dark:text-gray-500 mt-10">Тренировок пока нет</Text>
        }
        contentContainerStyle={{ paddingBottom: 90 }}
      />

      <Pressable
        onPress={() => setModalVisible(true)}
        className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-accent-light dark:bg-accent-dark items-center justify-center shadow-lg"
        accessibilityLabel="Добавить тренировку"
      >
        <Text className="text-white text-3xl leading-8">+</Text>
      </Pressable>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View className="flex-1 bg-surface-light dark:bg-surface-dark p-4 pt-8">
          <Text className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Новая тренировка</Text>
          <WorkoutForm onSubmit={handleAdd} onCancel={() => setModalVisible(false)} />
        </View>
      </Modal>
    </View>
  );
}
