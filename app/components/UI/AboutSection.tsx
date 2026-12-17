"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  SunMedium,
  CloudSun,
  Cloud,
  CloudFog,
  CloudRain,
  Snowflake,
  CloudDrizzle,
  CloudLightning,
} from "lucide-react";

const RED = "oklch(0.55 0.19 25)";
const NAVY = "oklch(0.22 0.05 250)";
const MUTED = "oklch(0.4 0.04 250)";

const HIGHLIGHTS = [
  {
    label: "Вода",
    value: "Дніпро і водосховище",
    sub: "довга набережна та відкриті горизонти",
  },
  {
    label: "Простір",
    value: "Парки і бульвари",
    sub: "Долина Троянд, Сосновий бір і тихі алеї",
  },
];

const MAIN_IMG = "/che.png";
const SMALL_IMG = "/sm.png";

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] as const },
};

type Weather = {
  temperature: number;
  weathercode: number;
};

function getWeatherIcon(code: number) {
  if (code === 0) return <SunMedium className="h-6 w-6 text-amber-500" />;
  if (code === 1 || code === 2) return <CloudSun className="h-6 w-6 text-amber-400" />;
  if (code === 3) return <Cloud className="h-6 w-6 text-slate-400" />;
  if (code >= 45 && code <= 48) return <CloudFog className="h-6 w-6 text-slate-500" />;
  if (code >= 51 && code <= 67) return <CloudRain className="h-6 w-6 text-sky-500" />;
  if (code >= 71 && code <= 77) return <Snowflake className="h-6 w-6 text-cyan-500" />;
  if (code >= 80 && code <= 82) return <CloudDrizzle className="h-6 w-6 text-sky-400" />;
  if (code >= 95) return <CloudLightning className="h-6 w-6 text-violet-500" />;

  return <Cloud className="h-6 w-6 text-slate-400" />;
}

function getWeatherLabel(code: number) {
  if (code === 0) return "Ясно";
  if (code === 1 || code === 2) return "Мінлива хмарність";
  if (code === 3) return "Хмарно";
  if (code >= 45 && code <= 48) return "Туман";
  if (code >= 51 && code <= 67) return "Дощ";
  if (code >= 71 && code <= 77) return "Сніг";
  if (code >= 80 && code <= 82) return "Злива";
  if (code >= 95) return "Гроза";

  return "Актуальний стан";
}

function CherkasyWeatherWidget() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=49.4444&longitude=32.0598&current_weather=true"
        );
        if (!res.ok) throw new Error("Weather request failed");
        const data = await res.json();
        if (!active) return;

        if (data?.current_weather) {
          setWeather(data.current_weather);
        } else {
          setError(true);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-black/[0.02] px-5 py-4">
      <div>
        <span
          className="block text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ color: RED }}
        >
          Зараз у Черкасах
        </span>
        {loading && (
          <span className="mt-1 block text-sm" style={{ color: MUTED }}>
            Оновлюємо погоду...
          </span>
        )}
        {!loading && (error || !weather) && (
          <span className="mt-1 block text-sm" style={{ color: MUTED }}>
            Дані тимчасово недоступні
          </span>
        )}
        {!loading && !error && weather && (
          <div className="mt-0.5 flex items-baseline gap-2.5">
            <strong className="text-2xl font-bold" style={{ color: NAVY }}>
              {Math.round(weather.temperature)}°C
            </strong>
            <span className="text-xs" style={{ color: MUTED }}>
              {getWeatherLabel(weather.weathercode)}
            </span>
          </div>
        )}
      </div>

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-white shadow-xs">
        {weather ? getWeatherIcon(weather.weathercode) : <Cloud className="h-6 w-6 text-slate-400" />}
      </div>
    </div>
  );
}

export default function AboutSection({ number = "01" }: { number?: string }) {
  return (
    <section id="about" className="relative w-full py-20">
      <div className="relative mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          {/* Текст */}
          <motion.div {...reveal}>
            <p
              className="mb-6 text-sm font-bold uppercase tracking-[0.2em]"
              style={{ color: RED }}
            >
              {number} / Про місто
            </p>

            <h2 className="mb-6 text-4xl font-bold md:text-5xl" style={{ color: NAVY }}>
              Місто, де <span style={{ color: RED }}>Дніпро</span> стає морем
            </h2>

            <p className="mb-5 text-lg leading-8 md:text-xl" style={{ color: NAVY }}>
              Черкаси розтягнулися вздовж високого правого берега й Кременчуцького
              водосховища. Тут легко поєднати прогулянку широкими бульварами,
              вечір біля води та спокійний ритм без зайвої метушні.
            </p>

            <p className="text-[15px] leading-7" style={{ color: MUTED }}>
              У самому місті є набережна, великі зелені зони, музеї та несподівані
              точки — від сакральної архітектури до храму «Білий Лотос».
            </p>

            <CherkasyWeatherWidget />

            <div className="mt-6 grid grid-cols-1 border-l border-t border-black/10 sm:grid-cols-2">
              {HIGHLIGHTS.map((item) => (
                <div key={item.label} className="border-b border-r border-black/10 p-6 md:p-7">
                  <span
                    className="block text-[10px] font-bold uppercase tracking-[0.18em]"
                    style={{ color: RED }}
                  >
                    {item.label}
                  </span>
                  <strong className="mt-1 block text-lg font-bold" style={{ color: NAVY }}>
                    {item.value}
                  </strong>
                  <span className="mt-1 block text-xs leading-5" style={{ color: MUTED }}>
                    {item.sub}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Фото */}
          <motion.div {...reveal} className="relative pb-20">
            <div className="relative overflow-hidden rounded-3xl shadow-xl">
              <img
                src={MAIN_IMG}
                alt="Долина Троянд у Черкасах"
                loading="lazy"
                className="h-[420px] w-full object-cover md:h-[560px]"
              />
              <div className="absolute bottom-6 left-6 rounded-2xl bg-white/90 px-5 py-4 backdrop-blur">
                <span className="block text-2xl font-bold" style={{ color: NAVY }}>
                  Цілий рік
                </span>
                <span className="text-[11px] uppercase tracking-wider" style={{ color: MUTED }}>
                  свій настрій у кожен сезон
                </span>
              </div>
            </div>

            <div className="absolute bottom-0 right-0 h-36 w-36 overflow-hidden rounded-3xl border-8 border-white shadow-xl md:h-56 md:w-56 lg:-right-6">
              <img
                src={SMALL_IMG}
                alt="Зелена алея черкаського парку"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}