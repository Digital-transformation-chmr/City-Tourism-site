
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";

// Отримання всіх маршрутів
export async function GET() {
  try {
    const routes = await prisma.transportRoute.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(routes);
  } catch (error) {
    console.error("GET transport routes:", error);

    return NextResponse.json(
      { error: "Не вдалося отримати маршрути" },
      { status: 500 }
    );
  }
}

// Створення маршруту
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { number, transportType, color, path } = body;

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
        { error: "Маршрут повинен містити мінімум 2 коректні точки" },
        { status: 400 }
      );
    }

    const route = await prisma.transportRoute.create({
      data: {
        number: number.trim(),
        transportType,
        color: color || "#f59e0b",
        path,
        isActive: true,
      },
    });

    return NextResponse.json(route, { status: 201 });
  } catch (error) {
    console.error("POST transport route:", error);

    return NextResponse.json(
      { error: "Не вдалося створити маршрут" },
      { status: 500 }
    );
  }
}
