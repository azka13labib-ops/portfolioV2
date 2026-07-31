"use client";

import { useState, useEffect } from "react";

// Lazy-loaded Three.js canvas - only on desktop, only after LCP
function ThreeCanvas() {
  const [ThreeComponent, setThreeComponent] = useState(null);

  useEffect(() => {
    // Only load Three.js on non-mobile devices to avoid LCP penalty
    const isMobile = window.innerWidth < 768;
    if (isMobile) return;

    // Defer after LCP by waiting for page to be idle
    const load = () => {
      import("./ThreeCanvas").then((mod) => {
        setThreeComponent(() => mod.default);
      });
    };

    if ("requestIdleCallback" in window) {
      requestIdleCallback(load, { timeout: 2000 });
    } else {
      setTimeout(load, 1000);
    }
  }, []);

  if (!ThreeComponent) return null;
  return <ThreeComponent />;
}

// CSS-only particle background for mobile (zero JS cost)
function CSSParticles() {
  return (
    <div className="absolute inset-0 z-0 w-full h-full overflow-hidden pointer-events-none md:hidden" aria-hidden="true">
      {Array.from({ length: 20 }).map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-[#FB64B6]/30"
          style={{
            width: `${2 + (i % 4)}px`,
            height: `${2 + (i % 4)}px`,
            left: `${(i * 17 + 5) % 95}%`,
            top: `${(i * 23 + 10) % 90}%`,
            animation: `pulse ${2 + (i % 3)}s ease-in-out infinite`,
            animationDelay: `${(i * 0.3) % 2}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function ThreeBg() {
  return (
    <>
      {/* CSS particles on mobile - no JS cost */}
      <CSSParticles />
      {/* Three.js only on desktop, after LCP */}
      <div className="hidden md:block absolute inset-0 z-0 w-full h-full overflow-hidden pointer-events-none">
        <ThreeCanvas />
      </div>
    </>
  );
}
