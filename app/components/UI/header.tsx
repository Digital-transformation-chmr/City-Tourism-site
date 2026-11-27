"use client";

import Link from "next/link";
import { Identity } from "./identity";
import { useEffect, useRef, useState } from "react";
import { Houses } from "./houses";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

const BREAKPOINT_PX = 1100;

// Нормалізація пробілів у className для уникнення hydration mismatch
const normalizeClassName = (value: string) =>
  value.replace(/\s+/g, " ").trim();

const navItems = [
  { href: "/Attractions", label: "Куди піти?" },
  { href: "/WhereToEat", label: "Де поїсти?" },
  { href: "/Hotels", label: "Де зупинитись?" },
  { href: "/InteractiveMap", label: "Інтерактивна карта" },
];

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const pathname = usePathname();

  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);

  const tl = useRef<gsap.core.Timeline | null>(null);

  // -----------------------------
  // BREAKPOINT TRACKING
  // -----------------------------
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      `(max-width: ${BREAKPOINT_PX - 1}px)`
    );

    const handleResize = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
    };

    handleResize(mediaQuery);

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  // -----------------------------
  // SCROLL
  // -----------------------------
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // -----------------------------
  // THEME
  // -----------------------------
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const isDark = savedTheme === "dark";

    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  // -----------------------------
  // GSAP MOBILE MENU
  // -----------------------------
  useGSAP(
    () => {
      if (!isMobile || !menuRef.current) return;

      tl.current = gsap.timeline({ paused: true });

      tl.current
        .to(
          line1Ref.current,
          {
            y: 8,
            rotate: 45,
            duration: 0.3,
            ease: "power2.out",
          },
          0
        )
        .to(
          line2Ref.current,
          {
            opacity: 0,
            scaleX: 0,
            duration: 0.2,
            ease: "power2.out",
          },
          0
        )
        .to(
          line3Ref.current,
          {
            y: -8,
            rotate: -45,
            duration: 0.3,
            ease: "power2.out",
          },
          0
        )
        .to(
          menuRef.current,
          {
            height: "auto",
            opacity: 1,
            duration: 0.4,
            ease: "power3.out",
          },
          0
        );

      const links = menuRef.current.querySelectorAll(".mobile-link");

      if (links?.length) {
        tl.current.fromTo(
          links,
          { x: 40, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            stagger: 0.07,
            duration: 0.3,
            ease: "power2.out",
          },
          "-=0.2"
        );
      }
    },
    {
      scope: headerRef,
      dependencies: [isMobile],
    }
  );

  // -----------------------------
  // GSAP DESKTOP HEADER — анімація при переході на нову сторінку
  // -----------------------------
  useGSAP(
    () => {
      if (isMobile) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reduceMotion) return;

      const links = gsap.utils.toArray<HTMLElement>(".desktop-link");
      const underline = headerRef.current?.querySelector(
        ".nav-underline-active"
      );
      const logo = headerRef.current?.querySelector(".header-logo");
      const houses = headerRef.current?.querySelector(".header-houses");

      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      if (logo) {
        timeline.fromTo(
          logo,
          { opacity: 0 },
          { opacity: 1, duration: 0.5, clearProps: "opacity" },
          0
        );
      }

      if (links.length) {
        timeline.fromTo(
          links,
          { y: -14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.08,
            clearProps: "transform,opacity",
          },
          0.05
        );
      }

      if (underline) {
        timeline.fromTo(
          underline,
          { scaleX: 0, opacity: 0, transformOrigin: "50% 50%" },
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.45,
            ease: "back.out(2)",
            clearProps: "transform,opacity",
          },
          0.35
        );
      }

      if (houses) {
        timeline.fromTo(
          houses,
          { x: 20, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.5,
            clearProps: "transform,opacity",
          },
          0.2
        );
      }
    },
    {
      scope: headerRef,
      dependencies: [pathname, isMobile],
    }
  );

  // -----------------------------
  // OPEN / CLOSE MENU
  // -----------------------------
  useEffect(() => {
    if (!tl.current) return;

    if (menuOpen) {
      tl.current.play();
    } else {
      tl.current.reverse();
    }
  }, [menuOpen]);

  // -----------------------------
  // CLOSE MENU AFTER NAVIGATION
  // -----------------------------
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header
      ref={headerRef}
      className={normalizeClassName(`
        fixed z-[100]
        left-0 right-0
        transition-all duration-300 ease-out
        ${
          scrolled
            ? "top-3 mx-3 rounded-2xl"
            : "top-0"
        }
        bg-black/45
        backdrop-blur-xl
        border border-white/10
        shadow-[0_8px_30px_rgba(0,0,0,0.25)]
      `)}
    >
      <div
        className={normalizeClassName(`
          h-[50px] md:h-[60px]
          px-5 sm:px-6 md:px-8 lg:px-10
          flex items-center justify-between
          transition-all duration-300
        `)}
      >
        {/* LOGO */}
        <Link
          href="/"
          className={normalizeClassName(`
            header-logo
            flex items-center
            shrink-0
            transition-transform duration-300
            hover:scale-[1.03]
          `)}
        >
          <Identity />
        </Link>

        {/* DESKTOP NAVIGATION */}
        {!isMobile && (
          <nav
            className={normalizeClassName(`
              flex
              ml-auto
              items-center
              gap-2 lg:gap-3
              font-heading
            `)}
          >
            {navItems.map((item) => {
              const isActive = pathname === "/site" + item.href;

              return (
                <Link
                  key={item.href}
                  href={"/site" + item.href}
                  className={normalizeClassName(`
                    desktop-link
                    relative
                    px-4 lg:px-5
                    py-2.5
                    rounded-xl
                    text-sm lg:text-base
                    font-semibold
                    whitespace-nowrap
                    transition-colors duration-300
                    ${
                      isActive
                        ? `
                          text-white
                          bg-white/12
                          shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]
                        `
                        : `
                          text-white/80
                          hover:text-white
                          hover:bg-white/8
                        `
                    }
                  `)}
                >
                  {item.label}

                  <span
                    className={normalizeClassName(`
                      ${isActive ? "nav-underline-active" : ""}
                      absolute
                      left-1/2
                      -translate-x-1/2
                      -bottom-[2px]
                      h-[3px]
                      rounded-full
                      bg-[var(--accent)]
                      ${
                        isActive
                          ? "w-8 opacity-100"
                          : "w-0 opacity-0"
                      }
                    `)}
                  />
                </Link>
              );
            })}
          </nav>
        )}

        {/* HOUSES */}
        {!isMobile && (
          <div className="header-houses flex items-center">
            <Houses />
          </div>
        )}

        {/* MOBILE BURGER BUTTON */}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Закрити меню" : "Відкрити меню"}
            aria-expanded={menuOpen}
            className={normalizeClassName(`
              flex
              ml-auto
              relative
              z-[110]
              w-11 h-11
              rounded-xl
              flex-col
              items-center
              justify-center
              transition-all duration-300
              hover:bg-white/10
              active:scale-95
            `)}
          >
            <span
              ref={line1Ref}
              className="block w-6 h-[2px] bg-white rounded-full will-change-transform"
            />

            <span
              ref={line2Ref}
              className="block w-6 h-[2px] bg-white rounded-full my-[6px] will-change-transform"
            />

            <span
              ref={line3Ref}
              className="block w-6 h-[2px] bg-white rounded-full will-change-transform"
            />
          </button>
        )}
      </div>

      {/* MOBILE MENU CONTAINER */}
      {isMobile && (
        <div
          ref={menuRef}
          className={normalizeClassName(`
            overflow-hidden
            h-0
            opacity-0
            border-t
            border-white/10
          `)}
        >
          <nav className="px-5 py-5 flex flex-col gap-2">
            {navItems.map((item) => {
              const isActive = pathname === "/site" + item.href;

              return (
                <Link
                  key={item.href}
                  href={"/site" + item.href}
                  onClick={() => setMenuOpen(false)}
                  className={normalizeClassName(`
                    mobile-link
                    block
                    px-4
                    py-3.5
                    rounded-xl
                    text-base
                    font-semibold
                    will-change-transform
                    transition-all duration-300
                    ${
                      isActive
                        ? `
                          text-white
                          bg-white/12
                          border border-white/10
                        `
                        : `
                          text-white/80
                          hover:text-white
                          hover:bg-white/8
                        `
                    }
                  `)}
                >
                  <div className="flex items-center justify-between">
                    <span>{item.label}</span>

                    {isActive && (
                      <span
                        className={normalizeClassName(`
                          w-2
                          h-2
                          rounded-full
                          bg-[var(--accent)]
                          shadow-[0_0_10px_var(--accent)]
                        `)}
                      />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;