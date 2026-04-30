import { Worker, Job } from "bullmq";
import path from "path";
import fs from "fs/promises";
import { prisma } from "@/lib/prisma";
import { parseDocument } from "@/lib/parsers/parse-router";
import { detectFields } from "@/lib/ai/field-detector";
import { fillDocx } from "@/lib/fillers/docx-filler";
import { fillPdf, PdfFieldToFill } from "@/lib/fillers/pdf-filler";
import { ParseJobData, FillJobData } from "./queues";
import { createRedisConnection } from "./connection";
import { BlankMatch } from "@/lib/parsers/blank-detector";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
const OUTPUT_DIR = process.env.OUTPUT_DIR || "./outputs";

export function startParseWorker() {
  const connection = createRedisConnection();

  return new Worker<ParseJobData>(
    "parse",
    async (job: Job<ParseJobData>) => {
      const { jobId, templateId, filePath, documentType } = job.data;

      await prisma.job.update({
        where: { id: jobId },
        data: { status: "processing" },
      });

      try {
        const fileName = path.basename(filePath);

        const parseResult = await parseDocument(
          filePath,
          fileName,
          templateId,
          UPLOAD_DIR
        );

        // For digital PDFs, we have pdfBlanks with exact coordinates
        // For DOCX and OCR PDFs, we have text-based blanks
        if (parseResult.pdfBlanks.length > 0) {
          // Digital PDF path: blanks already have coordinates
          // Convert pdfBlanks to BlankMatch format for AI field detection
          const blanksForAI: BlankMatch[] = parseResult.pdfBlanks.map((b) => ({
            pattern: b.pattern,
            context: b.context,
            offset: 0,
            page: b.page,
            label: b.label,
          }));

          let detectedFields;
          try {
            detectedFields = await detectFields(blanksForAI, documentType);
          } catch {
            try {
              detectedFields = await detectFields(blanksForAI, documentType);
            } catch {
              detectedFields = blanksForAI.map((blank, index) => ({
                pattern: blank.pattern,
                name: blank.label
                  ? blank.label
                      .toUpperCase()
                      .replace(/[^A-Z0-9]+/g, "_")
                      .replace(/^_+|_+$/g, "") || `FIELD_${index + 1}`
                  : `FIELD_${index + 1}`,
                label: blank.label || `Field ${index + 1}`,
                description: "",
                fieldType: "text",
              }));
            }
          }

          // Create fields with exact PDF coordinates
          // Match by index since we sent blanks 1:1
          for (let i = 0; i < detectedFields.length; i++) {
            const field = detectedFields[i];
            const pdfBlank = parseResult.pdfBlanks[i];

            // Deduplicate field names by appending index if needed
            let fieldName = field.name;
            const existingFields = await prisma.field.findMany({
              where: { templateId, name: fieldName },
            });
            if (existingFields.length > 0) {
              fieldName = `${field.name}_${i + 1}`;
            }

            await prisma.field.create({
              data: {
                templateId,
                name: fieldName,
                label: field.label,
                description: field.description,
                fieldType: field.fieldType,
                pattern: pdfBlank?.pattern || field.pattern,
                position: pdfBlank
                  ? JSON.stringify({
                      page: pdfBlank.page,
                      x: pdfBlank.x,
                      y: pdfBlank.y,
                      width: pdfBlank.width,
                      height: pdfBlank.height,
                      pageHeight: pdfBlank.pageHeight,
                      pageWidth: pdfBlank.pageWidth,
                    })
                  : "{}",
                order: i,
              },
            });
          }
        } else {
          // DOCX / OCR path: use text-based blanks
          let detectedFields;
          try {
            detectedFields = await detectFields(
              parseResult.blanks,
              documentType
            );
          } catch {
            try {
              detectedFields = await detectFields(
                parseResult.blanks,
                documentType
              );
            } catch {
              detectedFields = parseResult.blanks.map((blank, index) => ({
                pattern: blank.pattern,
                name: blank.label
                  ? blank.label
                      .toUpperCase()
                      .replace(/[^A-Z0-9]+/g, "_")
                      .replace(/^_+|_+$/g, "") || `FIELD_${index + 1}`
                  : `FIELD_${index + 1}`,
                label: blank.label || `Field ${index + 1}`,
                description: "",
                fieldType: "text",
              }));
            }
          }

          for (let i = 0; i < detectedFields.length; i++) {
            const field = detectedFields[i];
            const matchingBlank = parseResult.blanks[i];

            await prisma.field.create({
              data: {
                templateId,
                name: field.name,
                label: field.label,
                description: field.description,
                fieldType: field.fieldType,
                pattern: field.pattern,
                position: matchingBlank
                  ? JSON.stringify({
                      page: matchingBlank.page,
                      offset: matchingBlank.offset,
                    })
                  : "{}",
                order: i,
              },
            });
          }
        }

        await prisma.template.update({
          where: { id: templateId },
          data: {
            parsedContent: parseResult.fullText,
            previewData: parseResult.previewData,
          },
        });

        await prisma.job.update({
          where: { id: jobId },
          data: {
            status: "completed",
            completedAt: new Date(),
          },
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);

        await prisma.job.update({
          where: { id: jobId },
          data: {
            status: "failed",
            error: errorMessage,
            completedAt: new Date(),
          },
        });

        throw error;
      }
    },
    { connection }
  );
}

export function startFillWorker() {
  const connection = createRedisConnection();

  return new Worker<FillJobData>(
    "fill",
    async (job: Job<FillJobData>) => {
      const { jobId, templateId, values } = job.data;

      await prisma.job.update({
        where: { id: jobId },
        data: { status: "processing" },
      });

      try {
        const template = await prisma.template.findUniqueOrThrow({
          where: { id: templateId },
          include: {
            fields: { orderBy: { order: "asc" } },
          },
        });

        // Build values map: field name -> value
        const fieldValuesByName: Record<string, string> = {};
        for (const field of template.fields) {
          const value = values[field.id] ?? values[field.name] ?? "";
          fieldValuesByName[field.name] = value;
        }

        const ext = template.documentType === "PDF" ? "pdf" : "docx";
        const outputPath = path.join(OUTPUT_DIR, jobId, `filled.${ext}`);

        await fs.mkdir(path.dirname(outputPath), { recursive: true });

        if (template.documentType === "DOCX") {
          await fillDocx(
            template.originalFilePath,
            template.fields.map((f) => ({
              name: f.name,
              pattern: f.pattern,
            })),
            fieldValuesByName,
            outputPath
          );
        } else {
          // PDF — use real coordinates from position data
          const pdfFields: PdfFieldToFill[] = template.fields
            .filter((field) => fieldValuesByName[field.name])
            .map((field) => {
              let position: {
                page?: number;
                x?: number;
                y?: number;
                width?: number;
                height?: number;
                pageHeight?: number;
                pageWidth?: number;
              } = {};
              try {
                position = JSON.parse(field.position || "{}");
              } catch {
                position = {};
              }

              return {
                name: field.name,
                value: fieldValuesByName[field.name],
                page: position.page ?? 1,
                x: position.x ?? 0,
                y: position.y ?? 0,
                width: position.width ?? (field.pattern.length * 7),
                height: position.height ?? 12,
                pageHeight: position.pageHeight ?? 792,
                pageWidth: position.pageWidth ?? 612,
              };
            });

          await fillPdf(template.originalFilePath, pdfFields, outputPath);
        }

        await prisma.job.update({
          where: { id: jobId },
          data: {
            status: "completed",
            outputFilePath: outputPath,
            completedAt: new Date(),
          },
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);

        await prisma.job.update({
          where: { id: jobId },
          data: {
            status: "failed",
            error: errorMessage,
            completedAt: new Date(),
          },
        });

        throw error;
      }
    },
    { connection }
  );
}
