"use client";

import { useEffect, useState } from "react";

interface DocumentPreviewProps {
  templateId: string;
}

export default function DocumentPreview({ templateId }: DocumentPreviewProps) {
  const [previewData, setPreviewData] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/templates/${templateId}/preview`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load preview");
        return res.json();
      })
      .then((data) => {
        setPreviewData(data.previewData);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [templateId]);

  if (loading) {
    return (
      <div className="flex h-full min-h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full min-h-64 items-center justify-center">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (!previewData) {
    return (
      <div className="flex h-full min-h-64 items-center justify-center">
        <p className="text-sm text-gray-500">No preview available</p>
      </div>
    );
  }

  // DOCX — previewData is an HTML string
  if (typeof previewData === "string") {
    return (
      <div
        className="prose prose-sm max-w-none p-4"
        dangerouslySetInnerHTML={{ __html: previewData }}
      />
    );
  }

  // PDF — previewData is an object with type and pages
  const data = previewData as {
    type?: string;
    pages?: Array<{ pageNumber?: number; num?: number; text?: string }>;
  };

  if (data.type === "text" && data.pages) {
    return (
      <div className="space-y-4 p-4">
        {data.pages.map((page, i) => (
          <div key={i}>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Page {page.pageNumber ?? page.num ?? i + 1}
            </p>
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-800">
              {page.text}
            </pre>
          </div>
        ))}
      </div>
    );
  }

  if (data.type === "images" && data.pages) {
    return (
      <div className="space-y-4 p-4">
        {(data.pages as unknown as string[]).map((imgPath, i) => (
          <div key={i}>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Page {i + 1}
            </p>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs text-gray-500">
              OCR page image (preview not available in browser)
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-64 items-center justify-center">
      <p className="text-sm text-gray-500">No preview available</p>
    </div>
  );
}
