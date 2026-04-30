"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import DataTable, { FieldDef } from "@/components/data-table";
import JsonFill from "@/components/json-fill";

interface Template {
  id: string;
  name: string;
  documentType: string;
  fields: FieldDef[];
}

type Tab = "inline" | "excel" | "json";

export default function FillPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("inline");
  const [values, setValues] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [excelUploading, setExcelUploading] = useState(false);
  const [excelError, setExcelError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/templates/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Template not found");
        return res.json();
      })
      .then((data) => {
        setTemplate(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  async function handleGenerate() {
    setGenError(null);
    setGenerating(true);
    try {
      const res = await fetch(`/api/templates/${id}/fill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Generation failed");
      }
      const data = await res.json();
      router.push(`/preview/${data.jobId}`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Generation failed");
      setGenerating(false);
    }
  }

  async function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelError(null);
    setExcelUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`/api/templates/${id}/excel`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Upload failed");
      }
      const data = await res.json();
      // Map field names → IDs from the returned values
      setValues((prev) => ({ ...prev, ...data.values }));
      setTab("inline");
    } catch (err) {
      setExcelError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setExcelUploading(false);
      if (excelInputRef.current) excelInputRef.current.value = "";
    }
  }

  function handleJsonApply(jsonValues: Record<string, string>) {
    setValues((prev) => ({ ...prev, ...jsonValues }));
    setTab("inline");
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
        <Link href="/" className="text-sm text-blue-600 underline">Go home</Link>
      </div>
    );
  }

  const tabBtn = (t: Tab, label: string) => (
    <button
      key={t}
      onClick={() => setTab(t)}
      className={[
        "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
        tab === t
          ? "bg-white text-gray-900 shadow-sm"
          : "text-gray-600 hover:text-gray-900",
      ].join(" ")}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white px-6 py-3">
        <div className="flex items-center gap-4">
          <Link href={`/templates/${id}`} className="text-sm text-gray-500 hover:text-gray-900">
            ← Back
          </Link>
          <h1 className="flex-1 truncate text-base font-semibold text-gray-900">
            {template.name}
          </h1>
          <Link
            href={`/templates/${id}`}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
          >
            Edit Fields
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 py-8">
        {/* Tab switcher */}
        <div className="mb-6 inline-flex rounded-xl bg-gray-100 p-1">
          {tabBtn("inline", "Fill Inline")}
          {tabBtn("excel", "Excel")}
          {tabBtn("json", "JSON")}
        </div>

        {/* Tab content */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          {tab === "inline" && (
            <DataTable
              fields={template.fields}
              values={values}
              onChange={setValues}
            />
          )}

          {tab === "excel" && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-1 text-sm font-medium text-gray-700">
                  Download template spreadsheet
                </h3>
                <p className="mb-3 text-xs text-gray-500">
                  Download the Excel template, fill in the values, then upload
                  it below.
                </p>
                <a
                  href={`/api/templates/${id}/excel`}
                  download
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download Excel Template
                </a>
              </div>
              <div className="border-t border-gray-100 pt-4">
                <h3 className="mb-1 text-sm font-medium text-gray-700">
                  Upload filled spreadsheet
                </h3>
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handleExcelUpload}
                />
                <button
                  onClick={() => excelInputRef.current?.click()}
                  disabled={excelUploading}
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {excelUploading ? "Uploading…" : "Upload Filled Excel"}
                </button>
                {excelError && (
                  <p className="mt-2 text-xs text-red-600">{excelError}</p>
                )}
              </div>
            </div>
          )}

          {tab === "json" && (
            <JsonFill fields={template.fields} onApply={handleJsonApply} />
          )}
        </div>

        {/* Generate button */}
        {genError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {genError}
          </div>
        )}
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {generating ? "Generating…" : "Generate Document"}
          </button>
        </div>
      </div>
    </div>
  );
}
