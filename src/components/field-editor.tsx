"use client";

import { useState } from "react";

export interface Field {
  id: string;
  name: string;
  label: string;
  type: string;
  description?: string;
}

const FIELD_TYPES = [
  { value: "text", label: "Text" },
  { value: "date", label: "Date" },
  { value: "pan", label: "PAN" },
  { value: "aadhaar", label: "Aadhaar" },
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
  { value: "number", label: "Number" },
];

interface FieldEditorProps {
  templateId: string;
  fields: Field[];
  onFieldsChange: (fields: Field[]) => void;
}

export default function FieldEditor({
  templateId,
  fields,
  onFieldsChange,
}: FieldEditorProps) {
  const [localFields, setLocalFields] = useState<Field[]>(fields);
  const [newName, setNewName] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  function updateField(id: string, key: keyof Field, value: string) {
    setLocalFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: value } : f))
    );
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this field?")) return;
    try {
      const res = await fetch(`/api/fields/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete field");
      const updated = localFields.filter((f) => f.id !== id);
      setLocalFields(updated);
      onFieldsChange(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleAdd() {
    if (!newName.trim() || !newLabel.trim()) {
      alert("Name and label are required");
      return;
    }
    try {
      const res = await fetch(`/api/templates/${templateId}/fields`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), label: newLabel.trim(), type: "text" }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Failed to add field");
      }
      const added: Field = await res.json();
      const updated = [...localFields, added];
      setLocalFields(updated);
      onFieldsChange(updated);
      setNewName("");
      setNewLabel("");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Add failed");
    }
  }

  async function handleSaveAll() {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const res = await fetch(`/api/templates/${templateId}/fields`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: localFields }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Save failed");
      }
      const data = await res.json();
      const updated: Field[] = data.fields ?? localFields;
      setLocalFields(updated);
      onFieldsChange(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-700">
          Fields ({localFields.length})
        </h2>
        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save All"}
        </button>
      </div>

      {saveError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {saveError}
        </div>
      )}
      {saveSuccess && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Saved successfully
        </div>
      )}

      {/* Existing fields */}
      <div className="space-y-2">
        {localFields.map((field) => (
          <div
            key={field.id}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-2"
          >
            {/* Name */}
            <input
              value={field.name}
              onChange={(e) => updateField(field.id, "name", e.target.value)}
              placeholder="field_name"
              className="w-36 rounded border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
            {/* Label */}
            <input
              value={field.label}
              onChange={(e) => updateField(field.id, "label", e.target.value)}
              placeholder="Display label"
              className="min-w-0 flex-1 rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-400"
            />
            {/* Type */}
            <select
              value={field.type}
              onChange={(e) => updateField(field.id, "type", e.target.value)}
              className="rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-400"
            >
              {FIELD_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {/* Delete */}
            <button
              onClick={() => handleDelete(field.id)}
              className="flex-shrink-0 rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500"
              title="Delete field"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* Add new field */}
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="new_field_name"
          className="w-36 rounded border border-gray-200 bg-white px-2 py-1 font-mono text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Display label"
          className="min-w-0 flex-1 rounded border border-gray-200 bg-white px-2 py-1 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-400"
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        />
        <button
          onClick={handleAdd}
          className="flex-shrink-0 rounded-lg bg-gray-900 px-3 py-1 text-xs font-medium text-white hover:bg-gray-700"
        >
          Add
        </button>
      </div>
    </div>
  );
}
