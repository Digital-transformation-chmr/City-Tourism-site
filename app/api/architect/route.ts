
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { getSessionAdmin } from "@/app/lib/admin-auth";

// ========================================
// GET — отримання архітектури
// ========================================
export async function GET() {
  try {
    const places = await prisma.arcitect.findMany({
      include: {
        place: true,
      },
      orderBy: [
        { order: "asc" },
        { id: "asc" },
      ],
    });

    return NextResponse.json(places);
  } catch (error) {
    console.error("GET /api/arcitect:", error);

    return NextResponse.json(
      { error: "Не вдалося отримати архітектуру" },
      { status: 500 }
    );
  }
}

// ========================================
// POST — додавання місця
// ========================================
export async function POST(req: NextRequest) {
  const auth = await getSessionAdmin();

  if (!auth) {
    return NextResponse.json(
      { error: "Необхідна авторизація" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const placeId = Number(body.placeId);

    if (!Number.isInteger(placeId) || placeId <= 0) {
      return NextResponse.json(
        { error: "Некоректний placeId" },
        { status: 400 }
      );
    }

    const place = await prisma.place.findUnique({
      where: { id: placeId },
    });

    if (!place) {
      return NextResponse.json(
        { error: "Місце не знайдено" },
        { status: 404 }
      );
    }

    const existing = await prisma.arcitect.findUnique({
      where: { placeId },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Це місце вже додане до списку" },
        { status: 409 }
      );
    }

    const maxOrder = await prisma.arcitect.aggregate({
      _max: { order: true },
    });

    const created = await prisma.arcitect.create({
      data: {
        placeId,
        order: (maxOrder._max.order ?? -1) + 1,
      },
      include: {
        place: true,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/arcitect:", error);

    return NextResponse.json(
      { error: "Не вдалося додати місце" },
      { status: 500 }
    );
  }
}

// ========================================
// PATCH — зміна порядку
// ========================================
export async function PATCH(req: NextRequest) {
  const auth = await getSessionAdmin();

  if (!auth) {
    return NextResponse.json(
      { error: "Необхідна авторизація" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const ids = body.ids;

    if (
      !Array.isArray(ids) ||
      !ids.every(
        (id: unknown) => Number.isInteger(id) && Number(id) > 0
      ) ||
      new Set(ids).size !== ids.length
    ) {
      return NextResponse.json(
        { error: "Некоректний список ID" },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const existing = await tx.arcitect.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      });

      if (existing.length !== ids.length) {
        throw new Error("INVALID_IDS");
      }

      for (const [index, id] of ids.entries()) {
        await tx.arcitect.update({
          where: { id },
          data: { order: index },
        });
      }
    });

    return NextResponse.json({
      success: true,
      message: "Порядок оновлено",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_IDS") {
      return NextResponse.json(
        { error: "Один або декілька записів не знайдено" },
        { status: 404 }
      );
    }

    console.error("PATCH /api/arcitect:", error);

    return NextResponse.json(
      { error: "Не вдалося змінити порядок" },
      { status: 500 }
    );
  }
}
