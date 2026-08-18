import React from "react";
import { Dimensions, View, Text } from "react-native";
import { VictoryPie, VictoryLegend } from "victory-native";
import type { Workout } from "../../types";
import { useAppTheme } from "../../hooks/useAppTheme";

interface DistributionPieProps {
  workouts: Workout[];
}

const screenWidth = Dimensions.get("window").width;
const COLORS = { swim: "#00ACC1", bike: "#FB8C00", run: "#7CB342" };
const LABELS = { swim: "Плавание", bike: "Вело", run: "Бег" };

export function DistributionPie({ workouts }: DistributionPieProps) {
  const { colors } = useAppTheme();

  const totals = { swim: 0, bike: 0, run: 0 };
  for (const w of workouts) totals[w.discipline] += w.duration;

  const total = totals.swim + totals.bike + totals.run;
  if (total === 0) {
    return (
      <View className="items-center justify-center py-10">
        <Text style={{ color: colors.muted }}>Нет тренировок для распределения</Text>
      </View>
    );
  }

  const data = (Object.keys(totals) as (keyof typeof totals)[])
    .filter((key) => totals[key] > 0)
    .map((key) => ({
      x: LABELS[key],
      y: totals[key],
      label: `${LABELS[key]}\n${Math.round((totals[key] / total) * 100)}%`,
    }));

  return (
    <View className="items-center">
      <VictoryPie
        width={screenWidth - 32}
        height={260}
        data={data}
        colorScale={(Object.keys(totals) as (keyof typeof totals)[])
          .filter((key) => totals[key] > 0)
          .map((key) => COLORS[key])}
        style={{ labels: { fill: colors.text, fontSize: 11 } }}
        innerRadius={50}
        padAngle={2}
      />
    </View>
  );
}
