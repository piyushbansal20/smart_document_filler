export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const template = await prisma.template.findUnique({
      where: { id },
      select: { previewData: true },
    });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    let previewData = null;
    if (template.previewData) {
      try {
        previewData = JSON.parse(template.previewData);
      } catch {
        previewData = template.previewData;
      }
    }

    return NextResponse.json({ previewData });
  } catch (error) {
    console.error("Error fetching preview:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch preview";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
