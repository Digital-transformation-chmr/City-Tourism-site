import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import crypto from "crypto";
import prisma from "@/app/lib/prisma";

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 хвилин

interface IpAttemptRecord {
  failures: number;
  blockedUntil: number | null;
}

// Зберігається в пам'яті серверного процесу (скидається при рестарті сервера)
const ipAttempts = new Map<string, IpAttemptRecord>();

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

function getBlockedRemainingMinutes(blockedUntil: number): number {
  const remainingMs = Math.max(0, blockedUntil - Date.now());
  return Math.max(1, Math.ceil(remainingMs / 60_000));
}

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request);
    const nowMs = Date.now();
    const currentRecord = ipAttempts.get(clientIp);

    if (currentRecord?.blockedUntil && currentRecord.blockedUntil > nowMs) {
      const minutesLeft = getBlockedRemainingMinutes(currentRecord.blockedUntil);
      return NextResponse.json(
        {
          error: `Забагато невдалих спроб входу. Доступ заблоковано ще на ${minutesLeft} хв.`,
          blocked: true,
          retryAfterMinutes: minutesLeft,
        },
        { status: 429 }
      );
    }

    // Якщо час блокування минув — очищаємо старий запис
    if (currentRecord?.blockedUntil && currentRecord.blockedUntil <= nowMs) {
      ipAttempts.delete(clientIp);
    }

    const body = await request.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!email) {
      return NextResponse.json(
        { error: "Email не вказано" },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Пароль не вказано" },
        { status: 400 }
      );
    }

    const admin = await prisma.admin.findUnique({
      where: {
        email,
      },
    });

    const passwordValid =
      admin && admin.active
        ? await bcrypt.compare(password, admin.keyHash)
        : false;

    if (!admin || !admin.active || !passwordValid) {
      const prevFailures = ipAttempts.get(clientIp)?.failures ?? 0;
      const nextFailures = prevFailures + 1;

      if (nextFailures >= MAX_FAILED_ATTEMPTS) {
        const blockedUntil = Date.now() + LOCK_DURATION_MS;
        ipAttempts.set(clientIp, {
          failures: nextFailures,
          blockedUntil,
        });

        const minutesLeft = getBlockedRemainingMinutes(blockedUntil);
        return NextResponse.json(
          {
            error: `Перевищено ліміт невдалих спроб (${MAX_FAILED_ATTEMPTS}). Вхід з цієї IP-адреси заблоковано на ${minutesLeft} хв.`,
            blocked: true,
            retryAfterMinutes: minutesLeft,
          },
          { status: 429 }
        );
      }

      ipAttempts.set(clientIp, {
        failures: nextFailures,
        blockedUntil: null,
      });

      const attemptsLeft = MAX_FAILED_ATTEMPTS - nextFailures;
      return NextResponse.json(
        {
          error: `Неправильний email або пароль (залишилось спроб: ${attemptsLeft})`,
          attemptsLeft,
        },
        { status: 401 }
      );
    }

    // Успішний вхід — скидаємо лічильник невдалих спроб для цього IP
    ipAttempts.delete(clientIp);

    const now = new Date();

    // Записуємо дату першого входу, якщо вона ще не задана
    await prisma.admin.updateMany({
      where: {
        id: admin.id,
        firstLoginAt: null,
      },
      data: {
        firstLoginAt: now,
      },
    });

    // Створюємо випадковий session token
    const token = crypto.randomBytes(32).toString("hex");

    // У БД зберігаємо тільки hash токена
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const expiresAt = new Date(
      now.getTime() + SESSION_DURATION
    );

    await prisma.adminSession.create({
      data: {
        adminId: admin.id,
        tokenHash,
        expiresAt,
      },
    });

    const response = NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        firstLoginAt: (admin.firstLoginAt ?? now).toISOString(),
      },
    });

    response.cookies.set({
      name: "admin_session",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch (error) {
    console.error("Admin login error:", error);

    return NextResponse.json(
      { error: "Помилка сервера" },
      { status: 500 }
    );
  }
}