
  "use client";

  import { useEffect, useRef, useState } from "react";

  import gsap from "gsap";
  import { useGSAP } from "@gsap/react";
  import { ScrollTrigger } from "gsap/ScrollTrigger";
  import Link from "next/link";

  import { motion } from "motion/react";

  import ArchitectureSection from "../components/UI/ArchitectureSection";
  import { HeroSection } from "./heroMain";
  import { CategoriesSection } from "../components/UI/category";
  import AboutSection from "../components/UI/AboutSection";
  import NewsGrid from "../components/News/newsCards";

  import { Place } from "../components/Places/placeCard";
  import PopPlaceGrid from "../components/Places/placeCard";

  gsap.registerPlugin(ScrollTrigger);

  export default function Home() {
    const [places, setPlaces] = useState<Place[]>([]);
    const [architecture, setArchitecture] = useState<Place[]>([]);
    const [news, setNews] = useState<any[]>([]);

    const [placesLoading, setPlacesLoading] = useState(true);

    const mainRef = useRef<HTMLDivElement>(null);
    const heroTextRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    // ========================================
    // LOAD FEATURED PLACES
    // ========================================

    useEffect(() => {
      const loadPlaces = async () => {
        try {
          const [whereRes, arcitectRes] = await Promise.all([
            fetch("/api/where-to-go", { cache: "no-store" }),
            fetch("/api/arcitect", { cache: "no-store" }),
          ]);

          if (!whereRes.ok) {
            throw new Error("Помилка завантаження популярних місць");
          }

          if (!arcitectRes.ok) {
            throw new Error("Помилка завантаження архітектури");
          }

          const whereData = await whereRes.json();
          const arcitectData = await arcitectRes.json();

          // Перетворюємо записи таблиць на Place[]
          setPlaces(
            whereData.map((item: { place: Place }) => item.place)
          );

          setArchitecture(
            arcitectData.map((item: { place: Place }) => item.place)
          );

        } catch (error) {
          console.error("Помилка завантаження місць:", error);
        } finally {
          setPlacesLoading(false);
        }
      };

      loadPlaces();
    }, []);

    // ========================================
    // LOAD NEWS
    // ========================================

    useEffect(() => {
      const loadNews = async () => {
        try {
          const res = await fetch("/api/news");

          if (!res.ok) {
            throw new Error("Помилка завантаження новин");
          }

          const data = await res.json();

          if (Array.isArray(data)) {
            setNews(data);
          }
        } catch (error) {
          console.error("Помилка завантаження новин:", error);
        }
      };

      loadNews();
    }, []);

    // ========================================
    // GSAP ANIMATIONS
    // ========================================

    useGSAP(
      () => {
        if (heroTextRef.current) {
          gsap.from(heroTextRef.current, {
            y: 60,
            opacity: 0,
            duration: 1.2,
            ease: "power4.out",
          });
        }

        if (triggerRef.current) {
          gsap.fromTo(
            triggerRef.current,
            { x: "-100%", opacity: 0 },
            {
              x: "0%",
              opacity: 1,
              duration: 0.8,
              ease: "power3.out",
              scrollTrigger: {
                trigger: triggerRef.current,
                start: "top 85%",
              },
            }
          );
        }
      },
      { scope: mainRef }
    );

    // ========================================
    // RENDER
    // ========================================

    return (
      <div
        ref={mainRef}
        className="overflow-x-hidden pt-10 lg:pt-0"
      >

        {/* ================= HERO ================= */}

        <HeroSection />

        {/* ================= ABOUT ================= */}

        <AboutSection number="01" />

  {/* ================= POPULAR PLACES ================= */}

  <div className="bg-[#f7f4ed] py-20">
    <motion.section
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.35 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.18,
          },
        },
      }}
      className="relative mx-auto overflow-hidden px-5 sm:px-8 lg:px-12"
    >
      {/* CONTENT */}

      <div className="relative z-10 flex flex-col items-end justify-between gap-8 md:flex-row">
        <div>
          {/* SMALL LABEL */}

          <motion.div
            variants={{
              hidden: {
                opacity: 0,
                y: 15,
              },
              show: {
                opacity: 1,
                y: 0,
                transition: {
                  duration: 0.6,
                },
              },
            }}
            style={{ color: "oklch(0.55 0.19 25)" }}
            className="mb-6 text-sm font-bold uppercase tracking-[0.2em]"
          >
            02 / Популярні місця
          </motion.div>

          {/* TITLE */}

          <motion.h2
            variants={{
              hidden: {
                opacity: 0,
                y: 30,
              },
              show: {
                opacity: 1,
                y: 0,
                transition: {
                  duration: 0.8,
                  ease: [0.16, 1, 0.3, 1],
                },
              },
            }}
            style={{ color: "oklch(0.22 0.05 250)" }}
            className="text-4xl font-bold md:text-5xl"
          >
            Куди піти в{" "}
            <motion.span
              initial={{ color: "oklch(0.55 0.19 25)" }}
              whileInView={{ color: "oklch(0.55 0.19 25)" }}
              transition={{ delay: 0.8, duration: 0.5 }}
            >
              перший день
            </motion.span>
          </motion.h2>
        </div>

        {/* DESCRIPTION */}

        <motion.p
          variants={{
            hidden: {
              opacity: 0,
              x: 40,
            },
            show: {
              opacity: 1,
              x: 0,
              transition: {
                duration: 0.8,
              },
            },
          }}
          style={{ color: "oklch(0.4 0.04 250)" }}
          className="max-w-sm text-[15px] leading-7"
        >
          Топ локацій, які найчастіше радять самі черкащани — від набережної до
          затишних парків.
        </motion.p>
      </div>
    </motion.section>

    {/* ================= POP PLACES GRID ================= */}

    <div className="mx-auto mt-8 px-5 sm:px-8 lg:px-12">
      {!placesLoading && <PopPlaceGrid Places={places} />}
    </div>
  </div>

        {/* ================= ARCHITECTURE ================= */}

        <ArchitectureSection
          Places={architecture}
          number="03"
        />

        {/* ================= EXCURSION ROUTES ================= */}

        <CategoriesSection number="04" />

        {/* ================= NEWS ================= */}

        {news.length > 0 && (
          <NewsGrid items={news} />
        )}

        {/* ================= HELP US ================= */}
        <section className="bg-[#f7f4ed] px-8 py-20 md:px-12">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2
                className="text-3xl font-bold md:text-4xl"
                style={{ color: "oklch(0.22 0.05 250)" }}
              >
                Допоможіть нам стати кращими
              </h2>
              <p
                className="mt-3 max-w-xl text-[15px] leading-7"
                style={{ color: "oklch(0.4 0.04 250)" }}
              >
                Знаєте цікаве місце, помітили помилку або маєте ідею? Напишіть нам, і
                разом зробимо гід Черкасами кращим.
              </p>
            </div>

            <Link
              href="/site/AboutUs"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[oklch(0.55_0.19_25)] px-7 py-4 font-semibold text-white transition-transform duration-300 hover:scale-105"
            >
              Допомогти проєкту →
            </Link>
          </div>
        </section>

      </div>
    );
  }
