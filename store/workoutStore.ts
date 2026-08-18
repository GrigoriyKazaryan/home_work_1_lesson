import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Alert } from "react-native";
import type { Workout, Discipline } from "../types";
import { mmkvStorage, dateReviver } from "./storage";

interface WorkoutState {
  workouts: Workout[];
  addWorkout: (workout: Omit<Workout, "id" | "createdAt">) => Workout | null;
  updateWorkout: (id: string, patch: Partial<Omit<Workout, "id" | "createdAt">>) => void;
  deleteWorkout: (id: string) => void;
  toggleCompleted: (id: string) => void;
  getById: (id: string) => Workout | undefined;
  getByDiscipline: (discipline: Discipline) => Workout[];
  getByRace: (raceId: string) => Workout[];
  importWorkouts: (workouts: Omit<Workout, "id" | "createdAt">[]) => number;
  replaceAll: (workouts: Workout[]) => void;
}

function generateId(): string {
  return `wk_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      workouts: [],

      addWorkout: (workout) => {
        try {
          const newWorkout: Workout = {
            ...workout,
            id: generateId(),
            createdAt: new Date(),
          };
          set((state) => ({ workouts: [newWorkout, ...state.workouts] }));
          return newWorkout;
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось сохранить тренировку. Попробуйте ещё раз.");
          return null;
        }
      },

      updateWorkout: (id, patch) => {
        try {
          set((state) => ({
            workouts: state.workouts.map((w) => (w.id === id ? { ...w, ...patch } : w)),
          }));
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось обновить тренировку.");
        }
      },

      deleteWorkout: (id) => {
        try {
          set((state) => ({ workouts: state.workouts.filter((w) => w.id !== id) }));
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось удалить тренировку.");
        }
      },

      toggleCompleted: (id) => {
        set((state) => ({
          workouts: state.workouts.map((w) =>
            w.id === id ? { ...w, completed: !w.completed } : w
          ),
        }));
      },

      getById: (id) => get().workouts.find((w) => w.id === id),

      getByDiscipline: (discipline) => get().workouts.filter((w) => w.discipline === discipline),

      getByRace: (raceId) => get().workouts.filter((w) => w.raceId === raceId),

      importWorkouts: (workouts) => {
        try {
          const withIds: Workout[] = workouts.map((w) => ({
            ...w,
            id: generateId(),
            createdAt: new Date(),
          }));
          set((state) => ({ workouts: [...withIds, ...state.workouts] }));
          return withIds.length;
        } catch (error) {
          Alert.alert("Ошибка импорта", "Не удалось импортировать часть тренировок.");
          return 0;
        }
      },

      replaceAll: (workouts) => set({ workouts }),
    }),
    {
      name: "workout-storage",
      storage: createJSONStorage(() => mmkvStorage, { reviver: dateReviver }),
    }
  )
);
