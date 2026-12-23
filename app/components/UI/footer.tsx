"use client"

import Link from "next/link"
import { Logo } from "./logo"
import { motion } from "motion/react"
import { Send, MapPin, Mail, ArrowUpRight } from "lucide-react"

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const navLinks = [
    { label: "Про портал", href: "/site/AboutUs" },
  ]
  const channel = process.env.NEXT_PUBLIC_TG_CHANNEL || "kudypityCherkasy";
  return (
    <footer className="relative w-full overflow-hidden border-t border-[oklch(0.9_0.02_250)] bg-white/60">
      {/* легке декоративне світіння, як у хіро-секції, але приглушене */}
      <div className="pointer-events-none absolute  h-72 w-72 rounded-full  blur-3xl" />
      <div className="pointer-events-none absolute  h-72 w-72 rounded-full  blur-3xl" />

      <div className="relative mx-auto px-10 mx-2 py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.3fr_1fr_1fr]">
          {/* Логотип + опис */}
          <div>
            <Link
              href="/"
              className="flex items-center gap-2 transition-opacity hover:opacity-80"
            >
              <Logo />
              <span className="font-['Unbounded'] text-xl font-bold text-[oklch(0.22_0.05_250)]">
                CheTour
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[oklch(0.45_0.03_250)]">
              Козацька історія, набережна Дніпра та тепла атмосфера — відкрий
              Черкаси по-новому разом з нами.
            </p>

            <motion.a
              href={`https://t.me/${channel}`}
              target="_blank"
              whileHover={{ x: 4 }}
              className="mt-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[oklch(0.32_0.11_250)] transition-colors hover:bg-[oklch(0.42_0.13_250)] hover:text-white"
            >
              <Send size={16} />
              Наш Telegram
            </motion.a>
          </div>

          {/* Навігація */}
          <div>
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[oklch(0.55_0.19_25)]">
              Навігація
            </p>
            <nav className="flex flex-col gap-3 text-sm text-[oklch(0.4_0.04_250)]">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex w-fit items-center gap-1 transition-colors hover:text-[oklch(0.22_0.05_250)]"
                >
                  {link.label}
                  <ArrowUpRight
                    size={14}
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                  />
                </Link>
              ))}
            </nav>
          </div>

          {/* Контакти */}
          <div>
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[oklch(0.55_0.19_25)]">
              Контакти
            </p>
            <div className="flex flex-col gap-3 text-sm text-[oklch(0.4_0.04_250)]">
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-[oklch(0.55_0.19_25)]" />
                <span>м. Черкаси, Україна</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-[oklch(0.55_0.19_25)]" />
                <span>hello@chetour.ua</span>
              </div>
            </div>
          </div>
        </div>

        {/* Розділювач */}
        <div className="mt-5 h-px w-full bg-[var(--accent)]" />

              {/* ================= HELP US ================= */}
      <section className="bg-[#ffffff] py-10">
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

      
        {/* Розділювач */}
        <div className="mb-5 h-px w-full bg-[var(--accent)]" />


        {/* Нижня частина */}
        <div className="flex flex-col gap-3 text-xs text-[oklch(0.55_0.02_250)] md:flex-row md:items-center md:justify-between">
          <p>© {currentYear} CheTour. Усі права захищено.</p>
          <div className="flex gap-6">
            {/* <a href="#privacy" className="transition-colors hover:text-[oklch(0.22_0.05_250)]">
              Приватність
            </a>
            <a href="#terms" className="transition-colors hover:text-[oklch(0.22_0.05_250)]">
              Умови
            </a> */}
          </div>
          <p>Зроблено з ❤️ в Україні</p>
        </div>
      </div>
    </footer>
  )
}