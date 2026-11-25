import { Stack } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ACCENT_COLOR,
  BACKGROUND_COLOR,
  BORDER_COLOR,
  CARD_COLOR,
  HIGH_COLOR,
  LOW_COLOR,
  MEDIUM_COLOR,
  NONE_COLOR,
  OTHER_COLOR,
  PIE_COLORS,
  SECONDARY_TEXT_COLOR,
  SERIES_1,
  SERIES_2,
  SERIES_3,
  TEXT_COLOR,
} from "@/components/statistics/chartColors";
import StatisticsBarChart, { type BarChartDataset } from "@/components/statistics/StatisticsBarChart";
import StatisticsPieChart, { type PieSlice } from "@/components/statistics/StatisticsPieChart";
import { getStatistics, type GetStatisticsResult } from "@/lib/api/statistics";
import type { DayOfWeek, Statistics, TagUsage, WeekdayAverages } from "@/lib/types";

const DAYS: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const DAY_LABELS: string[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// How many tags are shown in the tag bar chart at most.
const MAX_TAGS_IN_CHART = 10;

function StatTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileNote}>{note}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function EmptyText({ text }: { text: string }) {
  return <Text style={styles.emptyText}>{text}</Text>;
}

function SubHeading({ text }: { text: string }) {
  return <Text style={styles.subHeading}>{text}</Text>;
}

// "2026-11-05T18:00:00" -> "2026-11-05 18:00"
function formatDeadline(deadline: string): string {
  return deadline.substring(0, 10) + " " + deadline.substring(11, 16);
}

function weekdayValues(averages: WeekdayAverages): number[] {
  const values: number[] = [];
  for (const day of DAYS) {
    values.push(averages.averageEventsPerDay[day]);
  }
  return values;
}

function FlashcardsSection({ statistics }: { statistics: Statistics }) {
  const flashcards = statistics.flashcards;

  let chart: ReactNode;
  if (flashcards.decks.length === 0) {
    chart = <EmptyText text="No decks yet." />;
  } else {
    const labels: string[] = [];
    const correct: number[] = [];
    const incorrect: number[] = [];
    for (const deck of flashcards.decks) {
      labels.push(deck.title);
      correct.push(deck.correctAnswers);
      incorrect.push(deck.incorrectAnswers);
    }
    const datasets: BarChartDataset[] = [
      { label: "Correct answers", values: correct, colors: [SERIES_1] },
      { label: "Incorrect answers", values: incorrect, colors: [SERIES_2] },
    ];
    chart = <StatisticsBarChart labels={labels} datasets={datasets} stacked={true} />;
  }

  let problematic: ReactNode;
  const card = flashcards.mostProblematicFlashcard;
  if (card === null) {
    problematic = <EmptyText text="No wrong answers yet." />;
  } else {
    problematic = (
      <Text style={styles.bodyText}>
        <Text style={styles.bold}>{card.front}</Text>
        <Text style={styles.secondaryText}>
          {" "}
          ({card.deckTitle}) — {card.incorrectAnswers} wrong, {card.correctAnswers} correct
        </Text>
      </Text>
    );
  }

  return (
    <Section title="Flashcards — answers per deck">
      {chart}
      <SubHeading text="Most problematic flashcard" />
      {problematic}
    </Section>
  );
}

function KanbanPrioritySection({ statistics }: { statistics: Statistics }) {
  const title = "Kanban — cards by priority";
  const priority = statistics.kanban.cardsByPriority;

  if (statistics.kanban.cardCount === 0) {
    return (
      <Section title={title}>
        <EmptyText text="No cards yet." />
      </Section>
    );
  }

  const datasets: BarChartDataset[] = [
    {
      label: "Cards",
      values: [priority.high, priority.medium, priority.low, priority.none],
      colors: [HIGH_COLOR, MEDIUM_COLOR, LOW_COLOR, NONE_COLOR],
    },
  ];

  return (
    <Section title={title}>
      <StatisticsBarChart labels={["High", "Medium", "Low", "None"]} datasets={datasets} stacked={false} />
    </Section>
  );
}

