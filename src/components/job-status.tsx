"use client";

import { useEffect, useRef } from "react";

interface JobStatusProps {
  jobId: string;
  onComplete: () => void;
  onError?: (message: string) => void;
}

export default function JobStatus({
  jobId,
  onComplete,
  onError,
}: JobStatusProps) {
  const statusRef = useRef<string>("pending");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    async function poll() {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) return;
        const data = await res.json();
        const status: string = data.status;
        statusRef.current = status;

        if (status === "completed") {
          if (intervalRef.current) clearInterval(intervalRef.current);
          onComplete();
        } else if (status === "failed") {
          if (intervalRef.current) clearInterval(intervalRef.current);
          onError?.(data.error ?? "Job failed");
        }
      } catch {
        // network error — keep polling
      }
    }

    poll();
    intervalRef.current = setInterval(poll, 2000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [jobId, onComplete, onError]);

  const status = statusRef.current;

  if (status === "failed") {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
        <svg
          className="h-5 w-5 flex-shrink-0 text-red-500"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
            clipRule="evenodd"
          />
        </svg>
        <p className="text-sm text-red-700">Processing failed. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
      {/* Spinner */}
      <svg
        className="h-5 w-5 flex-shrink-0 animate-spin text-blue-500"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <div>
        <p className="text-sm font-medium text-blue-800">
          {status === "processing"
            ? "Analysing document…"
            : "Queued for processing…"}
        </p>
        <p className="text-xs text-blue-600">
          Detecting fields with AI. This may take a moment.
        </p>
      </div>
    </div>
  );
}
