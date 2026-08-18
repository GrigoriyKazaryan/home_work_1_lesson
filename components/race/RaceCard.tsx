import React from "react";
import { Pressable, Text, View } from "react-native";
import type { Race } from "../../types";
import { Card } from "../ui/Card";
import { Countdown } from "./Countdown";

interface RaceCardProps {
  race: Race;
  onPress: () => void;
}

export function RaceCard({ race, onPress }: RaceCardProps) {
  return (
    <Pressable onPress={onPress}>
      <Card className="mb-3 flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="font-semibold text-base text-gray-900 dark:text-gray-100">{race.name}</Text>
          <Text className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {race.date.toLocaleDateString("ru-RU")} · {race.distance === "Custom" ? `${race.customDistance ?? "?"} км` : race.distance}
          </Text>
          {race.location ? (
            <Text className="text-xs text-gray-400 dark:text-gray-500 mt-1">📍 {race.location}</Text>
          ) : null}
        </View>
        <Countdown targetDate={race.date} size="small" />
      </Card>
    </Pressable>
  );
}
