import { init, type ECharts, type EChartsOption } from "echarts";
import { useEffect, useRef } from "react";
import { distributionAnnotations } from "../../shared/distribution-annotations";
import {
  GRADE_PASS_CUTOFF,
  pointCloudJitter,
  raincloudAxisPercent,
} from "../../shared/grade-distribution";
import { formatGradePercent, goalMarkAxisPercent } from "../../shared/grades";
import type { MarkContributionPoint } from "../../shared/mark-contributions";
import { categoryPointColour } from "../category-point-colours";
import { chartColours, type ChartColours } from "../chart-colours";
import { pointCloudReferenceMarkLines } from "../distribution-mark-style";
import { escapeHtml, readNumber } from "../work-distribution-tooltip";
import "./MarkPointCloudChart.css";

const JITTER_CENTRE = 0;
const JITTER_SPREAD = 0.7;
const SYMBOL_SIZE_MIN = 8;
const SYMBOL_SIZE_MAX = 28;

export function MarkPointCloudChart({
  points,
  categoryOrder,
  courseAverage,
  goalMark,
}: {
  points: Array<MarkContributionPoint>;
  categoryOrder: Array<number>;
  courseAverage: number | null;
  goalMark: number | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | null>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const chart = init(container);
    chartRef.current = chart;
    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(
      echartsOption(points, categoryOrder, courseAverage, goalMark, chartColours()),
      true,
    );
  }, [points, categoryOrder, courseAverage, goalMark]);

  return (
    <div
      ref={containerRef}
      className="mark-point-cloud-chart"
      role="img"
      aria-label={chartAriaLabel(goalMark, courseAverage)}
    />
  );
}

function echartsOption(
  points: Array<MarkContributionPoint>,
  categoryOrder: Array<number>,
  courseAverage: number | null,
  goalMark: number | null,
  colours: ChartColours,
): EChartsOption {
  const annotations = distributionAnnotations(GRADE_PASS_CUTOFF, undefined, goalMark);
  const averageAxis =
    courseAverage === null || !Number.isFinite(courseAverage)
      ? null
      : raincloudAxisPercent(courseAverage);
  const offsets = pointCloudJitter(points);
  const colourByCategory = new Map(
    categoryOrder.map((categoryId, index) => [categoryId, categoryPointColour(index)]),
  );

  return {
    textStyle: {
      color: colours.text,
      fontFamily: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
    grid: {
      left: 8,
      right: 24,
      top: 28,
      bottom: 36,
      containLabel: true,
    },
    tooltip: {
      trigger: "item",
      backgroundColor: colours.tooltip,
      borderColor: colours.grid,
      textStyle: {
        color: colours.text,
        fontFamily: '"Segoe UI", "Helvetica Neue", sans-serif',
      },
      formatter: (params) => pointTooltipHtml(params, points),
    },
    xAxis: {
      type: "value",
      min: 0,
      max: 100,
      interval: 10,
      name: "Grade (%)",
      nameLocation: "middle",
      nameGap: 28,
      axisLabel: { formatter: "{value}%" },
      splitLine: { lineStyle: { color: colours.grid } },
    },
    yAxis: {
      type: "value",
      min: -1.2,
      max: 1.2,
      show: false,
    },
    series: [
      {
        type: "scatter",
        data: points.map((point, index) => ({
          value: [
            raincloudAxisPercent(point.percent),
            JITTER_CENTRE + (offsets[index] ?? 0) * JITTER_SPREAD,
          ],
          symbolSize: contributionSymbolSize(point.contribution),
          itemStyle: {
            color: colourByCategory.get(point.categoryId) ?? colours.density,
          },
        })),
        markLine: {
          symbol: "none",
          data: pointCloudReferenceMarkLines(annotations, colours, averageAxis),
          label: {
            color: colours.text,
            fontFamily: '"Segoe UI", "Helvetica Neue", sans-serif',
          },
          emphasis: { disabled: true },
        },
      },
    ],
  };
}

function pointTooltipHtml(params: unknown, points: Array<MarkContributionPoint>): string {
  const dataIndex = readNumber(params, "dataIndex");
  const point = dataIndex === null ? undefined : points[dataIndex];

  if (!point) {
    return "";
  }

  const scope = point.subcategoryName
    ? `${point.categoryName} · ${point.subcategoryName}`
    : point.categoryName;

  return [
    `<strong>${escapeHtml(point.workName)}</strong>`,
    escapeHtml(scope),
    `Grade ${escapeHtml(formatGradePercent(point.percent))}`,
    `Contribution ${escapeHtml(formatContributionPercent(point.contribution))}`,
  ].join("<br/>");
}

function chartAriaLabel(goalMark: number | null, courseAverage: number | null): string {
  const goalText =
    goalMarkAxisPercent(goalMark) === null
      ? ""
      : `, course goal at ${formatGradePercent(goalMark)}`;
  const averageText =
    courseAverage === null || !Number.isFinite(courseAverage)
      ? ""
      : `, course average at ${formatGradePercent(courseAverage)}`;

  return `Point cloud of this student's countable marks by grade and course contribution${goalText}${averageText}`;
}

function contributionSymbolSize(contribution: number): number {
  const share = Number.isFinite(contribution) ? Math.min(1, Math.max(0, contribution)) : 0;
  return SYMBOL_SIZE_MIN + Math.sqrt(share) * (SYMBOL_SIZE_MAX - SYMBOL_SIZE_MIN);
}

function formatContributionPercent(contribution: number): string {
  if (!Number.isFinite(contribution)) {
    return "—";
  }

  return `${(contribution * 100).toFixed(1)}% of final grade`;
}
