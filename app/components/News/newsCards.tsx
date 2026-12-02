"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

/* ================= TYPES ================= */
export interface NewsItem {
  id: string;
  content?: string;
  title?: string;
  description?: string;
  image: string | null;
  publishedAt?: string | Date;
  date?: string;
  category?: string;
  telegramId?: string | number;
}

/* ================= PARSER ================= */
function parseTelegramContent(content: string = "") {
  if (!content) {
    return {
      title: "Подія",
      description: "",
    };
  }

  const cleanContent = content
    .replace(/Підписуйтесь на канал:[\s\S]*/g, "")
    .replace(/🎭 Запропонувати подію.*/g, "")
    .replace(/📩 Замовити рекламу.*/g, "")
    .trim();

  const lines = cleanContent
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let title = lines[0] || "Цікава подія";
  title = title.replace(/^(📌|🎶|🚀|👋|🎙️|💃|☀️|💜|🌲)\s*(Куди піти:\s*)?/i, "");

  const description = lines.slice(1).join("\n");

  return { title, description };
}

/* ================= SEARCH ANIMATION ================= */

const COLOR = "oklch(0.92 0.02 250)";

// Тривалість побудови шляхів (мс), пауза на завершеному кадрі (мс) та крок оновлення кадру (мс)
const ANIMATION_DURATION = 4200;
const HOLD_DURATION = 500;
const FRAME_DURATION = 50;

const random = (min: number, max: number) =>
  min + Math.random() * (max - min);

const PATH_CONFIGS = [
  { deg: 100, scale: 1.0 },
  { deg: 115, scale: 0.94 },
  { deg: 125, scale: 1.05 },
  { deg: 155, scale: 0.92 },
  { deg: 200, scale: 1.0 },
  { deg: 25, scale: 0.9 },
  { deg: 15, scale: 1.05 },
  { deg: 135, scale: 0.92 },
  { deg: 180, scale: 1.0 },
  { deg: 290, scale: 2 },
];

const generateRandomPaths = () => {
  return PATH_CONFIGS.map((path) => ({
    deg: path.deg + random(-18, 18),
    scale: path.scale * random(0.85, 1.15),
    startOffset: random(-35, 35),
    curve1: random(-35, 35),
    curve2: random(-45, 45),
    endOffset: random(-25, 25),
    shiftX: random(-20, 20),
    shiftY: random(-20, 20),
  }));
};

type GeneratedPathItem = ReturnType<typeof generateRandomPaths>[number];

const polar = (r: number, deg: number, k = 0.85) => {
  const a = (deg * Math.PI) / 180;
  return {
    x: r * Math.cos(a),
    y: r * k * Math.sin(a),
  };
};

function cubicPoint(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number }
) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;

  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

interface ArrowGeometry {
  id: number;
  p0: { x: number; y: number };
  c1: { x: number; y: number };
  c2: { x: number; y: number };
  end: { x: number; y: number };
  headTransform: string;
}

function buildArrowGeometries(
  sectionWidth: number,
  sectionHeight: number,
  paths: GeneratedPathItem[]
): ArrowGeometry[] {
  const f = (n: number) => n.toFixed(1);

  const maxReach = Math.max(sectionWidth, sectionHeight, 360);

  return paths.map((item, i) => {
    const r = Math.max(100, maxReach * item.scale * 0.5);
    const direction = i % 2 === 0 ? 1 : -1;

    // Старт завжди біля краю лупи (радіус 44 + невеликий відступ)
    const p0 = polar(48, item.deg, 1);

    const c1Base = polar(r * 0.35 + item.curve1 * 0.35, item.deg + direction * 22);
    const c2Base = polar(r * 0.7 + item.curve2 * 0.35, item.deg - direction * 18);
    const endBase = polar(r + item.endOffset * 0.35, item.deg + direction * 8);

    const c1 = { x: c1Base.x + item.shiftX, y: c1Base.y + item.shiftY };
    const c2 = { x: c2Base.x + item.shiftX, y: c2Base.y + item.shiftY };
    const end = { x: endBase.x + item.shiftX, y: endBase.y + item.shiftY };

    const angle = (Math.atan2(end.y - c2.y, end.x - c2.x) * 180) / Math.PI;

    return {
      id: i,
      p0,
      c1,
      c2,
      end,
      headTransform: `translate(${f(end.x)} ${f(end.y)}) rotate(${f(angle)})`,
    };
  });
}

function buildPathForProgress(arrow: ArrowGeometry, progress: number): string {
  if (progress <= 0) return "";

  const f = (n: number) => n.toFixed(1);
  const clamped = Math.min(Math.max(progress, 0), 1);
  const steps = Math.max(8, Math.ceil(clamped * 180));

  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * clamped;
    const pt = cubicPoint(t, arrow.p0, arrow.c1, arrow.c2, arrow.end);
    parts.push(`${i === 0 ? "M" : "L"}${f(pt.x)} ${f(pt.y)}`);
  }

  return parts.join(" ");
}

