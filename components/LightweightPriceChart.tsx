"use client";

import { useEffect, useRef } from "react";
import {
  CandlestickSeries, ColorType, createChart, createSeriesMarkers,
  CrosshairMode, LineSeries, LineStyle,
} from "lightweight-charts";
import type {
  IChartApi, IPriceLine, ISeriesApi, ISeriesMarkersPluginApi,
  MouseEventParams, SeriesMarker, Time, UTCTimestamp,
} from "lightweight-charts";
import { Annotation, Frame, Kind, Point, demoCandles } from "@/lib/chart-demo";

// Lightweight Charts™ by TradingView, Apache-2.0. See the package NOTICE.
// The synthetic series uses an internal time key for each numbered bar.
const DEMO_EPOCH = 1735689600;
const BAR_KEY_SECONDS = 60;
const timeFor = (index: number): UTCTimestamp =>
  (DEMO_EPOCH + index * BAR_KEY_SECONDS) as UTCTimestamp;
function indexFor(time: Time | undefined): number | null {
  if (typeof time !== "number") return null;
  return Math.round((time - DEMO_EPOCH) / BAR_KEY_SECONDS);
}
const colors: Record<Kind, string> = {
  support: "#20cfa5", resistance: "#f6ae6e", trend: "#88a6ff",
  buy: "#2bdaa5", sell: "#f87989",
};

type Props = {
  frame: Frame; start: number; end: number;
  annotations: Annotation[];
  first: Point | null; hover: Point | null;
  drawing: boolean;
  onPoint: (point: Point) => void;
  onHover: (point: Point | null) => void;
};

type ChartHandles = {
  chart: IChartApi;
  candles: ISeriesApi<"Candlestick">;
  markers: ISeriesMarkersPluginApi<Time>;
  priceLines: IPriceLine[];
  trends: ISeriesApi<"Line">[];
  draft: ISeriesApi<"Line">;
};

// Clip to displayed candles, including a trendline with both endpoints off screen.
// Clipping instead of adding extra time keys keeps the shared viewport deterministic.
function segment(a: Point, b: Point, start: number, end: number) {
  const [left, right] = a.index <= b.index ? [a, b] : [b, a];
  if (left.index === right.index) return [];
  const lo = Math.max(start, left.index), hi = Math.min(end, right.index);
  if (lo >= hi) return [];
  const priceAt = (i: number) =>
    left.price + (right.price - left.price) * (i - left.index) / (right.index - left.index);
  return [{ time: timeFor(lo), value: priceAt(lo) }, { time: timeFor(hi), value: priceAt(hi) }];
}

