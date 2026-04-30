export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";
import { parseQueue } from "@/lib/queue/queues";
import { getDocumentType } from "@/lib/parsers/parse-router";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || "52428800", 10); // 50MB default

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE} bytes`,
        },
        { status: 400 }
      );
    }

    // Validate file type
    let documentType: string;
    try {
      documentType = getDocumentType(file.name);
    } catch {
      return NextResponse.json(
        { error: "Unsupported file type. Only PDF and DOCX files are allowed." },
        { status: 400 }
      );
    }

    // Save file to UPLOAD_DIR with UUID filename
    const ext = path.extname(file.name).toLowerCase();
    const fileId = uuidv4();
    const fileName = `${fileId}${ext}`;

    await mkdir(UPLOAD_DIR, { recursive: true });

    const filePath = path.join(UPLOAD_DIR, fileName);
    const arrayBuffer = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(arrayBuffer));

    // Create Template record
    const template = await prisma.template.create({
      data: {
        name: file.name.replace(/\.[^/.]+$/, ""), // name without extension
        originalFileName: file.name,
        originalFilePath: filePath,
        documentType,
      },
    });

    // Create Job record
    const job = await prisma.job.create({
      data: {
        templateId: template.id,
        type: "PARSE",
        status: "pending",
      },
    });

    // Add job to parseQueue
    await parseQueue.add("parse", {
      jobId: job.id,
      templateId: template.id,
      filePath,
      documentType,
    });

    return NextResponse.json({ templateId: template.id, jobId: job.id });
  } catch (error) {
    console.error("Upload error:", error);
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