function SearchPathAnimation({
  sectionRef,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
}) {
  const [boxSize, setBoxSize] = useState({
    width: 1440,
    height: 820,
  });

  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [paths, setPaths] = useState<GeneratedPathItem[]>(() =>
    generateRandomPaths()
  );
  const lastCycleRef = useRef<number>(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    let rafId = 0;

    const measure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setBoxSize({
          width: el.clientWidth || window.innerWidth,
          height: el.clientHeight || window.innerHeight,
        });
      });
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [sectionRef]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionRef]);

  useEffect(() => {
    if (!isVisible) {
      setProgress(0);
      return;
    }

    const totalCycle =
      Math.max(100, ANIMATION_DURATION) + Math.max(0, HOLD_DURATION);
    const stepMs = Math.max(16, FRAME_DURATION);
    const startTime = performance.now();
    lastCycleRef.current = 0;

    const update = () => {
      const totalElapsed = performance.now() - startTime;
      const cycle = Math.floor(totalElapsed / totalCycle);

      if (cycle !== lastCycleRef.current) {
        lastCycleRef.current = cycle;
        setPaths(generateRandomPaths());
      }

      const elapsed = totalElapsed % totalCycle;

      if (elapsed <= ANIMATION_DURATION) {
        setProgress(elapsed / Math.max(1, ANIMATION_DURATION));
      } else {
        setProgress(1);
      }
    };

    update();
    const interval = window.setInterval(update, stepMs);

    return () => window.clearInterval(interval);
  }, [isVisible]);

  const { vbW, vbH, arrows } = useMemo(() => {
    const geometries = buildArrowGeometries(
      boxSize.width,
      boxSize.height,
      paths
    );
    const maxCoord = geometries.reduce((acc, item) => {
      return Math.max(
        acc,
        Math.abs(item.end.x),
        Math.abs(item.end.y),
        Math.abs(item.c1.x),
        Math.abs(item.c1.y),
        Math.abs(item.c2.x),
        Math.abs(item.c2.y),
        120
      );
    }, 180);

    const size = Math.ceil(maxCoord * 2 + 160);

    return {
      vbW: size,
      vbH: size,
      arrows: geometries,
    };
  }, [boxSize.width, boxSize.height, paths]);

  const isCompleted = progress >= 1;

  return (
    <div
      aria-hidden="true"
      className="hidden md:block absolute pointer-events-none select-none z-0"
      style={{
        top: "-100px",
        right: "24px",
        width: "0px",
        height: "0px",
      }}
    >
      <svg
        viewBox={`${-vbW / 2} ${-vbH / 2} ${vbW} ${vbH}`}
        width={vbW}
        height={vbH}
        fill="none"
        className="max-w-none opacity-35 overflow-visible"
        style={{
          position: "absolute",
          left: `${-vbW / 2}px`,
          top: `${-vbH / 2}px`,
        }}
      >
        <defs>
          <marker
            id="arrowhead"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="4"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M0 0 L7 4 L0 8"
              fill="none"
              stroke={COLOR}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
        </defs>
        {arrows.map((arrow) => {
          const d = buildPathForProgress(arrow, progress);

          return (
            <g key={arrow.id}>
              {d && (
                <path
                  d={d}
                  fill="none"
                  stroke={COLOR}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeDasharray="5 9"
                  markerEnd="url(#arrowhead)"
                />
              )}

              {isCompleted && (
                <path
                  d="M-12 -7 L0 0 L-12 7"
                  transform={arrow.headTransform}
                  fill="none"
                  stroke={COLOR}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
          );
        })}

        {/* Лупа з центром у (0, 0) */}
        <g>
          <circle
            cx={0}
            cy={0}
            r={44}
            stroke={COLOR}
            strokeWidth={7}
            fill="#071a2e"
            fillOpacity={0.45}
          />
          <line
            x1={31}
            y1={31}
            x2={62}
            y2={62}
            stroke={COLOR}
            strokeWidth={10}
            strokeLinecap="round"
          />
          <text
            x={0}
            y={2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={48}
            fontWeight={700}
            fill={COLOR}
          >
            ?
          </text>
        </g>
      </svg>
    </div>
  );
}

/* ================= MAIN COMPONENT ================= */
export default function TelegramEventsSection({ items }: { items: NewsItem[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const displayItems = useMemo(
    () =>
      items
        .filter((item) => item.image !== null && item.image !== undefined)
        .slice(0, 2),
    [items]
  );
  const channel = process.env.NEXT_PUBLIC_TG_CHANNEL || "kudypityCherkasy";

  return (
    <section
      ref={sectionRef}
      id="kudy"
      className="relative overflow-hidden py-20 bg-[#071a2e]"
    >
      <div className="relative mx-2 px-10 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
        {/* ================= ЛІВА КОЛОНКА (ТЕКСТ + АНІМАЦІЯ) ================= */}
        <div className="relative self-center">
          {/* Анімація на задньому плані (z-0), під усіма текстовими та інтерактивними елементами */}
          <SearchPathAnimation sectionRef={sectionRef} />

          <div className="relative z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[oklch(0.99_0.002_90)]/12 text-[oklch(0.99_0.002_90)] text-sm font-semibold mb-5 select-none">
            Telegram-канал
          </div>

          <h2 className="relative z-10 text-4xl font-bold text-[oklch(0.99_0.002_90)] mb-4 leading-snug">
            «Куди піти?» — щодня свіжі події
          </h2>

          <p className="relative z-10 text-[oklch(0.92_0.02_250)] text-base leading-relaxed max-w-lg mb-7">
            Концерти, ярмарки, виставки та маркети Черкас — все в одному каналі.
            Приєднуйся, щоб не пропустити найцікавіше цього тижня.
          </p>

          <a
            href={`https://t.me/${channel}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-20 inline-flex items-center gap-2.5 px-7 py-4 bg-[oklch(0.55_0.19_25)] text-[oklch(0.99_0.002_90)] font-semibold rounded-xl text-base no-underline transition-transform duration-300 hover:scale-105 active:scale-95 shadow-md"
          >
            Підписатись у Telegram →
          </a>
        </div>

        {/* ================= ПРАВА КОЛОНКА (WIDGET 2x2) ================= */}
        <div className="relative z-10 bg-[oklch(0.99_0.002_90)] rounded-[20px] p-5 md:p-6 flex flex-col gap-4 shadow-xl">
          {/* Telegram Header MOCK */}
          <div className="flex items-center gap-3 pb-3 border-b border-[oklch(0.9_0.02_70)] select-none">
            <div className="relative w-10 h-10 mb-5 rounded-xl overflow-hidden select-none">
              <Image
                src="/telegramLogo.jpg"
                alt="Telegram"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
            <div>
              <div className="font-bold text-lg text-[oklch(0.22_0.05_250)]">
                Куди піти? Черкаси
              </div>
              <div className="text-xs text-[oklch(0.5_0.04_250)]">
                @{channel}
              </div>
            </div>
          </div>

          {/* GRID 2x2 OF CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {displayItems.length > 0 ? (
              displayItems.map((item) => {
                const { title, description } = parseTelegramContent(item.content);
                const cardTitle = item.title || title;
                const cardDesc = item.description || description;
                const postLink = `https://t.me/${channel}/${item.telegramId || ""}`;

                return (
                  <a
                    key={item.id}
                    href={postLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col justify-between p-3.5 rounded-xl bg-[oklch(0.94_0.02_70)] border border-[oklch(0.9_0.02_70)]/30 no-underline group transition-all hover:-translate-y-1 hover:shadow-md"
                  >
                    <div>
                      {item.image && (
                        <div className="relative w-full h-80 rounded-lg overflow-hidden mb-2.5">
                          <Image
                            src={item.image}
                            alt={cardTitle}
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}

                      <div className="text-[11px] font-bold text-[oklch(0.46_0.19_25)] uppercase tracking-wide mb-1">
                        {item.date || "Анонс"}
                      </div>

                      <h4 className="font-semibold text-sm text-[oklch(0.22_0.05_250)] line-clamp-1 group-hover:text-[oklch(0.42_0.13_250)] transition-colors mb-1">
                        {cardTitle}
                      </h4>

                      <p className="text-xs text-[oklch(0.42_0.04_250)] line-clamp-2 leading-normal">
                        {cardDesc}
                      </p>
                    </div>

                    <div className="text-sm font-medium text-[oklch(0.42_0.13_250)] mt-2.5 flex items-center gap-1">
                      Читати в TG <span>→</span>
                    </div>
                  </a>
                );
              })
            ) : (
              <>
                {[
                  {
                    date: "Сьогодні, 18:00",
                    title: "Джаз-вечір на набережній",
                    place: "Набережна Дніпра",
                  },
                  {
                    date: "Завтра, 11:00",
                    title: "Ярмарок ремісників",
                    place: "Центральна площа",
                  },
                  {
                    date: "Субота, 19:00",
                    title: "Кіно під відкритим небом",
                    place: "Парк Слави",
                  },
                  {
                    date: "Неділя, 16:00",
                    title: "Воркшоп з живопису",
                    place: "Студія 'Арт'",
                  },
                ].map((fallback) => (
                  <div
                    key={fallback.title}
                    className="p-3.5 rounded-xl bg-[oklch(0.94_0.02_70)] flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-[oklch(0.46_0.19_25)] mb-1">
                        {fallback.date}
                      </div>
                      <div className="text-sm font-semibold text-[oklch(0.22_0.05_250)] mb-1 line-clamp-1">
                        {fallback.title}
                      </div>
                      <div className="text-xs text-[oklch(0.42_0.04_250)]">
                        {fallback.place}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}