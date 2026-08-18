import React, { useState } from "react";
import { Platform, Pressable, ScrollView, Switch, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import type { Discipline, IntensityZone, RPE, Workout } from "../../types";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { useRaceStore } from "../../store/raceStore";

export interface WorkoutFormValues {
  discipline: Discipline;
  date: Date;
  duration: number;
  distance: number;
  intensityZone: IntensityZone;
  rpe: RPE;
  notes: string;
  raceId?: string;
  completed: boolean;
}

interface WorkoutFormProps {
  initialValues?: Partial<WorkoutFormValues>;
  onSubmit: (values: WorkoutFormValues) => void;
  onCancel: () => void;
  submitLabel?: string;
}

const DISCIPLINES: { value: Discipline; label: string }[] = [
  { value: "swim", label: "🏊‍♂️ Плавание" },
  { value: "bike", label: "🚴‍♂️ Вело" },
  { value: "run", label: "🏃‍♂️ Бег" },
];

export function WorkoutForm({ initialValues, onSubmit, onCancel, submitLabel = "Сохранить" }: WorkoutFormProps) {
  const races = useRaceStore((s) => s.races);

  const [discipline, setDiscipline] = useState<Discipline>(initialValues?.discipline ?? "swim");
  const [date, setDate] = useState<Date>(initialValues?.date ?? new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [duration, setDuration] = useState(String(initialValues?.duration ?? ""));
  const [distance, setDistance] = useState(String(initialValues?.distance ?? ""));
  const [intensityZone, setIntensityZone] = useState<IntensityZone>(initialValues?.intensityZone ?? 2);
  const [rpe, setRpe] = useState<RPE>(initialValues?.rpe ?? 5);
  const [notes, setNotes] = useState(initialValues?.notes ?? "");
  const [raceId, setRaceId] = useState<string | undefined>(initialValues?.raceId);
  const [completed, setCompleted] = useState(initialValues?.completed ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateAndSubmit = () => {
    const nextErrors: Record<string, string> = {};
    const durationNum = parseFloat(duration);
    const distanceNum = parseFloat(distance);

    if (!Number.isFinite(durationNum) || durationNum <= 0) nextErrors.duration = "Укажите длительность в минутах";
    if (!Number.isFinite(distanceNum) || distanceNum < 0) nextErrors.distance = "Укажите дистанцию в км";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      discipline,
      date,
      duration: durationNum,
      distance: distanceNum,
      intensityZone,
      rpe,
      notes: notes.trim(),
      raceId,
      completed,
    });
  };

  return (
    <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
      <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Дисциплина</Text>
      <View className="flex-row gap-2 mb-4">
        {DISCIPLINES.map((d) => (
          <Pressable
            key={d.value}
            onPress={() => setDiscipline(d.value)}
            className={`flex-1 py-2 rounded-xl items-center border ${
              discipline === d.value
                ? "bg-accent-light dark:bg-accent-dark border-transparent"
                : "border-gray-300 dark:border-gray-700"
            }`}
          >
            <Text className={discipline === d.value ? "text-white" : "text-gray-700 dark:text-gray-300"}>
              {d.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Дата</Text>
      <Pressable
        onPress={() => setShowDatePicker(true)}
        className="rounded-xl px-3 py-3 bg-white dark:bg-[#1E1E1E] border border-gray-300 dark:border-gray-700 mb-4"
      >
        <Text className="text-gray-900 dark:text-gray-100">{date.toLocaleDateString("ru-RU")}</Text>
      </Pressable>
      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(_, selected) => {
            setShowDatePicker(Platform.OS === "ios");
            if (selected) setDate(selected);
          }}
        />
      )}

      <View className="flex-row gap-3">
        <View className="flex-1">
          <Input
            label="Длительность (мин)"
            keyboardType="numeric"
            value={duration}
            onChangeText={setDuration}
            error={errors.duration}
            placeholder="45"
          />
        </View>
        <View className="flex-1">
          <Input
            label="Дистанция (км)"
            keyboardType="numeric"
            value={distance}
            onChangeText={setDistance}
            error={errors.distance}
            placeholder="5"
          />
        </View>
      </View>

      <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Зона интенсивности</Text>
      <View className="flex-row gap-2 mb-4">
        {([1, 2, 3, 4, 5] as IntensityZone[]).map((zone) => (
          <Pressable
            key={zone}
            onPress={() => setIntensityZone(zone)}
            className={`flex-1 py-2 rounded-xl items-center border ${
              intensityZone === zone
                ? "bg-accent-light dark:bg-accent-dark border-transparent"
                : "border-gray-300 dark:border-gray-700"
            }`}
          >
            <Text className={intensityZone === zone ? "text-white" : "text-gray-700 dark:text-gray-300"}>
              {zone}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">RPE (1-10)</Text>
      <View className="flex-row flex-wrap gap-2 mb-4">
        {Array.from({ length: 10 }, (_, i) => (i + 1) as RPE).map((value) => (
          <Pressable
            key={value}
            onPress={() => setRpe(value)}
            className={`w-9 h-9 rounded-full items-center justify-center border ${
              rpe === value
                ? "bg-accent-light dark:bg-accent-dark border-transparent"
                : "border-gray-300 dark:border-gray-700"
            }`}
          >
            <Text className={rpe === value ? "text-white text-xs" : "text-gray-700 dark:text-gray-300 text-xs"}>
              {value}
            </Text>
          </Pressable>
        ))}
      </View>

      {races.length > 0 && (
        <View className="mb-4">
          <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Гонка (опционально)</Text>
          <View className="rounded-xl border border-gray-300 dark:border-gray-700 overflow-hidden">
            <Picker selectedValue={raceId ?? ""} onValueChange={(v) => setRaceId(v || undefined)}>
              <Picker.Item label="Без привязки к гонке" value="" />
              {races.map((r) => (
                <Picker.Item key={r.id} label={r.name} value={r.id} />
              ))}
            </Picker>
          </View>
        </View>
      )}

      <Input
        label="Заметки"
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={3}
        placeholder="Как прошла тренировка..."
      />

      <View className="flex-row items-center justify-between mb-6 mt-1">
        <Text className="text-gray-700 dark:text-gray-300">Тренировка выполнена</Text>
        <Switch value={completed} onValueChange={setCompleted} />
      </View>

      <View className="flex-row gap-3 mb-10">
        <View className="flex-1">
          <Button label="Отмена" variant="secondary" onPress={onCancel} fullWidth />
        </View>
        <View className="flex-1">
          <Button label={submitLabel} onPress={validateAndSubmit} fullWidth />
        </View>
      </View>
    </ScrollView>
  );
}
