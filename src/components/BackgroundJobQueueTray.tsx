/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Ban,
  Loader2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  X,
} from 'lucide-react';
import type { StudioToolResult } from './studioToolsShared';

export interface BackgroundJobItem {
  jobId: string;
  title: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  totalUnits: number;
  completedUnits: number;
  currentStepLabel: string;
  startedAt: string;
  finishedAt?: string;
  targetFiles: string[];
  results: Array<{ sourceFileName: string; outputFile: StudioToolResult }>;
  error?: string;
}

interface BackgroundJobQueueTrayProps {
  trackedJobId: string | null;
  onJobCompleted: () => void;
  onOpenOutputInViewer: (result: StudioToolResult) => void;
}

export const BackgroundJobQueueTray: React.FC<BackgroundJobQueueTrayProps> = ({
  trackedJobId,
  onJobCompleted,
  onOpenOutputInViewer,
}) => {
  const [jobs, setJobs] = useState<BackgroundJobItem[]>([]);
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  // Load recent jobs on mount or when trackedJobId changes
  useEffect(() => {
    let mounted = true;
    const fetchJobs = async () => {
      try {
        const res = await fetch('/api/jobs');
        if (res.ok && mounted) {
          const data: BackgroundJobItem[] = await res.json();
          setJobs(data);
        }
      } catch {
        // ignore
      }
    };
    fetchJobs();
    if (trackedJobId) {
      setIsDismissed(false);
      setIsExpanded(true);
    }
    return () => {
      mounted = false;
    };
  }, [trackedJobId]);

  // Subscribe to SSE updates for active job
  useEffect(() => {
    if (!trackedJobId) return;
    const es = new EventSource(`/api/jobs/${encodeURIComponent(trackedJobId)}/events`);
    es.onmessage = (ev) => {
      try {
        const updated: BackgroundJobItem = JSON.parse(ev.data);
        setJobs((prev) => {
          const others = prev.filter((j) => j.jobId !== updated.jobId);
          return [updated, ...others].slice(0, 8);
        });
        if (updated.status === 'completed') {
          onJobCompleted();
          es.close();
        } else if (updated.status === 'failed' || updated.status === 'cancelled') {
          es.close();
        }
      } catch {
        // ignore parse errors
      }
    };
    es.onerror = () => {
      es.close();
    };
    return () => {
      es.close();
    };
  }, [trackedJobId]);

  const handleCancelJob = async (jobId: string) => {
    try {
      const resp = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, { method: 'POST' });
      if (resp.ok) {
        const updated: BackgroundJobItem = await resp.json();
        setJobs((prev) => prev.map((j) => (j.jobId === jobId ? updated : j)));
      }
    } catch {
      // ignore
    }
  };

  if (jobs.length === 0 || isDismissed) return null;

  const activeCount = jobs.filter((j) => j.status === 'running' || j.status === 'queued').length;

  return (
    <div
      data-testid="background-job-queue-tray"
      className="fixed bottom-4 right-4 z-40 w-96 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden text-xs"
    >
      <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {activeCount > 0 ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600 dark:text-violet-400 shrink-0" />
          ) : (
            <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate tabular-nums">
            Background Queue ({activeCount > 0 ? `${activeCount} running` : `${jobs.length} done`})
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
            title={isExpanded ? 'Collapse queue' : 'Expand queue'}
          >
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          {activeCount === 0 && (
            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
              title="Dismiss tray"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {jobs.slice(0, 4).map((job) => {
            const pct = job.totalUnits > 0 ? Math.round((job.completedUnits / job.totalUnits) * 100) : 0;
            const isRunning = job.status === 'running' || job.status === 'queued';
            const durationSec = job.finishedAt
              ? ((new Date(job.finishedAt).getTime() - new Date(job.startedAt).getTime()) / 1000).toFixed(1)
              : null;

            return (
              <div key={job.jobId} data-testid={`job-card-${job.jobId}`} className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5">
                    {isRunning ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600 dark:text-violet-400 shrink-0" />
                    ) : job.status === 'completed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : job.status === 'cancelled' ? (
                      <Ban className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {job.title}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {job.completedUnits}/{job.totalUnits} ({pct}%)
                    {durationSec ? ` · ${durationSec}s` : ''}
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full transition-all duration-300 ${
                      job.status === 'completed'
                        ? 'bg-emerald-500'
                        : job.status === 'failed'
                        ? 'bg-rose-500'
                        : job.status === 'cancelled'
                        ? 'bg-amber-500'
                        : 'bg-violet-600'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="truncate">{job.currentStepLabel}</span>
                  {isRunning && (
                    <button
                      type="button"
                      onClick={() => handleCancelJob(job.jobId)}
                      className="text-rose-600 dark:text-rose-400 hover:underline shrink-0 font-medium"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {job.results.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {job.results.map((r) => (
                      <div
                        key={r.outputFile.fileName}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                      >
                        <span className="font-mono text-[10px] text-slate-700 dark:text-slate-300 truncate">
                          {r.outputFile.fileName}
                        </span>
                        <button
                          type="button"
                          data-testid={`job-open-output-${r.outputFile.fileName}`}
                          onClick={() => onOpenOutputInViewer(r.outputFile)}
                          className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-0.5 whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-2.5 h-2.5" />
                          <span>Open</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
