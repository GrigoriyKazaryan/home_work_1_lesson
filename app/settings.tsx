import React, { useState } from "react";
import { Alert, Platform, ScrollView, Switch, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Pressable } from "react-native";
import { useSettingsStore } from "../store/settingsStore";
import { useWorkoutStore } from "../store/workoutStore";
import { useRaceStore } from "../store/raceStore";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { exportWorkoutsToCSV, exportWorkoutsToFIT } from "../utils/export";
import { pickAndParseCsvFile, mapCsvRowsToWorkouts, DEFAULT_COLUMN_MAPPING } from "../utils/import";
import {
  requestNotificationPermissions,
  scheduleDailyReminder,
  cancelDailyReminder,
} from "../utils/notifications";
import { calculateKarvonenZones } from "../utils/calculations";

export default function SettingsScreen() {
  const notifications = useSettingsStore((s) => s.notifications);
  const updateNotificationSettings = useSettingsStore((s) => s.updateNotificationSettings);
  const profile = useSettingsStore((s) => s.profile);
  const updateProfile = useSettingsStore((s) => s.updateProfile);

  const workouts = useWorkoutStore((s) => s.workouts);
  const importWorkouts = useWorkoutStore((s) => s.importWorkouts);
  const races = useRaceStore((s) => s.races);

  const [showTimePicker, setShowTimePicker] = useState(false);
  const [maxHR, setMaxHR] = useState(profile.maxHeartRate ? String(profile.maxHeartRate) : "");
  const [restingHR, setRestingHR] = useState(profile.restingHeartRate ? String(profile.restingHeartRate) : "");
  const [weight, setWeight] = useState(profile.weightKg ? String(profile.weightKg) : "");

  const [hour, minute] = notifications.dailyReminderTime.split(":").map(Number);
  const dailyReminderDate = new Date();
  dailyReminderDate.setHours(hour ?? 7, minute ?? 0, 0, 0);

  const zones =
    maxHR && restingHR ? calculateKarvonenZones(Number(maxHR), Number(restingHR)) : null;

  const handleToggleDaily = async (value: boolean) => {
    updateNotificationSettings({ dailyReminderEnabled: value });
    if (value) {
      const granted = await requestNotificationPermissions();
      if (!granted) {
        Alert.alert("Нет разрешения", "Включите уведомления в настройках устройства.");
        updateNotificationSettings({ dailyReminderEnabled: false });
        return;
      }
      await scheduleDailyReminder(notifications.dailyReminderTime);
    } else {
      await cancelDailyReminder();
    }
  };

  const handleTimeChange = async (selected?: Date) => {
    setShowTimePicker(Platform.OS === "ios");
    if (!selected) return;
    const time = `${String(selected.getHours()).padStart(2, "0")}:${String(selected.getMinutes()).padStart(2, "0")}`;
    updateNotificationSettings({ dailyReminderTime: time });
    if (notifications.dailyReminderEnabled) await scheduleDailyReminder(time);
  };

  const handleSaveProfile = () => {
    updateProfile({
      maxHeartRate: maxHR ? Number(maxHR) : undefined,
      restingHeartRate: restingHR ? Number(restingHR) : undefined,
      weightKg: weight ? Number(weight) : undefined,
    });
    Alert.alert("Сохранено", "Профиль обновлён.");
  };

  const handleImport = async () => {
    const parsed = await pickAndParseCsvFile();
    if (!parsed) return;
    const { workouts: imported, errors } = mapCsvRowsToWorkouts(parsed.rows, DEFAULT_COLUMN_MAPPING);
    const count = importWorkouts(imported);
    Alert.alert("Импорт завершён", `Импортировано: ${count}${errors.length ? `\nОшибок: ${errors.length}` : ""}`);
  };

  return (
    <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Тема оформления</Text>
        <ThemeToggle />
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Уведомления</Text>

        <NotificationRow
          label="Ежедневное напоминание"
          value={notifications.dailyReminderEnabled}
          onChange={handleToggleDaily}
        />
        {notifications.dailyReminderEnabled && (
          <Pressable onPress={() => setShowTimePicker(true)} className="mb-3">
            <Text className="text-accent-light dark:text-accent-dark">
              Время: {notifications.dailyReminderTime}
            </Text>
          </Pressable>
        )}
        {showTimePicker && (
          <DateTimePicker
            value={dailyReminderDate}
            mode="time"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(_, selected) => handleTimeChange(selected)}
          />
        )}

        <NotificationRow
          label="За 1 час до тренировки"
          value={notifications.workoutReminderEnabled}
          onChange={(v) => updateNotificationSettings({ workoutReminderEnabled: v })}
        />
        <NotificationRow
          label="Мотивация при неактивности"
          value={notifications.inactivityReminderEnabled}
          onChange={(v) => updateNotificationSettings({ inactivityReminderEnabled: v })}
        />
        <NotificationRow
          label="Обратный отсчёт до гонки (7/3/1 дн.)"
          value={notifications.raceCountdownEnabled}
          onChange={(v) => updateNotificationSettings({ raceCountdownEnabled: v })}
          last
        />
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Профиль (для расчётов)</Text>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Input label="Макс. ЧСС" keyboardType="numeric" value={maxHR} onChangeText={setMaxHR} placeholder="190" />
          </View>
          <View className="flex-1">
            <Input
              label="ЧСС покоя"
              keyboardType="numeric"
              value={restingHR}
              onChangeText={setRestingHR}
              placeholder="55"
            />
          </View>
        </View>
        <Input label="Вес (кг)" keyboardType="numeric" value={weight} onChangeText={setWeight} placeholder="70" />
        <Button label="Сохранить профиль" variant="secondary" onPress={handleSaveProfile} />

        {zones && (
          <View className="mt-3">
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Зоны ЧСС (формула Карвонена)
            </Text>
            {(["zone1", "zone2", "zone3", "zone4", "zone5"] as const).map((z, idx) => (
              <Text key={z} className="text-xs text-gray-500 dark:text-gray-400">
                Зона {idx + 1}: {zones[z][0]}–{zones[z][1]} уд/мин
              </Text>
            ))}
          </View>
        )}
      </Card>

      <Card className="mb-10">
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Данные</Text>
        <Button
          label="Экспорт тренировок в CSV"
          variant="secondary"
          onPress={() => exportWorkoutsToCSV(workouts)}
          className="mb-2"
        />
        <Button
          label="Экспорт тренировок в FIT"
          variant="secondary"
          onPress={() => exportWorkoutsToFIT(workouts)}
          className="mb-2"
        />
        <Button label="Импорт тренировок из CSV" variant="secondary" onPress={handleImport} />
        <Text className="text-xs text-gray-400 dark:text-gray-500 mt-3">
          Тренировок: {workouts.length} · Гонок: {races.length}
        </Text>
      </Card>
    </ScrollView>
  );
}

function NotificationRow({
  label,
  value,
  onChange,
  last,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  return (
    <View
      className={`flex-row items-center justify-between py-2 ${
        last ? "" : "border-b border-gray-100 dark:border-gray-800"
      }`}
    >
      <Text className="text-gray-700 dark:text-gray-300 flex-1 pr-2">{label}</Text>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}
