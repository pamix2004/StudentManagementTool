"use client";

// Client Component: Chart.js draws on a <canvas>, which only exists in the browser.

import { useEffect, useRef } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
  type ChartConfiguration,
  type TooltipItem,
} from "chart.js";

// Chart.js only ships the parts that are registered, so only bar charts are loaded here.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export type BarChartDataset = {
  label: string;
  values: number[];
  // One color for the whole series, or one color per bar (same length as values).
  colors: string[];
};

// Colors from the app palette (app/globals.css) and Tailwind's stone scale.
const SURFACE_COLOR = "#fff2db"; // bg-sand, the card the chart sits on
const GRID_COLOR = "#ffe5bf"; // border-peach
const TEXT_COLOR = "#57534e"; // text-stone-600
const TITLE_COLOR = "#292524"; // text-stone-800

function formatNumber(value: number): string {
  if (Number.isInteger(value)) {
    return String(value);
  }
  return value.toFixed(2);
}

export default function BarChart({
  labels,
  datasets,
  horizontal,
  stacked,
  ariaLabel,
}: {
  labels: string[];
  datasets: BarChartDataset[];
  // true = bars go from left to right (good for long names like deck titles).
  horizontal: boolean;
  // true = the datasets are drawn on top of each other in one bar.
  stacked: boolean;
  // Short description of the chart for screen readers.
  ariaLabel: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // The chart is created after the canvas is mounted and destroyed when the data changes
  // or the component unmounts, otherwise Chart.js complains that the canvas is already in use.
  useEffect(
    function () {
      const canvas = canvasRef.current;
      if (canvas === null) {
        return;
      }

      // Respect the "reduce motion" system setting: no grow-in animation then.
      const reduceMotion: boolean = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let animationDuration = 250;
      if (reduceMotion) {
        animationDuration = 0;
      }

      const chartDatasets = [];
      for (const dataset of datasets) {
        let backgroundColor: string | string[];
        if (dataset.colors.length === 1) {
          backgroundColor = dataset.colors[0];
        } else {
          backgroundColor = dataset.colors;
        }
        chartDatasets.push({
          label: dataset.label,
          data: dataset.values,
          backgroundColor: backgroundColor,
          // A thin border in the card color leaves a small gap between stacked segments.
          borderColor: SURFACE_COLOR,
          borderWidth: 1,
          borderRadius: 4,
          maxBarThickness: 32,
        });
      }

      let indexAxis: "x" | "y" = "x";
      if (horizontal) {
        indexAxis = "y";
      }

      // The legend is only needed when there is more than one series.
      const showLegend: boolean = datasets.length > 1;

      const config: ChartConfiguration<"bar"> = {
        type: "bar",
        data: { labels: labels, datasets: chartDatasets },
        options: {
          indexAxis: indexAxis,
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: animationDuration, easing: "easeOutQuad" },
          font: { family: getComputedStyle(document.body).fontFamily },
          scales: {
            x: {
              stacked: stacked,
              beginAtZero: true,
              grid: { color: GRID_COLOR, display: horizontal },
              ticks: { color: TEXT_COLOR },
              border: { display: false },
            },
            y: {
              stacked: stacked,
              beginAtZero: true,
              grid: { color: GRID_COLOR, display: !horizontal },
              ticks: { color: TEXT_COLOR },
              border: { display: false },
            },
          },
          plugins: {
            legend: {
              display: showLegend,
              position: "top",
              align: "start",
              labels: { color: TEXT_COLOR, boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 2 },
            },
            // Light tooltip so it fits the light theme (the Chart.js default is black).
            tooltip: {
              backgroundColor: "#fffaf3",
              borderColor: GRID_COLOR,
              borderWidth: 1,
              titleColor: TITLE_COLOR,
              bodyColor: TEXT_COLOR,
              padding: 8,
              callbacks: {
                label: function (item: TooltipItem<"bar">): string {
                  let value: number | null;
                  if (horizontal) {
                    value = item.parsed.x;
                  } else {
                    value = item.parsed.y;
                  }
                  if (value === null) {
                    return item.dataset.label + ": -";
                  }
                  return item.dataset.label + ": " + formatNumber(value);
                },
              },
            },
          },
        },
      };

      const chart = new Chart(canvas, config);
      return function () {
        chart.destroy();
      };
    },
    [labels, datasets, horizontal, stacked]
  );

  // Horizontal charts grow with the number of rows so long lists do not get squashed.
  let height = 260;
  if (horizontal) {
    height = Math.max(140, labels.length * 36 + 60);
  }

  return (
    <div>
      <div className="relative w-full" style={{ height: height }}>
        <canvas ref={canvasRef} role="img" aria-label={ariaLabel} />
      </div>

      {/* The same numbers as a table, for readers who cannot tell the colors apart. */}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-stone-600 transition-colors duration-200 hover:text-stone-800">
          Show as table
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-peach text-stone-600">
                <th className="py-1 pr-4 font-medium"></th>
                {datasets.map(function (dataset) {
                  return (
                    <th key={dataset.label} className="py-1 pr-4 font-medium">
                      {dataset.label}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {labels.map(function (label, rowIndex) {
                return (
                  <tr key={label + rowIndex} className="border-b border-peach last:border-b-0">
                    <td className="py-1 pr-4 text-stone-800">{label}</td>
                    {datasets.map(function (dataset) {
                      return (
                        <td key={dataset.label} className="py-1 pr-4 text-stone-800">
                          {formatNumber(dataset.values[rowIndex])}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
