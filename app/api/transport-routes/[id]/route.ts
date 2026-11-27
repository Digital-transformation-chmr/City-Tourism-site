
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";

// Редагування маршруту
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    const { number, transportType, color, path, isActive } = body;

    if (!number?.trim()) {
      return NextResponse.json(
        { error: "Вкажіть номер маршруту" },
        { status: 400 }
      );
    }

    if (!["bus", "trolleybus"].includes(transportType)) {
      return NextResponse.json(
        { error: "Невідомий тип транспорту" },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(path) ||
      path.length < 2 ||
      !path.every(
        (point: unknown) =>
          Array.isArray(point) &&
          point.length === 2 &&
          point.every(
            (coordinate: unknown) =>
              typeof coordinate === "number" &&
              Number.isFinite(coordinate)
          )
      )
    ) {
      return NextResponse.json(
        { error: "Некоректні координати маршруту" },
        { status: 400 }
      );
    }

    const route = await prisma.transportRoute.update({
      where: { id },
      data: {
        number: number.trim(),
        transportType,
        color: color || "#f59e0b",
        path,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(route);
  } catch (error) {
    console.error("PUT transport route:", error);

    return NextResponse.json(
      { error: "Не вдалося оновити маршрут" },
      { status: 500 }
    );
  }
}

// Видалення маршруту
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.transportRoute.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE transport route:", error);

    return NextResponse.json(
      { error: "Не вдалося видалити маршрут" },
      { status: 500 }
    );
  }
}
