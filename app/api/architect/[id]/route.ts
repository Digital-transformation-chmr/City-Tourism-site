
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { getSessionAdmin } from "@/app/lib/admin-auth";

type Context = {
  params: Promise<{ id: string }>;
};

// ========================================
// DELETE — видалення зі списку архітектури
// ========================================
export async function DELETE(
  _req: NextRequest,
  { params }: Context
) {
  const auth = await getSessionAdmin();

  if (!auth) {
    return NextResponse.json(
      { error: "Необхідна авторизація" },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    const recordId = Number(id);

    if (!Number.isInteger(recordId) || recordId <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.arcitect.findUnique({
      where: { id: recordId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Запис не знайдено" },
        { status: 404 }
      );
    }

    await prisma.arcitect.delete({
      where: { id: recordId },
    });

    return NextResponse.json({
      success: true,
      message: "Місце видалено зі списку архітектури",
    });
  } catch (error) {
    console.error("DELETE /api/arcitect:", error);

    return NextResponse.json(
      { error: "Не вдалося видалити місце" },
      { status: 500 }
    );
  }
}
