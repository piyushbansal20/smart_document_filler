export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fillQueue } from "@/lib/queue/queues";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;

    // Verify template exists
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const body = await request.json();
    const values: Record<string, string> = body.values || {};

    // Create fill job record
    const job = await prisma.job.create({
      data: {
        templateId,
        type: "FILL",
        status: "pending",
        inputData: JSON.stringify(values),
      },
    });

    // Add job to fillQueue
    await fillQueue.add("fill", {
      jobId: job.id,
      templateId,
      values,
    });

    return NextResponse.json({ jobId: job.id });
  } catch (error) {
    console.error("Error creating fill job:", error);
    const message = error instanceof Error ? error.message : "Failed to create fill job";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
