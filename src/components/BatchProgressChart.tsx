/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Activity, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

export interface BatchQueueChartItem {
  id: string;
  name: string;
  status: 'pending' | 'uploading' | 'converting' | 'done' | 'error';
  result?: {
    pages: number;
    fileSize: number;
    durationMs: number;
  };
}

interface BatchProgressChartProps {
  items: BatchQueueChartItem[];
  isRunning: boolean;
  progress: { current: number; total: number };
  theme?: 'dark' | 'light';
}

export const BatchProgressChart: React.FC<BatchProgressChartProps> = ({
  items,
  isRunning,
  progress,
  theme = 'dark',
}) => {
  const isDark = theme === 'dark';
  const colors = useMemo(
    () => ({
      done: '#10b981', // emerald-500
      active: '#6366f1', // indigo-500
      error: '#f43f5e', // rose-500
      pending: isDark ? '#1e293b' : '#cbd5e1', // slate-800 vs slate-300
    }),
    [isDark]
  );

  const tooltipStyle = useMemo(
    () => ({
      backgroundColor: isDark ? '#0f172a' : '#ffffff',
      borderColor: isDark ? '#334155' : '#cbd5e1',
      borderRadius: '8px',
      fontSize: '10px',
      padding: '4px 8px',
      color: isDark ? '#e2e8f0' : '#0f172a',
      boxShadow: isDark ? 'none' : '0 4px 12px rgba(15, 23, 42, 0.08)',
    }),
    [isDark]
  );

  const stats = useMemo(() => {
    const total = items.length;
    const done = items.filter((i) => i.status === 'done').length;
    const active = items.filter((i) => i.status === 'uploading' || i.status === 'converting').length;
    const error = items.filter((i) => i.status === 'error').length;
    const pending = items.filter((i) => i.status === 'pending').length;

    const processed = done + error;
    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;
    const processedRate = total > 0 ? Math.round((processed / total) * 100) : 0;

    const donePct = total > 0 ? Number(((done / total) * 100).toFixed(1)) : 0;
    const activePct = total > 0 ? Number(((active / total) * 100).toFixed(1)) : 0;
    const errorPct = total > 0 ? Number(((error / total) * 100).toFixed(1)) : 0;
    const pendingPct = Math.max(0, Number((100 - donePct - activePct - errorPct).toFixed(1)));

    const durations = items
      .map((i) => i.result?.durationMs)
      .filter((d): d is number => typeof d === 'number' && d > 0);
    const avgDurationMs =
      durations.length > 0
        ? Math.round(durations.reduce((acc, cur) => acc + cur, 0) / durations.length)
        : null;

    return {
      total,
      done,
      active,
      error,
      pending,
      processed,
      completionRate,
      processedRate,
      donePct,
      activePct,
      errorPct,
      pendingPct,
      avgDurationMs,
    };
  }, [items]);

  const progressBarData = useMemo(
    () => [
      {
        name: 'Batch Progress',
        Completed: stats.donePct,
        Active: stats.activePct,
        Failed: stats.errorPct,
        Remaining: stats.pendingPct,
      },
    ],
    [stats]
  );

  const completionPieData = useMemo(() => {
    const slices = [
      { name: 'Completed', value: stats.done, color: colors.done },
      { name: 'Processing', value: stats.active, color: colors.active },
      { name: 'Failed', value: stats.error, color: colors.error },
      { name: 'Pending', value: stats.pending, color: colors.pending },
    ].filter((s) => s.value > 0);

    if (slices.length === 0) {
      return [{ name: 'Pending', value: 1, color: colors.pending }];
    }
    return slices;
  }, [stats, colors]);

  if (items.length <= 1 && !isRunning) {
    return null;
  }

  const activeItem = items.find((i) => i.status === 'uploading' || i.status === 'converting');

  return (
    <div
      data-testid="batch-progress-chart"
      className="p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs dark:shadow-inner"
    >
      {/* Header + Live Overall Progress Percentage */}
      <div className="flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
          <Activity
            className={`w-3.5 h-3.5 ${
              isRunning
                ? 'text-indigo-600 dark:text-indigo-400 animate-pulse'
                : stats.processed === stats.total && stats.total > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          />
          <span>Batch Analytics</span>
          {isRunning ? (
            <span className="px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-[9px] font-mono tabular-nums">
              {progress.current}/{progress.total || stats.total}
            </span>
          ) : stats.processed === stats.total && stats.total > 0 ? (
            <span className="px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[9px] font-mono">
              Complete
            </span>
          ) : (
            <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-transparent text-[9px] font-mono">
              Queued
            </span>
          )}
        </div>
        <div className="font-mono tabular-nums text-[11px] font-bold text-slate-900 dark:text-slate-200">
          {stats.processedRate}%{' '}
          <span className="text-[10px] font-normal text-slate-600 dark:text-slate-400">
            ({stats.processed}/{stats.total})
          </span>
        </div>
      </div>

      {/* 1. Recharts Stacked Horizontal Progress Bar */}
      <div className="space-y-1">
        <div className="w-full h-5 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 px-0.5 flex items-center">
          <ResponsiveContainer width="100%" height={16} minWidth={0} initialDimension={{ width: 320, height: 16 }}>
            <BarChart
              data={progressBarData}
              layout="vertical"
              margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
              barSize={12}
            >
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip
                cursor={false}
                contentStyle={tooltipStyle}
                formatter={(value: any, name: any) => [`${value}%`, String(name)]}
              />
              <Bar
                dataKey="Completed"
                stackId="batch"
                fill={colors.done}
                isAnimationActive={false}
                radius={
                  stats.active === 0 && stats.error === 0 && stats.pending === 0
                    ? [4, 4, 4, 4]
                    : [4, 0, 0, 4]
                }
              />
              <Bar
                dataKey="Active"
                stackId="batch"
                fill={colors.active}
                isAnimationActive={false}
              />
              <Bar
                dataKey="Failed"
                stackId="batch"
                fill={colors.error}
                isAnimationActive={false}
              />
              <Bar
                dataKey="Remaining"
                stackId="batch"
                fill={colors.pending}
                isAnimationActive={false}
                radius={
                  stats.done === 0 && stats.active === 0 && stats.error === 0
                    ? [4, 4, 4, 4]
                    : [0, 4, 4, 0]
                }
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {activeItem && (
          <div className="text-[10px] text-indigo-700 dark:text-indigo-300 truncate flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-ping shrink-0" />
            <span className="truncate">
              {activeItem.status === 'uploading' ? 'Uploading' : 'Converting'}: {activeItem.name}
            </span>
          </div>
        )}
      </div>

      {/* 2. Recharts Completion Rate Donut Chart + Metrics Breakdown */}
      <div className="flex items-center gap-3 pt-1 border-t border-slate-200 dark:border-slate-800/80">
        <div className="w-24 h-24 relative shrink-0 flex items-center justify-center">
          <ResponsiveContainer width="100%" height={96} minWidth={0} initialDimension={{ width: 96, height: 96 }}>
            <PieChart>
              <Pie
                data={completionPieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={27}
                outerRadius={39}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                paddingAngle={completionPieData.length > 1 ? 2 : 0}
                isAnimationActive={false}
              >
                {completionPieData.map((entry, idx) => (
                  <Cell key={`slice-${idx}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: any, name: any) => [
                  `${value} file${Number(value) === 1 ? '' : 's'}`,
                  String(name),
                ]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white leading-none">
              {stats.completionRate}%
            </span>
            <span className="text-[8px] uppercase tracking-wider text-slate-600 dark:text-slate-400 mt-0.5">
              Success
            </span>
          </div>
        </div>

        {/* Status Legend & Speed Metrics */}
        <div className="flex-1 min-w-0 grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
            <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Done</span>
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{stats.done}</span>
          </div>

          <div className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
            <span className="flex items-center gap-1 text-indigo-700 dark:text-indigo-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-indigo-500 dark:bg-indigo-400 shrink-0" />
              <span>Active</span>
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{stats.active}</span>
          </div>

          <div className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
            <span className="flex items-center gap-1 text-rose-700 dark:text-rose-300 font-medium">
              <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Failed</span>
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{stats.error}</span>
          </div>

          <div className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
            <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400 font-medium">
              <Clock className="w-3 h-3 text-slate-500 shrink-0" />
              <span>Pending</span>
            </span>
            <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">{stats.pending}</span>
          </div>

          {stats.avgDurationMs !== null && (
            <div className="col-span-2 px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-[9px] text-slate-600 dark:text-slate-400">
              <span>Avg. render time</span>
              <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                {stats.avgDurationMs} ms/file
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
