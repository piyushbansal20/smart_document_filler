"use client";

import { useState } from "react";

export interface FieldDef {
  id: string;
  name: string;
  label: string;
  type: string;
}

interface JsonFillProps {
  fields: FieldDef[];
  onApply: (values: Record<string, string>) => void;
}

export default function JsonFill({ fields, onApply }: JsonFillProps) {
  const [json, setJson] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Build example JSON from field names
  const exampleJson = JSON.stringify(
    Object.fromEntries(fields.map((f) => [f.name, `Enter ${f.label}`])),
    null,
    2
  );

  function handleApply() {
    setError(null);
    if (!json.trim()) {
      setError("Paste some JSON first");
      return;
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(json);
    } catch {
      setError("Invalid JSON — please check your input");
      return;
    }

    if (typeof parsed !== "object" || Array.isArray(parsed) || parsed === null) {
      setError("JSON must be an object with field names as keys");
      return;
    }

    // Map field names → field IDs
    const nameToId: Record<string, string> = {};
    for (const f of fields) {
      nameToId[f.name] = f.id;
    }

    const values: Record<string, string> = {};
    for (const [key, val] of Object.entries(parsed)) {
      const id = nameToId[key];
      if (id) {
        values[id] = String(val ?? "");
      }
    }

    if (Object.keys(values).length === 0) {
      setError(
        "None of the JSON keys matched any field names. Check your field names."
      );
      return;
    }

    onApply(values);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Paste JSON data
        </label>
        <textarea
          value={json}
          onChange={(e) => {
            setJson(e.target.value);
            setError(null);
          }}
          rows={14}
          placeholder={exampleJson}
          spellCheck={false}
          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-900 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={handleApply}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Apply JSON
        </button>
        <button
          onClick={() => {
            setJson(exampleJson);
            setError(null);
          }}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
        >
          Load example
        </button>
      </div>

      <div className="rounded-lg bg-gray-50 p-3">
        <p className="mb-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Field name reference
        </p>
        <div className="space-y-1">
          {fields.map((f) => (
            <div key={f.id} className="flex items-center gap-2 text-xs">
              <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-gray-800">
                {f.name}
              </code>
              <span className="text-gray-500">{f.label}</span>
              <span className="text-gray-400">({f.type})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
