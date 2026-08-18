import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AppSettings, NotificationSettings, ThemeMode, UserProfile } from "../types";
import { mmkvStorage, dateReviver } from "./storage";

const defaultNotifications: NotificationSettings = {
  dailyReminderEnabled: false,
  dailyReminderTime: "07:00",
  workoutReminderEnabled: false,
  inactivityReminderEnabled: false,
  raceCountdownEnabled: false,
};

const defaultSettings: AppSettings = {
  themeMode: "system",
  notifications: defaultNotifications,
  profile: {},
};

interface SettingsState extends AppSettings {
  setThemeMode: (mode: ThemeMode) => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      setThemeMode: (mode) => set({ themeMode: mode }),

      updateNotificationSettings: (patch) =>
        set((state) => ({ notifications: { ...state.notifications, ...patch } })),

      updateProfile: (patch) => set((state) => ({ profile: { ...state.profile, ...patch } })),
    }),
    {
      name: "settings-storage",
      storage: createJSONStorage(() => mmkvStorage, { reviver: dateReviver }),
    }
  )
);
