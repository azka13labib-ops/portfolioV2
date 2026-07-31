"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const [clickBlobs, setClickBlobs] = useState([]);
  const clickBlobNextId = useRef(0);

  const toggleMenu = () => setIsOpen(!isOpen);

  const cardVariants = {
    initial: {
      opacity: 0,
      scale: 0.2,
      transformOrigin: "90% 5%",
    },
    animate: {
      opacity: 1,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 240,
        damping: 18,
        staggerChildren: 0.04,
        delayChildren: 0.1,
      },
    },
    exit: {
      opacity: 0,
      scale: 0.2,
      transition: {
        duration: 0.25,
        ease: "easeOut",
      },
    },
  };

  const itemVariants = {
    initial: { opacity: 0, x: -10 },
    animate: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 300, damping: 20 } },
    exit: { opacity: 0, x: -5, transition: { duration: 0.2 } },
  };

  const handleHamburgerClick = (e) => {
    toggleMenu();

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const r1 = 30 + Math.random() * 40;
    const r2 = 30 + Math.random() * 40;
    const r3 = 30 + Math.random() * 40;
    const r4 = 30 + Math.random() * 40;
    const borderRad = `${r1}% ${100 - r1}% ${r2}% ${100 - r2}% / ${r3}% ${r4}% ${100 - r4}% ${100 - r3}%`;

    const newBlob = {
      id: clickBlobNextId.current++,
      x,
      y,
      borderRadius: borderRad,
      rotation: Math.random() * 360,
      targetRotation: Math.random() * 90 - 45,
    };

    setClickBlobs((prev) => [...prev, newBlob]);
    setTimeout(() => {
      setClickBlobs((prev) => prev.filter((b) => b.id !== newBlob.id));
    }, 800);
  };

  const menuItems = [
    { label: "Home", href: "#", isDownload: false },
    { label: "About Me", href: "#about", isDownload: false },
    { label: "Skills", href: "#about", isDownload: false },
    { label: "Projects", href: "#about", isDownload: false },
    { label: "Download CV", href: "/pdf/CV 2026.pdf", isDownload: true },
  ];

  // Default to black for Hero section. GSAP will animate this to white.
  const hamburgerStyle = { borderColor: "#000000" };
  const lineStyle = { backgroundColor: "#000000" };

  return (
    <div id="navbar-container" role="navigation" aria-label="Main navigation" className="fixed inset-0 pointer-events-none z-999 transition-opacity duration-300">
      {/* Click-to-Close Backdrop Overlay when Menu is Open */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 w-full h-full bg-black/15 z-40 pointer-events-auto cursor-pointer"
          />
        )}
      </AnimatePresence>
      <header className="absolute top-0 left-0 w-full z-50 flex items-center justify-between py-6 px-8 md:px-16 lg:px-24 bg-transparent pointer-events-none transition-colors">
        {/* Logo */}
        <a id="nav-logo" href="#" className="text-black font-display text-4xl font-bold tracking-widest hover:opacity-80 transition-opacity pointer-events-auto">
          Azka
        </a>

        {/* Circular Hamburger Icon */}
        <button
          onClick={handleHamburgerClick}
          style={hamburgerStyle}
          className="nav-hamburger relative overflow-hidden w-12 h-12 rounded-full flex items-center justify-center border border-black bg-transparent cursor-pointer focus:outline-none transition-transform duration-300 hover:scale-105 active:scale-95 pointer-events-auto z-50"
          aria-label="Toggle Menu"
        >
          <div className="relative w-6 h-6 flex items-center justify-center z-10 pointer-events-none">
            <span
              style={lineStyle}
              className={`nav-hamburger-line h-0.5 w-full absolute transition-all duration-300 ${
                isOpen ? "rotate-45" : "-translate-y-1.5"
              }`}
            />
            <span
              style={lineStyle}
              className={`nav-hamburger-line h-0.5 w-full absolute transition-all duration-200 ${
                isOpen ? "opacity-0" : ""
              }`}
            />
            <span
              style={lineStyle}
              className={`nav-hamburger-line h-0.5 w-full absolute transition-all duration-300 ${
                isOpen ? "-rotate-45" : "translate-y-1.5"
              }`}
            />
          </div>

          {/* Click Blobs */}
          {clickBlobs.map((b) => (
            <motion.span
              key={b.id}
              initial={{ x: b.x - 24, y: b.y - 24, scale: 0.1, opacity: 0.5, rotate: b.rotation, borderRadius: b.borderRadius }}
              animate={{ scale: 2.2, opacity: 0, rotate: b.rotation + b.targetRotation }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="absolute w-12 h-12 bg-white/30 pointer-events-none z-0"
              style={{ left: 0, top: 0, transformOrigin: "center" }}
            />
          ))}
        </button>
      </header>

      {/* Popover Dropdown Menu Card */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={cardVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute top-24 right-4 md:right-16 lg:right-24 w-70 h-77.5 flex items-center justify-center pointer-events-auto backdrop-blur-md bg-white/85 rounded-3xl shadow-[0_15px_40px_rgba(0,0,0,0.12)] border border-white/50 overflow-hidden"
          >
            {/* Hover Image Reveal (Desktop Only) */}
            <div className="hidden lg:block absolute left-full ml-12 top-1/2 -translate-y-1/2 w-70 h-77.5 rounded-2xl overflow-hidden pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500 shadow-2xl border border-white/10"></div>
            {/* Clean Vertical Links (Perfect Readability & Alignment) */}
            <nav className="relative w-full h-full z-10 px-8 py-7 flex flex-col justify-center gap-3 font-sans">
              {menuItems.map((item, idx) => (
                <motion.div
                  key={idx}
                  variants={itemVariants}
                  className="border-b border-neutral-200 last:border-0 pb-2 last:pb-0"
                >
                  {item.isDownload ? (
                    <a
                      href={item.href}
                      download
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-between text-black hover:text-black/80 hover:translate-x-1 transition-all duration-200 text-base font-bold uppercase tracking-wider cursor-pointer py-1"
                    >
                      <span>{item.label}</span>
                      {/* Chevron Down Icon */}
                      <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </a>
                  ) : (
                    <a
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className="block text-neutral-700 hover:text-black hover:translate-x-1 transition-all duration-200 text-base font-semibold cursor-pointer py-1"
                    >
                      {item.label}
                    </a>
                  )}
                </motion.div>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
