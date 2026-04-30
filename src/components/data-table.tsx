"use client";

import { useState } from "react";

export interface FieldDef {
  id: string;
  name: string;
  label: string;
  type: string;
  description?: string;
}

interface DataTableProps {
  fields: FieldDef[];
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
}

function validate(type: string, value: string): string | null {
  if (!value) return null; // empty is not invalid, just unfilled

  switch (type) {
    case "pan":
      return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value)
        ? null
        : "PAN must be in format ABCDE1234F";
    case "aadhaar":
      return /^\d{12}$/.test(value.replace(/\s/g, ""))
        ? null
        : "Aadhaar must be 12 digits";
    case "phone":
      return /^[6-9]\d{9}$/.test(value.replace(/\D/g, ""))
        ? null
        : "Enter a valid 10-digit mobile number";
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? null
        : "Enter a valid email address";
    case "date":
      return isNaN(Date.parse(value)) ? "Enter a valid date" : null;
    case "number":
      return isNaN(Number(value)) ? "Enter a valid number" : null;
    default:
      return null;
  }
}

function getInputType(type: string): string {
  switch (type) {
    case "date":
      return "date";
    case "email":
      return "email";
    case "number":
      return "number";
    case "phone":
      return "tel";
    default:
      return "text";
  }
}

export default function DataTable({ fields, values, onChange }: DataTableProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  function handleChange(fieldId: string, value: string) {
    onChange({ ...values, [fieldId]: value });
  }

  function handleBlur(fieldId: string) {
    setTouched((prev) => ({ ...prev, [fieldId]: true }));
  }

  const filledCount = fields.filter((f) => values[f.id]?.trim()).length;

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
          <span>
            {filledCount} of {fields.length} filled
          </span>
          <span>{Math.round((filledCount / Math.max(fields.length, 1)) * 100)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-green-500 transition-all"
            style={{
              width: `${(filledCount / Math.max(fields.length, 1)) * 100}%`,
            }}
          />
        </div>
      </div>

      {fields.map((field) => {
        const value = values[field.id] ?? "";
        const isTouched = touched[field.id];
        const error = isTouched ? validate(field.type, value) : null;
        const isFilled = value.trim().length > 0;
        const isValid = isFilled && !validate(field.type, value);

        let borderClass = "border-gray-200 focus:ring-blue-400";
        if (isValid) borderClass = "border-green-400 focus:ring-green-400";
        else if (error) borderClass = "border-red-400 focus:ring-red-400";

        return (
          <div key={field.id}>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {field.label}
              {field.type !== "text" && (
                <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 text-xs font-normal text-gray-500 uppercase">
                  {field.type}
                </span>
              )}
            </label>
            {field.description && (
              <p className="mb-1 text-xs text-gray-500">{field.description}</p>
            )}
            <div className="relative">
              <input
                type={getInputType(field.type)}
                value={value}
                onChange={(e) => handleChange(field.id, e.target.value)}
                onBlur={() => handleBlur(field.id)}
                placeholder={field.label}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 ${borderClass} transition-colors`}
              />
              {isValid && (
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-green-500">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              )}
            </div>
            {error && (
              <p className="mt-1 text-xs text-red-600">{error}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
