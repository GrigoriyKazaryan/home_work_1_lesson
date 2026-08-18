import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Alert } from "react-native";
import type { ExperienceLevel, Race, TrainingPlan } from "../types";
import { generateTrainingPlan } from "../utils/planGenerator";
import { mmkvStorage, dateReviver } from "./storage";

interface PlanState {
  plans: TrainingPlan[];
  generatePlan: (race: Race, level: ExperienceLevel) => TrainingPlan | null;
  deletePlan: (raceId: string) => void;
  getByRace: (raceId: string) => TrainingPlan | undefined;
}

export const usePlanStore = create<PlanState>()(
  persist(
    (set, get) => ({
      plans: [],

      generatePlan: (race, level) => {
        try {
          const plan = generateTrainingPlan(race, level);
          set((state) => ({
            plans: [...state.plans.filter((p) => p.raceId !== race.id), plan],
          }));
          return plan;
        } catch (error) {
          Alert.alert("Ошибка", "Не удалось сгенерировать план подготовки.");
          return null;
        }
      },

      deletePlan: (raceId) => {
        set((state) => ({ plans: state.plans.filter((p) => p.raceId !== raceId) }));
      },

      getByRace: (raceId) => get().plans.find((p) => p.raceId === raceId),
    }),
    {
      name: "plan-storage",
      storage: createJSONStorage(() => mmkvStorage, { reviver: dateReviver }),
    }
  )
);
