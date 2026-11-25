import { StyleSheet, Text, View } from "react-native";
import { PieChart, type pieDataItem } from "react-native-gifted-charts";
import { CARD_COLOR, SECONDARY_TEXT_COLOR, TEXT_COLOR } from "./chartColors";

export type PieSlice = {
  label: string;
  // Share of the whole in percent (0-100).
  percent: number;
  // Raw number behind the percentage.
  count: number;
  color: string;
};

// Donut chart with a legend below it. The legend also lists the exact numbers, so no extra table is needed.
export default function StatisticsPieChart({ slices, totalCount }: { slices: PieSlice[]; totalCount: number }) {
  const pieData: pieDataItem[] = [];
  for (const slice of slices) {
    pieData.push({ value: slice.percent, color: slice.color });
  }

  // Shown in the hole of the donut.
  function renderCenterLabel() {
    return (
      <View style={styles.center}>
        <Text style={styles.centerValue}>{totalCount}</Text>
        <Text style={styles.centerText}>uses</Text>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.chart}>
        <PieChart
          data={pieData}
          donut
          radius={90}
          innerRadius={55}
          innerCircleColor={CARD_COLOR}
          // A border in the card color leaves a small gap between the slices.
          strokeColor={CARD_COLOR}
          strokeWidth={2}
          centerLabelComponent={renderCenterLabel}
        />
      </View>

      <View style={styles.legend}>
        {slices.map(function (slice) {
          return (
            <View key={slice.label} style={styles.legendRow}>
              <View style={[styles.legendSwatch, { backgroundColor: slice.color }]} />
              <Text style={styles.legendName} numberOfLines={1}>
                {slice.label}
              </Text>
              <Text style={styles.legendValue}>
                {slice.percent.toFixed(1)}% ({slice.count})
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: {
    alignItems: "center",
    marginBottom: 12,
  },
  center: {
    alignItems: "center",
  },
  centerValue: {
    fontSize: 22,
    fontWeight: "700",
    color: TEXT_COLOR,
  },
  centerText: {
    fontSize: 12,
    color: SECONDARY_TEXT_COLOR,
  },
  legend: {
    gap: 6,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendName: {
    flex: 1,
    fontSize: 14,
    color: TEXT_COLOR,
  },
  legendValue: {
    fontSize: 14,
    color: SECONDARY_TEXT_COLOR,
  },
});
