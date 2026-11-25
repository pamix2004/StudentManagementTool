"use client";

// Client Component: Chart.js draws on a <canvas>, which only exists in the browser.

import { useEffect, useRef } from "react";
import { ArcElement, Chart, DoughnutController, Legend, Tooltip, type ChartConfiguration, type TooltipItem } from "chart.js";

// Chart.js only ships the parts that are registered, so only the doughnut chart is loaded here.
Chart.register(DoughnutController, ArcElement, Tooltip, Legend);

export type PieSlice = {
  label: string;
  // Share of the whole in percent (0-100).
  percent: number;
  // Raw number behind the percentage, shown in the tooltip and the table.
  count: number;
  color: string;
};

// Colors from the app palette (app/globals.css) and Tailwind's stone scale.
const SURFACE_COLOR = "#fff2db"; // bg-sand, the card the chart sits on
const BORDER_COLOR = "#ffe5bf"; // border-peach
const TEXT_COLOR = "#57534e"; // text-stone-600
const TITLE_COLOR = "#292524"; // text-stone-800

export default function PieChart({ slices, ariaLabel }: { slices: PieSlice[]; ariaLabel: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // The chart is created after the canvas is mounted and destroyed when the data changes
  // or the component unmounts, otherwise Chart.js complains that the canvas is already in use.
  useEffect(
    function () {
      const canvas = canvasRef.current;
      if (canvas === null) {
        return;
      }

      // Respect the "reduce motion" system setting: no animation then.
      const reduceMotion: boolean = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let animationDuration = 250;
      if (reduceMotion) {
        animationDuration = 0;
      }

      const labels: string[] = [];
      const values: number[] = [];
      const colors: string[] = [];
      for (const slice of slices) {
        labels.push(slice.label + " (" + slice.percent.toFixed(1) + "%)");
        values.push(slice.percent);
        colors.push(slice.color);
      }

      const config: ChartConfiguration<"doughnut"> = {
        type: "doughnut",
        data: {
          labels: labels,
          datasets: [
            {
              data: values,
              backgroundColor: colors,
              // A border in the card color leaves a small gap between the slices.
              borderColor: SURFACE_COLOR,
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "55%",
          animation: { duration: animationDuration, easing: "easeOutQuad" },
          font: { family: getComputedStyle(document.body).fontFamily },
          plugins: {
            legend: {
              position: "right",
              labels: { color: TEXT_COLOR, boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 2 },
            },
            // Light tooltip so it fits the light theme (the Chart.js default is black).
            tooltip: {
              backgroundColor: "#fffaf3",
              borderColor: BORDER_COLOR,
              borderWidth: 1,
              titleColor: TITLE_COLOR,
              bodyColor: TEXT_COLOR,
              padding: 8,
              callbacks: {
                label: function (item: TooltipItem<"doughnut">): string {
                  const slice = slices[item.dataIndex];
                  return slice.percent.toFixed(1) + "% (" + slice.count + " uses)";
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
    [slices]
  );

  return (
    <div>
      <div className="relative h-64 w-full">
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
                <th className="py-1 pr-4 font-medium">Tag</th>
                <th className="py-1 pr-4 font-medium">Uses</th>
                <th className="py-1 pr-4 font-medium">Share</th>
              </tr>
            </thead>
            <tbody>
              {slices.map(function (slice) {
                return (
                  <tr key={slice.label} className="border-b border-peach last:border-b-0">
                    <td className="py-1 pr-4 text-stone-800">{slice.label}</td>
                    <td className="py-1 pr-4 text-stone-800">{slice.count}</td>
                    <td className="py-1 pr-4 text-stone-800">{slice.percent.toFixed(1)}%</td>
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
