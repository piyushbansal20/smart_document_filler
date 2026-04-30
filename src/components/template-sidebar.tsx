"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Template {
  id: string;
  name: string;
  documentType: string;
  fields: { id: string }[];
  createdAt: string;
}

export default function TemplateSidebar() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/templates")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load templates");
        return res.json();
      })
      .then((data) => {
        setTemplates(data.templates ?? data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-lg bg-gray-100"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
        <p className="text-sm text-gray-500">No templates yet.</p>
        <p className="mt-1 text-xs text-gray-400">
          Upload a document to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {templates.map((template) => {
        const docTypeColor =
          template.documentType === "pdf"
            ? "bg-red-100 text-red-700"
            : "bg-blue-100 text-blue-700";

        return (
          <Link
            key={template.id}
            href={`/fill/${template.id}`}
            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 transition-colors hover:border-blue-300 hover:bg-blue-50"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">
                {template.name}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                {template.fields?.length ?? 0} field
                {(template.fields?.length ?? 0) !== 1 ? "s" : ""}
              </p>
            </div>
            <span
              className={`ml-3 flex-shrink-0 rounded px-2 py-0.5 text-xs font-medium uppercase ${docTypeColor}`}
            >
              {template.documentType}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
