export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = request.nextUrl;
    const format = searchParams.get("format"); // pdf | docx | null

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        template: {
          include: { fields: { orderBy: { order: "asc" } } },
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.status !== "completed") {
      return NextResponse.json(
        { error: `Job is not completed (status: ${job.status})` },
        { status: 400 }
      );
    }

    if (!job.outputFilePath) {
      return NextResponse.json(
        { error: "No output file available for this job" },
        { status: 404 }
      );
    }

    const filePath = job.outputFilePath;
    let mimeType: string;
    let fileExt: string;

    const originalExt = path.extname(job.outputFilePath).toLowerCase();

    // If a specific format is requested and differs from stored file, convert
    if (format && format !== originalExt.slice(1)) {
      // Convert between formats if needed
      if (format === "pdf" && originalExt === ".docx") {
        // PDF conversion from DOCX is not supported without external tools
        return NextResponse.json(
          { error: "DOCX to PDF conversion is not supported" },
          { status: 400 }
        );
      } else if (format === "docx" && originalExt === ".pdf") {
        return NextResponse.json(
          { error: "PDF to DOCX conversion is not supported" },
          { status: 400 }
        );
      }
    }

    if (originalExt === ".pdf") {
      mimeType = "application/pdf";
      fileExt = "pdf";
    } else if (originalExt === ".docx") {
      mimeType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      fileExt = "docx";
    } else {
      mimeType = "application/octet-stream";
      fileExt = originalExt.slice(1) || "bin";
    }

    const fileBuffer = await readFile(filePath);
    const safeTemplateName = job.template.name.replace(/[^a-zA-Z0-9_\-]/g, "_");

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `attachment; filename="${safeTemplateName}_filled.${fileExt}"`,
        "Content-Length": String(fileBuffer.length),
      },
    });
  } catch (error) {
    console.error("Error downloading file:", error);
    const message = error instanceof Error ? error.message : "Failed to download file";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
