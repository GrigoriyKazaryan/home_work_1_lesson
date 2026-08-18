import "../global.css";
import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, DarkTheme, DefaultTheme } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useAppTheme } from "../hooks/useAppTheme";
import { requestNotificationPermissions } from "../utils/notifications";

function Navigation() {
  const { resolvedTheme, colors } = useAppTheme();

  const navigationTheme =
    resolvedTheme === "dark"
      ? {
          ...DarkTheme,
          colors: { ...DarkTheme.colors, background: colors.background, card: colors.card, primary: colors.accent },
        }
      : {
          ...DefaultTheme,
          colors: { ...DefaultTheme.colors, background: colors.background, card: colors.card, primary: colors.accent },
        };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerTintColor: colors.accent, headerStyle: { backgroundColor: colors.card } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: "Настройки", presentation: "modal" }} />
        <Stack.Screen name="workout/[id]" options={{ title: "Тренировка" }} />
        <Stack.Screen name="race/[id]" options={{ title: "Гонка" }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    requestNotificationPermissions().catch(() => {});
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Navigation />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
