export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateExcel } from "@/lib/excel/generator";
import { parseExcel } from "@/lib/excel/parser";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const template = await prisma.template.findUnique({
      where: { id },
      include: { fields: { orderBy: { order: "asc" } } },
    });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const excelBuffer = await generateExcel(
      template.fields.map((f) => ({
        id: f.id,
        name: f.name,
        label: f.label,
        description: f.description,
        fieldType: f.fieldType,
      }))
    );

    const safeFileName = template.name.replace(/[^a-zA-Z0-9_\-]/g, "_");

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeFileName}_fields.xlsx"`,
        "Content-Length": String(excelBuffer.length),
      },
    });
  } catch (error) {
    console.error("Error generating Excel:", error);
    const message = error instanceof Error ? error.message : "Failed to generate Excel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify template exists
    const template = await prisma.template.findUnique({ where: { id } });
    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await parseExcel(buffer);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error parsing Excel:", error);
    const message = error instanceof Error ? error.message : "Failed to parse Excel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
