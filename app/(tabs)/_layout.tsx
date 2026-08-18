import React from "react";
import { Tabs, Link } from "expo-router";
import { Pressable, Text } from "react-native";
import { useAppTheme } from "../../hooks/useAppTheme";

const ICONS: Record<string, string> = {
  dashboard: "🏠",
  training: "📋",
  races: "🏁",
  plan: "🗓️",
  analytics: "📊",
};

export default function TabsLayout() {
  const { colors } = useAppTheme();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarIcon: () => <Text style={{ fontSize: 18 }}>{ICONS[route.name]}</Text>,
        headerRight: () => (
          <Link href="/settings" asChild>
            <Pressable className="mr-4" accessibilityLabel="Настройки">
              <Text style={{ fontSize: 20 }}>⚙️</Text>
            </Pressable>
          </Link>
        ),
      })}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Главная" }} />
      <Tabs.Screen name="training" options={{ title: "Тренировки" }} />
      <Tabs.Screen name="races" options={{ title: "Гонки" }} />
      <Tabs.Screen name="plan" options={{ title: "План" }} />
      <Tabs.Screen name="analytics" options={{ title: "Аналитика" }} />
    </Tabs>
  );
}
