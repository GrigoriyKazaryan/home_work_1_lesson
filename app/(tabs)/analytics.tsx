import React, { useMemo, useRef, useState } from "react";
import { Alert, Dimensions, ScrollView, Text, View } from "react-native";
import { Pressable } from "react-native";
import { VictoryChart, VictoryLine, VictoryAxis, VictoryTheme, VictoryLegend } from "victory-native";
import { useWorkoutStore } from "../../store/workoutStore";
import { Card } from "../../components/ui/Card";
import { VolumeChart } from "../../components/charts/VolumeChart";
import { DistributionPie } from "../../components/charts/DistributionPie";
import { calculateVolumeByWeek, calculateLoadSeries, calculateWeeklyVolume } from "../../utils/calculations";
import { useAppTheme } from "../../hooks/useAppTheme";
import { captureViewAsImage, shareImage, saveImageToGallery, buildWeeklyShareCaption } from "../../utils/share";

type RangeOption = 7 | 30 | 90 | 0; // 0 = всё время

const RANGE_LABELS: Record<RangeOption, string> = { 7: "7 дней", 30: "30 дней", 90: "90 дней", 0: "Всё время" };
const screenWidth = Dimensions.get("window").width;

export default function AnalyticsScreen() {
  const workouts = useWorkoutStore((s) => s.workouts);
  const { colors } = useAppTheme();
  const viewShotRef = useRef<View>(null);
  const [range, setRange] = useState<RangeOption>(30);

  const filteredWorkouts = useMemo(() => {
    if (range === 0) return workouts;
    const cutoff = Date.now() - range * 24 * 60 * 60 * 1000;
    return workouts.filter((w) => w.date.getTime() >= cutoff);
  }, [workouts, range]);

  const weeklyVolumes = useMemo(() => calculateVolumeByWeek(filteredWorkouts), [filteredWorkouts]);
  const loadSeries = useMemo(() => calculateLoadSeries(filteredWorkouts), [filteredWorkouts]);
  const currentWeekVolume = useMemo(() => calculateWeeklyVolume(workouts), [workouts]);

  const rpeData = weeklyVolumes.map((w, idx) => ({ x: idx + 1, y: Math.round(w.avgRpe * 10) / 10 }));
  const latestLoad = loadSeries[loadSeries.length - 1];

  const handleShare = async () => {
    const uri = await captureViewAsImage(viewShotRef);
    if (!uri) return;
    Alert.alert("Поделиться статистикой", buildWeeklyShareCaption(currentWeekVolume), [
      { text: "Сохранить в галерею", onPress: () => saveImageToGallery(uri) },
      { text: "Поделиться", onPress: () => shareImage(uri) },
      { text: "Отмена", style: "cancel" },
    ]);
  };

  return (
    <ScrollView className="flex-1 bg-surface-light dark:bg-surface-dark px-4 pt-4">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-lg font-bold text-gray-900 dark:text-gray-100">Аналитика</Text>
        <Pressable onPress={handleShare}>
          <Text className="text-accent-light dark:text-accent-dark font-medium">Поделиться</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-2 mb-4">
        {([7, 30, 90, 0] as RangeOption[]).map((opt) => (
          <Pressable
            key={opt}
            onPress={() => setRange(opt)}
            className={`px-3 py-1.5 rounded-full border ${
              range === opt ? "bg-accent-light dark:bg-accent-dark border-transparent" : "border-gray-300 dark:border-gray-700"
            }`}
          >
            <Text className={range === opt ? "text-white text-xs" : "text-gray-700 dark:text-gray-300 text-xs"}>
              {RANGE_LABELS[opt]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View ref={viewShotRef} collapsable={false} className="bg-surface-light dark:bg-surface-dark">
        <Card className="mb-4">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">Объём по неделям</Text>
          <VolumeChart data={weeklyVolumes} />
        </Card>

        <Card className="mb-4">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">Распределение по дисциплинам</Text>
          <DistributionPie workouts={filteredWorkouts} />
        </Card>

        <Card className="mb-4">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">Динамика интенсивности (средний RPE)</Text>
          {rpeData.length > 0 ? (
            <VictoryChart theme={VictoryTheme.material} width={screenWidth - 64} height={200}>
              <VictoryAxis style={{ tickLabels: { fill: colors.muted, fontSize: 10 }, axis: { stroke: colors.border } }} />
              <VictoryAxis
                dependentAxis
                domain={[0, 10]}
                style={{ tickLabels: { fill: colors.muted, fontSize: 10 }, axis: { stroke: colors.border } }}
              />
              <VictoryLine data={rpeData} style={{ data: { stroke: colors.accent, strokeWidth: 2 } }} />
            </VictoryChart>
          ) : (
            <Text style={{ color: colors.muted }}>Недостаточно данных</Text>
          )}
        </Card>

        <Card className="mb-8">
          <Text className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">Тренировочная нагрузка</Text>
          <View className="flex-row justify-between mb-3">
            <LoadStat label="CTL (фитнес)" value={latestLoad?.ctl ?? 0} colorClass="text-swim" />
            <LoadStat label="ATL (утомление)" value={latestLoad?.atl ?? 0} colorClass="text-bike" />
            <LoadStat
              label="TSB (готовность)"
              value={latestLoad?.tsb ?? 0}
              colorClass={(latestLoad?.tsb ?? 0) >= 0 ? "text-run" : "text-danger"}
            />
          </View>
          {loadSeries.length > 1 && (
            <VictoryChart theme={VictoryTheme.material} width={screenWidth - 64} height={180}>
              <VictoryAxis style={{ tickLabels: { fill: "transparent" }, axis: { stroke: colors.border } }} />
              <VictoryAxis
                dependentAxis
                style={{ tickLabels: { fill: colors.muted, fontSize: 10 }, axis: { stroke: colors.border } }}
              />
              <VictoryLine
                data={loadSeries.map((p, idx) => ({ x: idx, y: p.ctl }))}
                style={{ data: { stroke: "#00ACC1", strokeWidth: 2 } }}
              />
              <VictoryLine
                data={loadSeries.map((p, idx) => ({ x: idx, y: p.atl }))}
                style={{ data: { stroke: "#FB8C00", strokeWidth: 2 } }}
              />
              <VictoryLegend
                orientation="horizontal"
                gutter={16}
                style={{ labels: { fill: colors.text, fontSize: 10 } }}
                data={[
                  { name: "CTL", symbol: { fill: "#00ACC1" } },
                  { name: "ATL", symbol: { fill: "#FB8C00" } },
                ]}
              />
            </VictoryChart>
          )}
        </Card>
      </View>
    </ScrollView>
  );
}

function LoadStat({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <View className="items-center flex-1">
      <Text className={`text-xl font-bold ${colorClass}`}>{value}</Text>
      <Text className="text-xs text-gray-500 dark:text-gray-400 text-center">{label}</Text>
    </View>
  );
}
