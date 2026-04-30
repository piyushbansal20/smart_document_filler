export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;

    const fields = await prisma.field.findMany({
      where: { templateId },
      orderBy: { order: "asc" },
    });

    return NextResponse.json(fields);
  } catch (error) {
    console.error("Error fetching fields:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch fields";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;
    const body = await request.json();

    if (!Array.isArray(body.fields)) {
      return NextResponse.json(
        { error: "Expected { fields: [...] }" },
        { status: 400 }
      );
    }

    // Bulk update fields in a transaction
    const updated = await prisma.$transaction(
      body.fields.map(
        (field: {
          id: string;
          name?: string;
          label?: string;
          description?: string;
          fieldType?: string;
          order?: number;
        }) =>
          prisma.field.update({
            where: { id: field.id, templateId },
            data: {
              ...(field.name !== undefined && { name: field.name }),
              ...(field.label !== undefined && { label: field.label }),
              ...(field.description !== undefined && {
                description: field.description,
              }),
              ...(field.fieldType !== undefined && {
                fieldType: field.fieldType,
              }),
              ...(field.order !== undefined && { order: field.order }),
            },
          })
      )
    );

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating fields:", error);
    const message = error instanceof Error ? error.message : "Failed to update fields";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: templateId } = await params;
    const body = await request.json();

    // Determine next order value
    const maxOrder = await prisma.field.aggregate({
      where: { templateId },
      _max: { order: true },
    });
    const nextOrder = (maxOrder._max.order ?? -1) + 1;

    const field = await prisma.field.create({
      data: {
        templateId,
        name: body.name || `FIELD_${nextOrder + 1}`,
        label: body.label || `Field ${nextOrder + 1}`,
        description: body.description || "",
        fieldType: body.fieldType || "text",
        pattern: body.pattern || "",
        position: body.position || "{}",
        order: nextOrder,
      },
    });

    return NextResponse.json(field, { status: 201 });
  } catch (error) {
    console.error("Error creating field:", error);
    const message = error instanceof Error ? error.message : "Failed to create field";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
