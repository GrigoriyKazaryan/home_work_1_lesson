import React, { useMemo, useState } from "react";
import { FlatList, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRaceStore } from "../../store/raceStore";
import { RaceCard } from "../../components/race/RaceCard";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import type { RaceDistance } from "../../types";

const DISTANCES: RaceDistance[] = ["Sprint", "Olympic", "70.3", "Full", "Custom"];

export default function RacesScreen() {
  const router = useRouter();
  const races = useRaceStore((s) => s.races);
  const addRace = useRaceStore((s) => s.addRace);

  const sorted = useMemo(() => [...races].sort((a, b) => a.date.getTime() - b.date.getTime()), [races]);

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [distance, setDistance] = useState<RaceDistance>("Olympic");
  const [customDistance, setCustomDistance] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const resetForm = () => {
    setName("");
    setDate(new Date());
    setDistance("Olympic");
    setCustomDistance("");
    setLocation("");
    setNotes("");
    setError("");
  };

  const handleSubmit = () => {
    if (!name.trim()) {
      setError("Укажите название гонки");
      return;
    }
    addRace({
      name: name.trim(),
      date,
      distance,
      customDistance: distance === "Custom" ? parseFloat(customDistance) || undefined : undefined,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    resetForm();
    setModalVisible(false);
  };

  return (
    <View className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <Text className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">Гонки</Text>

      <FlatList
        data={sorted}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RaceCard race={item} onPress={() => router.push(`/race/${item.id}`)} />}
        ListEmptyComponent={
          <Text className="text-center text-gray-400 dark:text-gray-500 mt-10">Пока нет добавленных гонок</Text>
        }
        contentContainerStyle={{ paddingBottom: 90 }}
      />

      <Pressable
        onPress={() => setModalVisible(true)}
        className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-accent-light dark:bg-accent-dark items-center justify-center shadow-lg"
        accessibilityLabel="Добавить гонку"
      >
        <Text className="text-white text-3xl leading-8">+</Text>
      </Pressable>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark p-4 pt-8">
          <Text className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">Новая гонка</Text>

          <Input label="Название" value={name} onChangeText={setName} error={error} placeholder="Ironman 70.3 Казань" />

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

          <Text className="text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Дистанция</Text>
          <View className="flex-row flex-wrap gap-2 mb-4">
            {DISTANCES.map((d) => (
              <Pressable
                key={d}
                onPress={() => setDistance(d)}
                className={`px-3 py-2 rounded-full border ${
                  distance === d ? "bg-accent-light dark:bg-accent-dark border-transparent" : "border-gray-300 dark:border-gray-700"
                }`}
              >
                <Text className={distance === d ? "text-white text-sm" : "text-gray-700 dark:text-gray-300 text-sm"}>
                  {d}
                </Text>
              </Pressable>
            ))}
          </View>

          {distance === "Custom" && (
            <Input
              label="Дистанция (км)"
              keyboardType="numeric"
              value={customDistance}
              onChangeText={setCustomDistance}
              placeholder="42"
            />
          )}

          <Input label="Локация" value={location} onChangeText={setLocation} placeholder="Казань, Россия" />
          <Input label="Примечания" value={notes} onChangeText={setNotes} multiline numberOfLines={3} />

          <View className="flex-row gap-3 mb-10 mt-2">
            <View className="flex-1">
              <Button label="Отмена" variant="secondary" onPress={() => setModalVisible(false)} fullWidth />
            </View>
            <View className="flex-1">
              <Button label="Создать" onPress={handleSubmit} fullWidth />
            </View>
          </View>
        </ScrollView>
      </Modal>
    </View>
  );
}
