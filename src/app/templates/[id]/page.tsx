"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import DocumentPreview from "@/components/document-preview";
import FieldEditor, { Field } from "@/components/field-editor";
import JobStatus from "@/components/job-status";

interface Template {
  id: string;
  name: string;
  documentType: string;
  fields: Field[];
}

function TemplateEditorInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const jobId = searchParams.get("jobId");

  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [nameSaving, setNameSaving] = useState(false);
  const [showJob, setShowJob] = useState(!!jobId);

  const fetchTemplate = useCallback(() => {
    fetch(`/api/templates/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Template not found");
        return res.json();
      })
      .then((data) => {
        setTemplate(data);
        setEditName(data.name);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    fetchTemplate();
  }, [fetchTemplate]);

  const handleJobComplete = useCallback(() => {
    setShowJob(false);
    fetchTemplate();
  }, [fetchTemplate]);

  async function handleNameBlur() {
    if (!template || editName === template.name) return;
    setNameSaving(true);
    try {
      await fetch(`/api/templates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName }),
      });
      setTemplate((prev) => (prev ? { ...prev, name: editName } : prev));
    } catch {
      // revert on failure
      setEditName(template.name);
    } finally {
      setNameSaving(false);
    }
  }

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

  if (error || !template) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50">
        <p className="text-red-600">{error ?? "Template not found"}</p>
        <Link href="/" className="text-sm text-blue-600 underline">
          Go home
        </Link>
      </div>
    );
  }

  const docTypeColor =
    template.documentType === "pdf"
      ? "bg-red-100 text-red-700"
      : "bg-blue-100 text-blue-700";

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white px-6 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-gray-500 hover:text-gray-900">
            ← Back
          </Link>
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleNameBlur}
              className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-base font-semibold text-gray-900 hover:border-gray-300 focus:border-blue-400 focus:outline-none"
            />
            {nameSaving && (
              <span className="text-xs text-gray-400">Saving…</span>
            )}
            <span
              className={`flex-shrink-0 rounded px-2 py-0.5 text-xs font-medium uppercase ${docTypeColor}`}
            >
              {template.documentType}
            </span>
          </div>
          <Link
            href={`/fill/${template.id}`}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Fill Document
          </Link>
        </div>
      </header>

      {/* Job status banner */}
      {showJob && jobId && (
        <div className="border-b border-blue-100 bg-blue-50 px-6 py-3">
          <JobStatus
            jobId={jobId}
            onComplete={handleJobComplete}
            onError={() => setShowJob(false)}
          />
        </div>
      )}

      {/* Split layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Document preview */}
        <div className="w-1/2 overflow-y-auto border-r border-gray-200 bg-white">
          <div className="p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Document Preview
            </h2>
            <DocumentPreview templateId={id} />
          </div>
        </div>

        {/* Right: Field editor */}
        <div className="w-1/2 overflow-y-auto p-6">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
            Detected Fields
          </h2>
          <FieldEditor
            templateId={id}
            fields={template.fields}
            onFieldsChange={(fields) =>
              setTemplate((prev) => (prev ? { ...prev, fields } : prev))
            }
          />
        </div>
      </div>
    </div>
  );
}

export default function TemplateEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <svg
            className="h-8 w-8 animate-spin text-gray-400"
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
        </div>
      }
    >
      <TemplateEditorInner />
    </Suspense>
  );
}
