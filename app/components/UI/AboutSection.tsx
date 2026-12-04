"use client";

import { motion } from "motion/react";

const RED = "oklch(0.55 0.19 25)";
const NAVY = "oklch(0.22 0.05 250)";
const MUTED = "oklch(0.4 0.04 250)";

const FACTS = [
  { label: "Річка", value: "Дніпро", sub: "Кременчуцьке водосховище" },
  { label: "Відстань", value: "~195 км", sub: "від Києва" },
  { label: "Сезон", value: "Травень — вересень", sub: "найкращий час для міста" },
  { label: "Формат", value: "1–3 дні", sub: "місто та околиці" },
];

const MAIN_IMG = "/che.png";
const SMALL_IMG = "sm.png";

const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] as const },
};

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
              Черкаси — зелений обласний центр на високому правому березі Дніпра. Тут
              широкі бульвари, каштани, пагорби з панорамами й атмосфера спокійного
              міста, у яке приємно повертатися щовечора.
            </p>

            <p className="text-[15px] leading-7" style={{ color: MUTED }}>
              Звідси зручно вирушати до Канева, Чигирина, Умані та Кременчуцького
              водосховища, а всередині міста вас чекають набережна, парки, музеї,
              сакральна архітектура й несподівані локації, як-от буддійський храм
              «Білий Лотос».
            </p>

            <div className="mt-10 grid grid-cols-2 border-l border-t border-black/10">
              {FACTS.map((fact) => (
                <div key={fact.label} className="border-b border-r border-black/10 p-6 md:p-8">
                  <span
                    className="block text-[10px] font-bold uppercase tracking-[0.18em]"
                    style={{ color: RED }}
                  >
                    {fact.label}
                  </span>
                  <strong className="block text-lg md:text-xl" style={{ color: NAVY }}>
                    {fact.value}
                  </strong>
                  <span className="block text-xs" style={{ color: MUTED }}>
                    {fact.sub}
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
                  4 сезони
                </span>
                <span className="text-[11px] uppercase tracking-wider" style={{ color: MUTED }}>
                  комфортних подорожей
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