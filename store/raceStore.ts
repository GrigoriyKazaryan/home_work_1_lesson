import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Alert } from "react-native";
import type { Race } from "../types";
import { mmkvStorage, dateReviver } from "./storage";

interface RaceState {
  races: Race[];
  addRace: (race: Omit<Race, "id" | "createdAt">) => Race | null;
  updateRace: (id: string, patch: Partial<Omit<Race, "id" | "createdAt">>) => void;
  deleteRace: (id: string) => void;
  getById: (id: string) => Race | undefined;
  getUpcoming: () => Race[];
  getNextRace: () => Race | undefined;
}

function generateId(): string {
  return `race_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const useRaceStore = create<RaceState>()(
  persist(
    (set, get) => ({
      races: [],

      addRace: (race) => {
        try {
          const newRace: Race = { ...race, id: generateId(), createdAt: new Date() };
          set((state) => ({ races: [...state.races, newRace] }));
          return newRace;
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось создать гонку. Попробуйте ещё раз.");
          return null;
        }
      },

      updateRace: (id, patch) => {
        try {
          set((state) => ({
            races: state.races.map((r) => (r.id === id ? { ...r, ...patch } : r)),
          }));
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось обновить гонку.");
        }
      },

      deleteRace: (id) => {
        try {
          set((state) => ({ races: state.races.filter((r) => r.id !== id) }));
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось удалить гонку.");
        }
      },

      getById: (id) => get().races.find((r) => r.id === id),

      getUpcoming: () =>
        get()
          .races.filter((r) => r.date.getTime() >= Date.now())
          .sort((a, b) => a.date.getTime() - b.date.getTime()),

      getNextRace: () => get().getUpcoming()[0],
    }),
    {
      name: "race-storage",
      storage: createJSONStorage(() => mmkvStorage, { reviver: dateReviver }),
    }
  )
);