export default function LightweightPriceChart(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const handles = useRef<ChartHandles | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#0d1525" },
        textColor: "#a2b0c8",
        fontFamily: "Inter, system-ui, sans-serif",
        attributionLogo: true,
      },
      grid: { vertLines: { color: "#223049" }, horzLines: { color: "#25344d" } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: "#73829e" }, horzLine: { color: "#73829e" } },
      rightPriceScale: { borderColor: "#26334f", scaleMargins: { top: .15, bottom: .15 } },
      timeScale: {
        borderColor: "#26334f",
        lockVisibleTimeRangeOnResize: true,
        minBarSpacing: 0.5,
        tickMarkFormatter: (time: Time) => {
          const i = indexFor(time);
          return i === null ? "" : "#" + (i + 1);
        },
      },
      localization: {
        priceFormatter: (price: number) => price.toFixed(2),
        timeFormatter: (time: Time) => {
          const i = indexFor(time);
          return i === null ? "" : "Bar " + (i + 1);
        },
      },
      // TradeRoom's shared controls are authoritative. Native scrolling and zooming
      // would let clients drift from the educator's synchronized viewport.
      handleScroll: false,
      handleScale: false,
    });

    const candles = chart.addSeries(CandlestickSeries, {
      upColor: "#29c79c", downColor: "#e7687c",
      wickUpColor: "#29c79c", wickDownColor: "#e7687c",
      borderVisible: false, priceLineColor: "#8499c0",
      priceLineStyle: LineStyle.Dotted,
    });
    const markers = createSeriesMarkers(candles, []);
    const draft = chart.addSeries(LineSeries, {
      color: colors.trend, lineWidth: 2, lineStyle: LineStyle.Dashed,
      priceLineVisible: false, lastValueVisible: false,
      crosshairMarkerVisible: false, autoscaleInfoProvider: () => null,
    });
    const h: ChartHandles = { chart, candles, markers, draft, trends: [], priceLines: [] };
    handles.current = h;

    function pointFrom(param: MouseEventParams<Time>): Point | null {
      const { start, end } = latest.current;
      const index = indexFor(param.time);
      if (!param.point || index === null || index < start || index > end) return null;
      const price = candles.coordinateToPrice(param.point.y);
      if (price === null || !Number.isFinite(price) || price <= 0 || price >= 100000) return null;
      return { index, price: Math.round(price * 100) / 100 };
    }
    function click(param: MouseEventParams<Time>) {
      if (!latest.current.drawing) return;
      const point = pointFrom(param);
      if (point) latest.current.onPoint(point);
    }
    function move(param: MouseEventParams<Time>) {
      latest.current.onHover(pointFrom(param));
    }
    function leave() { latest.current.onHover(null); }
    chart.subscribeClick(click);
    chart.subscribeCrosshairMove(move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerleave", leave);
      chart.unsubscribeClick(click);
      chart.unsubscribeCrosshairMove(move);
      handles.current = null;
      chart.remove();
    };
  }, []);

  const { frame, start, end, annotations, first, hover } = props;
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    h.markers.setMarkers([]);
    h.draft.setData([]);
    h.priceLines.forEach(line => h.candles.removePriceLine(line));
    h.trends.forEach(series => h.chart.removeSeries(series));
    h.priceLines = [];
    h.trends = [];

    const values = demoCandles(frame).slice(start, end + 1);
    h.candles.setData(values.map((c, i) => ({ time: timeFor(start + i), ...c })));

    const markers: SeriesMarker<Time>[] = [];
    annotations.forEach(a => {
      if (a.kind === "support" || a.kind === "resistance") {
        h.priceLines.push(h.candles.createPriceLine({
          price: a.a.price, color: colors[a.kind], lineWidth: 2,
          lineStyle: LineStyle.Dashed, axisLabelVisible: true,
          title: a.kind === "support" ? "Support" : "Resistance",
        }));
      } else if (a.kind === "trend" && a.b) {
        const data = segment(a.a, a.b, start, end);
        if (data.length === 2) {
          const series = h.chart.addSeries(LineSeries, {
            color: colors.trend, lineWidth: 2, lastValueVisible: false, priceLineVisible: false,
            crosshairMarkerVisible: false, pointMarkersVisible: true,
            autoscaleInfoProvider: () => null,
          });
          series.setData(data);
          h.trends.push(series);
        }
      } else if ((a.kind === "buy" || a.kind === "sell") && a.a.index >= start && a.a.index <= end) {
        markers.push({
          id: a.id, time: timeFor(a.a.index), price: a.a.price,
          position: a.kind === "buy" ? "atPriceBottom" : "atPriceTop",
          shape: a.kind === "buy" ? "arrowUp" : "arrowDown",
          color: colors[a.kind], text: a.kind === "buy" ? "BUY" : "SELL",
        });
      }
    });
    markers.sort((a, b) => Number(a.time) - Number(b.time));
    h.markers.setMarkers(markers);
    // Leave plot-space on both sides so edge labels remain readable.
    const padding = Math.max(3, Math.ceil(values.length * .09));
    h.chart.timeScale().setVisibleLogicalRange({ from: -padding, to: values.length - 1 + padding });
  }, [frame, start, end, annotations]);

  useEffect(() => {
    const draft = handles.current?.draft;
    if (!draft) return;
    draft.setData(first && hover ? segment(first, hover, start, end) : []);
  }, [first, hover, start, end, annotations]);

  return <div ref={container} className={"lightweight-price-chart" + (props.drawing ? " drawing" : "")}
    role="img" aria-label="TradingView Lightweight Charts synthetic candlesticks with synchronized chart drawings"/>;
}
