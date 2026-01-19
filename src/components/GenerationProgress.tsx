"use client";

import { Language } from "@/lib/languages";

export interface GenerationJob {
  id: string;
  language: Language;
  status: "pending" | "generating" | "resizing" | "completed" | "error";
  progress: number;
  resultUrl?: string;
  resizedUrl?: string;
  error?: string;
}

interface GenerationProgressProps {
  jobs: GenerationJob[];
  onRetry?: (jobId: string) => void;
  onDownload?: (job: GenerationJob) => void;
  onDownloadAll?: () => void;
}

export default function GenerationProgress({
  jobs,
  onRetry,
  onDownload,
  onDownloadAll,
}: GenerationProgressProps) {
  const completedCount = jobs.filter((j) => j.status === "completed").length;
  const errorCount = jobs.filter((j) => j.status === "error").length;
  const inProgressCount = jobs.filter(
    (j) => j.status === "generating" || j.status === "resizing"
  ).length;
  const totalProgress =
    jobs.reduce((acc, job) => acc + job.progress, 0) / jobs.length;

  return (
    <div className="space-y-6">
      {/* Overall progress */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">
              Generation Progress
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {completedCount} of {jobs.length} completed
              {errorCount > 0 && (
                <span className="text-[var(--error)]">
                  {" "}
                  • {errorCount} failed
                </span>
              )}
            </p>
          </div>
          {completedCount > 0 && onDownloadAll && (
            <button onClick={onDownloadAll} className="btn-primary text-sm">
              <span className="flex items-center gap-2">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Download All ({completedCount})
              </span>
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="progress-bar mb-2">
          <div
            className="progress-bar-fill"
            style={{ width: `${totalProgress}%` }}
          />
        </div>
        <p className="text-xs text-[var(--text-muted)] text-right">
          {Math.round(totalProgress)}%
        </p>
      </div>

      {/* Job list */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            onRetry={onRetry}
            onDownload={onDownload}
          />
        ))}
      </div>
    </div>
  );
}

interface JobCardProps {
  job: GenerationJob;
  onRetry?: (jobId: string) => void;
  onDownload?: (job: GenerationJob) => void;
}

function JobCard({ job, onRetry, onDownload }: JobCardProps) {
  const statusConfig = {
    pending: {
      color: "var(--text-muted)",
      bg: "var(--bg-tertiary)",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
            clipRule="evenodd"
          />
        </svg>
      ),
      text: "Waiting...",
    },
    generating: {
      color: "var(--accent-primary)",
      bg: "var(--accent-glow)",
      icon: (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ),
      text: "Generating...",
    },
    resizing: {
      color: "var(--accent-secondary)",
      bg: "var(--accent-glow)",
      icon: (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ),
      text: "Resizing...",
    },
    completed: {
      color: "var(--success)",
      bg: "rgba(34, 197, 94, 0.1)",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      ),
      text: "Completed",
    },
    error: {
      color: "var(--error)",
      bg: "rgba(239, 68, 68, 0.1)",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      ),
      text: "Failed",
    },
  };

  const config = statusConfig[job.status];

  return (
    <div
      className="card relative overflow-hidden"
      style={{
        borderColor:
          job.status === "completed" || job.status === "error"
            ? config.color
            : undefined,
      }}
    >
      {/* Progress overlay for in-progress jobs */}
      {(job.status === "generating" || job.status === "resizing") && (
        <div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-[var(--accent-glow)] to-transparent animate-shimmer"
          style={{ opacity: 0.3 }}
        />
      )}

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl">{job.language.flag}</span>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-[var(--text-primary)] truncate">
              {job.language.nativeName}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {job.language.code}
            </p>
          </div>
        </div>

        {/* Preview image */}
        {job.resizedUrl || job.resultUrl ? (
          <div className="relative aspect-[9/16] mb-3 rounded-lg overflow-hidden bg-[var(--bg-tertiary)]">
            <img
              src={job.resizedUrl || job.resultUrl}
              alt={`${job.language.name} screenshot`}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="aspect-[9/16] mb-3 rounded-lg bg-[var(--bg-tertiary)] flex items-center justify-center">
            {job.status === "generating" || job.status === "resizing" ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-[var(--text-muted)]">
                  {job.progress}%
                </span>
              </div>
            ) : (
              <svg
                className="w-12 h-12 text-[var(--text-muted)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            )}
          </div>
        )}

        {/* Status */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
          style={{ backgroundColor: config.bg, color: config.color }}
        >
          {config.icon}
          <span>{config.text}</span>
        </div>

        {/* Error message */}
        {job.error && (
          <p className="mt-2 text-xs text-[var(--error)] line-clamp-2">
            {job.error}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          {job.status === "completed" && onDownload && (
            <button
              onClick={() => onDownload(job)}
              className="flex-1 btn-secondary text-sm py-2"
            >
              <span className="flex items-center justify-center gap-1">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Download
              </span>
            </button>
          )}
          {job.status === "error" && onRetry && (
            <button
              onClick={() => onRetry(job.id)}
              className="flex-1 btn-secondary text-sm py-2"
            >
              <span className="flex items-center justify-center gap-1">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Retry
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