function KanbanBoardsSection({ statistics }: { statistics: Statistics }) {
  const kanban = statistics.kanban;

  let chart: ReactNode;
  if (kanban.boards.length === 0) {
    chart = <EmptyText text="No boards yet." />;
  } else {
    const labels: string[] = [];
    const onTime: number[] = [];
    const overdue: number[] = [];
    for (const board of kanban.boards) {
      labels.push(board.title);
      onTime.push(board.cardCount - board.overdueCardCount);
      overdue.push(board.overdueCardCount);
    }
    const datasets: BarChartDataset[] = [
      { label: "Not overdue", values: onTime, colors: [SERIES_1] },
      { label: "Overdue", values: overdue, colors: [HIGH_COLOR] },
    ];
    chart = <StatisticsBarChart labels={labels} datasets={datasets} stacked={true} />;
  }

  // Columns that have more cards than their WIP limit allows.
  const overLimitColumns: string[] = [];
  for (const board of kanban.boards) {
    for (const column of board.columns) {
      if (column.overWipLimit) {
        overLimitColumns.push(board.title + " / " + column.title + " (" + column.cardCount + "/" + column.wipLimit + ")");
      }
    }
  }

  let overLimit: ReactNode;
  if (overLimitColumns.length === 0) {
    overLimit = <EmptyText text="No column is over its WIP limit." />;
  } else {
    overLimit = (
      <View>
        {overLimitColumns.map(function (text) {
          return (
            <Text key={text} style={styles.errorText}>
              • {text}
            </Text>
          );
        })}
      </View>
    );
  }

  let overdueList: ReactNode;
  if (kanban.overdueCards.length === 0) {
    overdueList = <EmptyText text="No overdue cards." />;
  } else {
    overdueList = (
      <View>
        {kanban.overdueCards.map(function (card) {
          return (
            <View key={card.cardId} style={styles.listRow}>
              <Text style={styles.bodyText}>
                {card.title}
                <Text style={styles.secondaryText}>
                  {" "}
                  — {card.boardTitle} / {card.columnTitle}
                </Text>
              </Text>
              <Text style={styles.errorText}>{formatDeadline(card.deadline)}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <Section title="Kanban — cards per board">
      {chart}
      <SubHeading text="Columns over WIP limit" />
      {overLimit}
      <SubHeading text="Overdue cards" />
      {overdueList}
    </Section>
  );
}

function CalendarSection({ statistics }: { statistics: Statistics }) {
  const calendar = statistics.calendar;

  const datasets: BarChartDataset[] = [
    { label: "This week", values: weekdayValues(calendar.thisWeek), colors: [SERIES_1] },
    { label: "Next week", values: weekdayValues(calendar.nextWeek), colors: [SERIES_2] },
    { label: "Next 6 months (average)", values: weekdayValues(calendar.nextSixMonths), colors: [SERIES_3] },
  ];

  return (
    <Section title="Calendar — events per day of the week">
      <StatisticsBarChart labels={DAY_LABELS} datasets={datasets} stacked={false} />
    </Section>
  );
}

function TagShareSection({ statistics }: { statistics: Statistics }) {
  const title = "Tags — share of all uses";

  if (statistics.tags.totalUsages === 0) {
    return (
      <Section title={title}>
        <EmptyText text="No tags are used yet." />
      </Section>
    );
  }

  // Tags come sorted from the most used. If there are more used tags than colors,
  // the last color slot becomes "Other" and collects the rest.
  const usedTags: TagUsage[] = [];
  for (const tag of statistics.tags.tags) {
    if (tag.totalCount > 0) {
      usedTags.push(tag);
    }
  }

  let ownSliceCount = usedTags.length;
  if (usedTags.length > PIE_COLORS.length) {
    ownSliceCount = PIE_COLORS.length - 1;
  }

  const slices: PieSlice[] = [];
  for (let i = 0; i < ownSliceCount; i++) {
    const tag = usedTags[i];
    slices.push({ label: tag.name, percent: tag.percentOfAllUsages, count: tag.totalCount, color: PIE_COLORS[i] });
  }

  if (ownSliceCount < usedTags.length) {
    let otherPercent = 0;
    let otherCount = 0;
    for (let i = ownSliceCount; i < usedTags.length; i++) {
      otherPercent = otherPercent + usedTags[i].percentOfAllUsages;
      otherCount = otherCount + usedTags[i].totalCount;
    }
    const otherTagCount = usedTags.length - ownSliceCount;
    slices.push({ label: "Other (" + otherTagCount + " tags)", percent: otherPercent, count: otherCount, color: OTHER_COLOR });
  }

  return (
    <Section title={title}>
      <StatisticsPieChart slices={slices} totalCount={statistics.tags.totalUsages} />
    </Section>
  );
}

function TagsSection({ statistics }: { statistics: Statistics }) {
  // Tags come sorted from the most used, so the first ones with any usage are taken.
  const usedTags: TagUsage[] = [];
  for (const tag of statistics.tags.tags) {
    if (tag.totalCount > 0 && usedTags.length < MAX_TAGS_IN_CHART) {
      usedTags.push(tag);
    }
  }

  let title = "Tags — where they are used";
  if (statistics.tags.tags.length > MAX_TAGS_IN_CHART) {
    title = "Tags — where they are used (top " + MAX_TAGS_IN_CHART + ")";
  }

  if (usedTags.length === 0) {
    return (
      <Section title={title}>
        <EmptyText text="No tags are used yet." />
      </Section>
    );
  }

  const labels: string[] = [];
  const notes: number[] = [];
  const cards: number[] = [];
  const events: number[] = [];
  for (const tag of usedTags) {
    labels.push(tag.name);
    notes.push(tag.noteCount);
    cards.push(tag.kanbanCardCount);
    events.push(tag.calendarEventCount);
  }
  const datasets: BarChartDataset[] = [
    { label: "Notes", values: notes, colors: [SERIES_1] },
    { label: "Kanban cards", values: cards, colors: [SERIES_2] },
    { label: "Calendar events", values: events, colors: [SERIES_3] },
  ];

  return (
    <Section title={title}>
      <StatisticsBarChart labels={labels} datasets={datasets} stacked={true} />
    </Section>
  );
}

function StatisticsContent({ statistics }: { statistics: Statistics }) {
  const kanban = statistics.kanban;

  let wipValue = "—";
  let wipNote = "No column has a WIP limit";
  if (kanban.totalWipLimit > 0) {
    wipValue = kanban.cardsInLimitedColumns + " / " + kanban.totalWipLimit;
    wipNote = "Cards in limited columns / total limit";
  }

  return (
    <View style={styles.contentColumn}>
      <View style={styles.tileGrid}>
        <StatTile
          label="Flashcards"
          value={String(statistics.flashcards.flashcardCount)}
          note={statistics.flashcards.deckCount + " decks, " + statistics.flashcards.neverAnsweredCount + " never answered"}
        />
        <StatTile
          label="Kanban cards"
          value={String(kanban.cardCount)}
          note={kanban.boardCount + " boards, " + kanban.overdueCardCount + " overdue"}
        />
        <StatTile
          label="Calendar events"
          value={String(statistics.calendar.eventCountNextSixMonths)}
          note="In the next 6 months"
        />
        <StatTile
          label="Notes"
          value={String(statistics.notes.noteCount)}
          note={"Average length " + Math.round(statistics.notes.averageBodyLength) + " characters"}
        />
      </View>

      <FlashcardsSection statistics={statistics} />
      <KanbanPrioritySection statistics={statistics} />
      <KanbanBoardsSection statistics={statistics} />
      <View style={styles.tileGrid}>
        <StatTile label="WIP limits" value={wipValue} note={wipNote} />
      </View>
      <CalendarSection statistics={statistics} />
      <TagShareSection statistics={statistics} />
      <TagsSection statistics={statistics} />
    </View>
  );
}

// Shows the statistics of the user as charts, the same ones as on the website.
export default function StatisticsScreen() {
  const insets = useSafeAreaInsets();

  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  function showLoadedStatistics(result: GetStatisticsResult) {
    if (result.ok) {
      setStatistics(result.statistics);
      setLoadError(null);
    } else {
      setLoadError(result.message);
    }
  }

  // Load once when the screen opens.
  useEffect(() => {
    getStatistics().then((result) => {
      showLoadedStatistics(result);
      setIsLoading(false);
    });
  }, []);

  // Pull to refresh, the statistics are counted again by the backend on every request.
  async function handleRefresh() {
    setIsRefreshing(true);
    showLoadedStatistics(await getStatistics());
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    showLoadedStatistics(await getStatistics());
    setIsLoading(false);
  }

  let body: ReactNode;
  if (isLoading) {
    body = (
      <View style={styles.centered}>
        <ActivityIndicator color={ACCENT_COLOR} />
      </View>
    );
  } else if (loadError !== null || statistics === null) {
    let message = "Could not load statistics.";
    if (loadError !== null) {
      message = loadError;
    }
    body = (
      <View style={styles.centered}>
        <Text style={styles.heading}>Could not load statistics</Text>
        <Text style={styles.message}>{message}</Text>
        <Pressable style={styles.button} onPress={handleRetry}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  } else {
    body = (
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={[ACCENT_COLOR]} />}
      >
        <StatisticsContent statistics={statistics} />
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Statistics" }} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: TEXT_COLOR,
  },
  message: {
    fontSize: 16,
    color: SECONDARY_TEXT_COLOR,
    textAlign: "center",
  },
  content: {
    padding: 16,
  },
  contentColumn: {
    gap: 12,
  },
  // Two tiles per row.
  tileGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  tile: {
    flexGrow: 1,
    flexBasis: "45%",
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    backgroundColor: CARD_COLOR,
    padding: 12,
  },
  tileLabel: {
    fontSize: 13,
    color: SECONDARY_TEXT_COLOR,
  },
  tileValue: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: "700",
    color: TEXT_COLOR,
  },
  tileNote: {
    marginTop: 2,
    fontSize: 12,
    color: SECONDARY_TEXT_COLOR,
  },
  section: {
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    backgroundColor: CARD_COLOR,
    padding: 12,
    // Charts scroll sideways inside the card instead of sticking out of it.
    overflow: "hidden",
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 16,
    fontWeight: "600",
    color: TEXT_COLOR,
  },
  subHeading: {
    marginTop: 16,
    marginBottom: 4,
    fontSize: 13,
    fontWeight: "600",
    color: SECONDARY_TEXT_COLOR,
  },
  emptyText: {
    fontSize: 14,
    color: SECONDARY_TEXT_COLOR,
  },
  bodyText: {
    fontSize: 14,
    color: TEXT_COLOR,
  },
  secondaryText: {
    color: SECONDARY_TEXT_COLOR,
  },
  bold: {
    fontWeight: "600",
  },
  errorText: {
    fontSize: 14,
    color: HIGH_COLOR,
  },
  listRow: {
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
    paddingVertical: 6,
    gap: 2,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: ACCENT_COLOR,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
