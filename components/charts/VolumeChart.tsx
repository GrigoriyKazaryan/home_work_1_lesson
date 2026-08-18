import React from "react";
import { Dimensions, View, Text } from "react-native";
import { VictoryChart, VictoryStack, VictoryBar, VictoryAxis, VictoryTheme, VictoryLegend } from "victory-native";
import type { WeeklyVolume } from "../../types";
import { useAppTheme } from "../../hooks/useAppTheme";

interface VolumeChartProps {
  data: WeeklyVolume[];
}

const screenWidth = Dimensions.get("window").width;

export function VolumeChart({ data }: VolumeChartProps) {
  const { colors } = useAppTheme();

  if (data.length === 0) {
    return (
      <View className="items-center justify-center py-10">
        <Text style={{ color: colors.muted }}>Нет данных для отображения</Text>
      </View>
    );
  }

  const toChartData = (key: "swimHours" | "bikeHours" | "runHours") =>
    data.map((w, idx) => ({ x: idx + 1, y: Math.round(w[key] * 10) / 10 }));

  return (
    <View>
      <VictoryLegend
        orientation="horizontal"
        gutter={16}
        style={{ labels: { fill: colors.text, fontSize: 11 } }}
        data={[
          { name: "Плавание", symbol: { fill: "#00ACC1" } },
          { name: "Вело", symbol: { fill: "#FB8C00" } },
          { name: "Бег", symbol: { fill: "#7CB342" } },
        ]}
      />
      <VictoryChart
        theme={VictoryTheme.material}
        width={screenWidth - 32}
        height={240}
        domainPadding={{ x: 16 }}
      >
        <VictoryAxis
          tickFormat={(t) => `${t}`}
          style={{ tickLabels: { fill: colors.muted, fontSize: 10 }, axis: { stroke: colors.border } }}
        />
        <VictoryAxis
          dependentAxis
          label="часы"
          style={{
            tickLabels: { fill: colors.muted, fontSize: 10 },
            axis: { stroke: colors.border },
            axisLabel: { fill: colors.muted, fontSize: 10, padding: 30 },
          }}
        />
        <VictoryStack colorScale={["#00ACC1", "#FB8C00", "#7CB342"]}>
          <VictoryBar data={toChartData("swimHours")} />
          <VictoryBar data={toChartData("bikeHours")} />
          <VictoryBar data={toChartData("runHours")} />
        </VictoryStack>
      </VictoryChart>
    </View>
  );
}
