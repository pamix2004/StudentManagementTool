import { useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { BarChart, type barDataItem, type stackDataItem } from "react-native-gifted-charts";
import { useReducedMotion } from "react-native-reanimated";
import { BORDER_COLOR, SECONDARY_TEXT_COLOR, TEXT_COLOR } from "./chartColors";

export type BarChartDataset = {
  label: string;
  values: number[];
  // One color for the whole series, or one color per bar (same length as values).
  colors: string[];
};

// Horizontal space taken by everything around the chart: screen padding (16 on each side),
// card padding (12 on each side) and the y axis labels.
const SCREEN_AND_CARD_PADDING = 56;
const Y_AXIS_LABEL_WIDTH = 32;
const INITIAL_SPACING = 12;

// Long names (deck titles, board titles) are cut so they fit under a bar in two lines.
const MAX_LABEL_LENGTH = 16;

function shortLabel(label: string): string {
  if (label.length <= MAX_LABEL_LENGTH) {
    return label;
  }
  return label.substring(0, MAX_LABEL_LENGTH - 1) + "…";
}

function colorOf(dataset: BarChartDataset, index: number): string {
  if (dataset.colors.length === 1) {
    return dataset.colors[0];
  }
  return dataset.colors[index];
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) {
    return String(value);
  }
  return value.toFixed(2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

type Axis = { maxValue: number; noOfSections: number; stepValue: number; fractional: boolean };

// Picks a y axis with "nice" steps: whole numbers for counts, quarters for small averages.
function computeAxis(highestValue: number, hasFractions: boolean): Axis {
  if (highestValue <= 0) {
    return { maxValue: 1, noOfSections: 1, stepValue: 1, fractional: false };
  }
  if (hasFractions && highestValue <= 1) {
    const sections = Math.ceil(highestValue / 0.25);
    return { maxValue: sections * 0.25, noOfSections: sections, stepValue: 0.25, fractional: true };
  }
  const step = Math.ceil(highestValue / 4);
  const sections = Math.ceil(highestValue / step);
  return { maxValue: sections * step, noOfSections: sections, stepValue: step, fractional: false };
}

// Bar chart for the statistics screen.
// - one dataset: one bar per label, colored per bar (e.g. priorities),
// - several datasets and stacked = true: the datasets are drawn on top of each other in one bar,
// - several datasets and stacked = false: the bars of one label stand next to each other in a group.
// The chart scrolls sideways when there are more bars than fit on the screen.
export default function StatisticsBarChart({
  labels,
  datasets,
  stacked,
}: {
  labels: string[];
  datasets: BarChartDataset[];
  stacked: boolean;
}) {
  const windowSize = useWindowDimensions();
  // Respect the "remove animations" system setting.
  const reduceMotion = useReducedMotion();
  const [isTableOpen, setIsTableOpen] = useState(false);

  const chartWidth = windowSize.width - SCREEN_AND_CARD_PADDING - Y_AXIS_LABEL_WIDTH;
  const available = chartWidth - INITIAL_SPACING;
  const labelCount = Math.max(1, labels.length);

  // Highest bar (a stacked bar is as high as the sum of its parts) and whether any value is a fraction.
  let highestValue = 0;
  let hasFractions = false;
  for (let i = 0; i < labels.length; i++) {
    let stackTotal = 0;
    for (const dataset of datasets) {
      const value = dataset.values[i];
      if (!Number.isInteger(value)) {
        hasFractions = true;
      }
      stackTotal = stackTotal + value;
      if (value > highestValue) {
        highestValue = value;
      }
    }
    if (stacked && stackTotal > highestValue) {
      highestValue = stackTotal;
    }
  }
  const axis = computeAxis(highestValue, hasFractions);

  const labelTextStyle = { color: SECONDARY_TEXT_COLOR, fontSize: 11, textAlign: "center" as const };

  let barData: barDataItem[] | undefined = undefined;
  let stackData: stackDataItem[] | undefined = undefined;
  let barWidth: number;
  let spacing: number;

  if (datasets.length > 1 && stacked) {
    spacing = 24;
    barWidth = clamp(Math.floor(available / labelCount - spacing), 16, 32);
    stackData = [];
    for (let i = 0; i < labels.length; i++) {
      const stacks = [];
      for (const dataset of datasets) {
        stacks.push({ value: dataset.values[i], color: colorOf(dataset, i) });
      }
      stackData.push({ label: shortLabel(labels[i]), labelTextStyle: labelTextStyle, stacks: stacks });
    }
  } else if (datasets.length > 1) {
    // Grouped bars: small gap between bars of one group, bigger gap between groups.
    // The label is put on the first bar of a group and made as wide as the whole group.
    const innerGap = 2;
    const groupGap = 14;
    const barsPerGroup = datasets.length;
    spacing = groupGap;
    barWidth = clamp(
      Math.floor((available - labelCount * groupGap - labelCount * (barsPerGroup - 1) * innerGap) / (labelCount * barsPerGroup)),
      4,
      14
    );
    const groupWidth = barsPerGroup * barWidth + (barsPerGroup - 1) * innerGap;
    barData = [];
    for (let i = 0; i < labels.length; i++) {
      for (let j = 0; j < datasets.length; j++) {
        const item: barDataItem = { value: datasets[j].values[i], frontColor: colorOf(datasets[j], i) };
        if (j === 0) {
          item.label = shortLabel(labels[i]);
          item.labelWidth = groupWidth;
          item.labelTextStyle = labelTextStyle;
        }
        if (j < datasets.length - 1) {
          item.spacing = innerGap;
        }
        barData.push(item);
      }
    }
  } else {
    spacing = 24;
    barWidth = clamp(Math.floor(available / labelCount - spacing), 16, 40);
    barData = [];
    for (let i = 0; i < labels.length; i++) {
      barData.push({
        value: datasets[0].values[i],
        label: shortLabel(labels[i]),
        labelTextStyle: labelTextStyle,
        frontColor: colorOf(datasets[0], i),
      });
    }
  }

  // The legend is only needed when there is more than one series.
  let legend = null;
  if (datasets.length > 1) {
    legend = (
      <View style={styles.legend}>
        {datasets.map(function (dataset) {
          return (
            <View key={dataset.label} style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: dataset.colors[0] }]} />
              <Text style={styles.legendText}>{dataset.label}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  // The same numbers as a table, with the full names and exact values.
  let table = null;
  if (isTableOpen) {
    table = (
      <View style={styles.table}>
        <View style={styles.tableRow}>
          <Text style={[styles.tableNameCell, styles.tableHeader]}></Text>
          {datasets.map(function (dataset) {
            return (
              <Text key={dataset.label} style={[styles.tableValueCell, styles.tableHeader]}>
                {dataset.label}
              </Text>
            );
          })}
        </View>
        {labels.map(function (label, rowIndex) {
          return (
            <View key={label + rowIndex} style={styles.tableRow}>
              <Text style={styles.tableNameCell}>{label}</Text>
              {datasets.map(function (dataset) {
                return (
                  <Text key={dataset.label} style={styles.tableValueCell}>
                    {formatNumber(dataset.values[rowIndex])}
                  </Text>
                );
              })}
            </View>
          );
        })}
      </View>
    );
  }

  let tableToggleText = "Show as table";
  if (isTableOpen) {
    tableToggleText = "Hide table";
  }

  return (
    <View>
      {legend}
      <BarChart
        data={barData}
        stackData={stackData}
        width={chartWidth}
        height={180}
        barWidth={barWidth}
        spacing={spacing}
        initialSpacing={INITIAL_SPACING}
        endSpacing={INITIAL_SPACING}
        barBorderRadius={3}
        maxValue={axis.maxValue}
        noOfSections={axis.noOfSections}
        stepValue={axis.stepValue}
        showFractionalValues={axis.fractional}
        roundToDigits={2}
        yAxisLabelWidth={Y_AXIS_LABEL_WIDTH}
        yAxisTextStyle={styles.axisText}
        yAxisThickness={0}
        xAxisColor={BORDER_COLOR}
        rulesColor={BORDER_COLOR}
        rulesType="solid"
        xAxisTextNumberOfLines={2}
        isAnimated={!reduceMotion}
        animationDuration={250}
      />
      <Pressable onPress={() => setIsTableOpen(!isTableOpen)} hitSlop={8}>
        <Text style={styles.tableToggle}>{tableToggleText}</Text>
      </Pressable>
      {table}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 12,
    color: SECONDARY_TEXT_COLOR,
  },
  axisText: {
    fontSize: 11,
    color: SECONDARY_TEXT_COLOR,
  },
  tableToggle: {
    marginTop: 8,
    fontSize: 13,
    color: SECONDARY_TEXT_COLOR,
  },
  table: {
    marginTop: 8,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingVertical: 4,
    gap: 8,
  },
  tableHeader: {
    fontWeight: "600",
    color: SECONDARY_TEXT_COLOR,
  },
  tableNameCell: {
    flex: 2,
    fontSize: 13,
    color: TEXT_COLOR,
  },
  tableValueCell: {
    flex: 1,
    fontSize: 13,
    color: TEXT_COLOR,
    textAlign: "right",
  },
});
