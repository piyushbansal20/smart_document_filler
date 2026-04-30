"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import JobStatus from "@/components/job-status";

interface Job {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  error?: string;
  templateId?: string;
  template?: {
    id: string;
    name: string;
    documentType: string;
  };
}

export default function PreviewPage() {
  const params = useParams();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const fetchJob = useCallback(() => {
    return fetch(`/api/jobs/${jobId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Job not found");
        return res.json();
      })
      .then((data) => {
        setJob(data);
        setLoading(false);
        if (data.status === "completed") setCompleted(true);
        if (data.status === "failed") setError(data.error ?? "Job failed");
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [jobId]);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  const handleJobComplete = useCallback(() => {
    fetchJob().then(() => setCompleted(true));
  }, [fetchJob]);

  const handleJobError = useCallback((msg: string) => {
    setError(msg);
    fetchJob();
  }, [fetchJob]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <svg className="h-8 w-8 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (error || job?.status === "failed") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <svg className="h-7 w-7 text-red-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="mb-2 text-lg font-semibold text-gray-900">Generation Failed</h2>
          <p className="mb-6 text-sm text-gray-600">
            {error ?? job?.error ?? "Something went wrong while generating your document."}
          </p>
          <Link
            href={job?.template?.id ? `/fill/${job.template.id}` : "/"}
            className="text-sm text-blue-600 underline"
          >
            ← Try again
          </Link>
        </div>
      </div>
    );
  }

  if (!completed || job?.status !== "completed") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">Generating your document…</h2>
          <JobStatus
            jobId={jobId}
            onComplete={handleJobComplete}
            onError={handleJobError}
          />
        </div>
      </div>
    );
  }

  // Completed — show download options
  const isDocx = job?.template?.documentType === "docx";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl border border-green-200 bg-white p-8 shadow-sm">
        {/* Success icon */}
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
          <svg className="h-7 w-7 text-green-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </div>
        <h2 className="mb-1 text-center text-lg font-semibold text-gray-900">
          Document Ready!
        </h2>
        {job?.template?.name && (
          <p className="mb-6 text-center text-sm text-gray-500">
            {job.template.name}
          </p>
        )}

        {/* Download buttons */}
        <div className="space-y-3">
          {isDocx && (
            <a
              href={`/api/jobs/${jobId}/download?format=docx`}
              download
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download DOCX
            </a>
          )}
          <a
            href={`/api/jobs/${jobId}/download?format=pdf`}
            download
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download PDF
          </a>
        </div>

        {/* Links */}
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
          {job?.template?.id && (
            <Link
              href={`/fill/${job.template.id}`}
              className="text-gray-500 hover:text-gray-900 underline"
            >
              Fill again
            </Link>
          )}
          <Link href="/" className="text-gray-500 hover:text-gray-900 underline">
            Upload new
          </Link>
        </div>
      </div>
    </div>
  );
}
