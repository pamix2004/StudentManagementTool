import { ReactNode, Suspense } from "react";
import { getStatistics } from "@/lib/api/statistics";
import BarChart, { type BarChartDataset } from "@/components/features/BarChart";
import PieChart, { type PieSlice } from "@/components/features/PieChart";
import type { DayOfWeek, Statistics, TagUsage, WeekdayAverages } from "@/lib/types";

// Series colors for the charts, always used in this order (blue, orange, aqua).
// Checked for color-blind readability on the bg-sand card.
const SERIES_1 = "#2a78d6";
const SERIES_2 = "#eb6834";
const SERIES_3 = "#1baf7a";

// Priority / status colors, the same red-amber-green used for priorities in the rest of the app.
const HIGH_COLOR = "#b91c1c"; // red-700
const MEDIUM_COLOR = "#d97706"; // amber-600
const LOW_COLOR = "#15803d"; // green-700
const NONE_COLOR = "#a8a29e"; // stone-400

const DAYS: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const DAY_LABELS: string[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// How many tags are shown in the tag chart at most.
const MAX_TAGS_IN_CHART = 10;

// Slice colors for the tag share chart, always used in this order. More tags than colors
// are grouped into one gray "Other" slice, so two tags never share a color.
const PIE_COLORS: string[] = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6"];
const OTHER_COLOR = "#a8a29e"; // stone-400

function StatTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-md border border-peach bg-sand p-4">
      <p className="text-sm text-stone-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-stone-800">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{note}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-md border border-peach bg-sand p-4">
      <h2 className="mb-3 font-semibold text-stone-800">{title}</h2>
      {children}
    </section>
  );
}

function EmptyText({ text }: { text: string }) {
  return <p className="text-sm text-stone-500">{text}</p>;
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
    chart = (
      <BarChart
        labels={labels}
        datasets={datasets}
        horizontal={true}
        stacked={true}
        ariaLabel="Correct and incorrect answers in each deck"
      />
    );
  }

  let problematic: ReactNode;
  const card = flashcards.mostProblematicFlashcard;
  if (card === null) {
    problematic = <EmptyText text="No wrong answers yet." />;
  } else {
    problematic = (
      <p className="text-sm text-stone-800">
        <span className="font-medium">{card.front}</span>
        <span className="text-stone-600">
          {" "}
          ({card.deckTitle}) — {card.incorrectAnswers} wrong, {card.correctAnswers} correct
        </span>
      </p>
    );
  }

  return (
    <Section title="Flashcards — answers per deck">
      {chart}
      <h3 className="mb-1 mt-4 text-sm font-medium text-stone-600">Most problematic flashcard</h3>
      {problematic}
    </Section>
  );
}

function KanbanPrioritySection({ statistics }: { statistics: Statistics }) {
  const priority = statistics.kanban.cardsByPriority;

  if (statistics.kanban.cardCount === 0) {
    return (
      <Section title="Kanban — cards by priority">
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
    <Section title="Kanban — cards by priority">
      <BarChart
        labels={["High", "Medium", "Low", "No priority"]}
        datasets={datasets}
        horizontal={false}
        stacked={false}
        ariaLabel="Number of Kanban cards for each priority"
      />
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
    chart = (
      <BarChart
        labels={labels}
        datasets={datasets}
        horizontal={true}
        stacked={true}
        ariaLabel="Cards on each board, split into overdue and not overdue"
      />
    );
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
      <ul className="list-disc pl-5 text-sm text-red-700">
        {overLimitColumns.map(function (text) {
          return <li key={text}>{text}</li>;
        })}
      </ul>
    );
  }

  let overdueList: ReactNode;
  if (kanban.overdueCards.length === 0) {
    overdueList = <EmptyText text="No overdue cards." />;
  } else {
    overdueList = (
      <ul className="divide-y divide-peach text-sm">
        {kanban.overdueCards.map(function (card) {
          return (
            <li key={card.cardId} className="flex flex-wrap justify-between gap-2 py-1">
              <span className="text-stone-800">
                {card.title} <span className="text-stone-500">— {card.boardTitle} / {card.columnTitle}</span>
              </span>
              <span className="text-red-700">{formatDeadline(card.deadline)}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Section title="Kanban — cards per board">
      {chart}
      <h3 className="mb-1 mt-4 text-sm font-medium text-stone-600">Columns over WIP limit</h3>
      {overLimit}
      <h3 className="mb-1 mt-4 text-sm font-medium text-stone-600">Overdue cards</h3>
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
      <BarChart
        labels={DAY_LABELS}
        datasets={datasets}
        horizontal={false}
        stacked={false}
        ariaLabel="Number of calendar events on each day of the week"
      />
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

  if (usedTags.length === 0) {
    return (
      <Section title="Tags — where they are used">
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

  let title = "Tags — where they are used";
  if (statistics.tags.tags.length > MAX_TAGS_IN_CHART) {
    title = "Tags — where they are used (top " + MAX_TAGS_IN_CHART + ")";
  }

  return (
    <Section title={title}>
      <BarChart
        labels={labels}
        datasets={datasets}
        horizontal={true}
        stacked={true}
        ariaLabel="How often each tag is used in notes, Kanban cards and calendar events"
      />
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
      <PieChart slices={slices} ariaLabel="Share of each tag in all tag uses" />
    </Section>
  );
}

async function StatisticsContent() {
  const result = await getStatistics();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  const statistics = result.statistics;
  const kanban = statistics.kanban;

  let wipValue = "—";
  let wipNote = "No column has a WIP limit";
  if (kanban.totalWipLimit > 0) {
    wipValue = kanban.cardsInLimitedColumns + " / " + kanban.totalWipLimit;
    wipNote = "Cards in limited columns / total limit";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <FlashcardsSection statistics={statistics} />
        <KanbanPrioritySection statistics={statistics} />
        <KanbanBoardsSection statistics={statistics} />
        <div className="flex flex-col gap-4">
          <StatTile label="WIP limits" value={wipValue} note={wipNote} />
          <CalendarSection statistics={statistics} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TagShareSection statistics={statistics} />
        <TagsSection statistics={statistics} />
      </div>
    </div>
  );
}

export default function StatisticsPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Statistics</h1>
      <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
        <StatisticsContent />
      </Suspense>
    </div>
  );
}
