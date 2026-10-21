"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { FaGithub, FaExternalLinkAlt, FaTimes, FaExpandAlt, FaCheckCircle, FaStar } from "react-icons/fa";

const projectsData = [
  {
    id: 1,
    title: "SantriCard",
    subtitle: "Closed-Loop Digital Payment Ecosystem",
    featured: true,
    gridSpan: "lg:col-span-8 md:col-span-2",
    description: "Platform digital tertutup (closed-loop) untuk ekosistem pesantren. Memungkinkan transaksi harian tanpa uang tunai (cashless) via QR Code, dilengkapi fitur limit jajan harian dan monitoring riwayat pengeluaran oleh orang tua secara real-time.",
    features: [
      "Transaksi Cashless Cepat via QR Code & RFID",
      "Sistem Wali Santri & Limit Jajan Harian Real-time",
      "Dashboard Rekapitulasi Keuangan & Laporan Otomatis",
      "Manajemen Akun Terorganisir & Multi-role Access"
    ],
    tech: ["Laravel", "Next.js", "Tailwind CSS", "MySQL"],
    image: "https://images.unsplash.com/photo-1557821552-17105176677c?q=80&w=1000&auto=format&fit=crop",
    github: "https://github.com/azka13labib-ops/SantriCard",
    live: "#",
  },
  {
    id: 2,
    title: "CowoBingung",
    subtitle: "2D Story-Driven Visual Novel Game",
    featured: false,
    gridSpan: "lg:col-span-4 md:col-span-1",
    description: "Game visual novel 2D berbasis cerita yang dikembangkan menggunakan Godot Engine. Menampilkan sistem dialogue interaktif yang reusable, multi-outfit system, dan episode berbasis scene dengan environment sekolah MPLS yang imersif.",
    features: [
      "Sistem Dialogue Interaktif & Reusable Dialogue Engine",
      "Multi-Outfit System dengan Sprite Sheet Dinamis",
      "Episode Berbasis Scene & Environment MPLS School"
    ],
    tech: ["Godot", "GDScript"],
    image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=1000&auto=format&fit=crop",
    github: "https://github.com/azka13labib-ops/CowoBingung-",
    live: "#",
    wip: true,
  },
  {
    id: 3,
    title: "Azka Top Up",
    subtitle: "Instant Game Voucher Payment Platform",
    featured: false,
    gridSpan: "lg:col-span-4 md:col-span-1",
    description: "Platform layanan top up game dan voucher digital instan 24/7. Dibangun dengan antarmuka yang cepat dan responsif, memudahkan pengguna melakukan transaksi pembelian dengan berbagai metode pembayaran otomatis.",
    features: [
      "Proses Pembelian Voucher Kilat 24/7 Transaksi Otomatis",
      "Integrasi Multi-Payment Gateway (QRIS, E-Wallet, Transfer)",
      "Cek ID Game Otomatis & Notifikasi Status WhatsApp"
    ],
    tech: ["Next.js", "Laravel", "TypeScript"],
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1000&auto=format&fit=crop",
    github: "https://github.com/azka13labib-ops/fe-azka-top-up",
    live: "#",
  },
  {
    id: 4,
    title: "Spanel",
    subtitle: "Self-Hosted PaaS with AI DevOps Agent",
    featured: false,
    gridSpan: "lg:col-span-4 md:col-span-1",
    description: "Platform self-hosted PaaS modern alternatif Vercel/Railway, dibangun dengan Go single binary yang meng-embed frontend Next.js. Zero-config, zero-downtime deployment dengan AI DevOps Agent untuk diagnostik & optimasi container otomatis.",
    features: [
      "Docker-Native & Zero-Config Buildpack Detection (Node, Python, Go, Static)",
      "GitHub Integration (PAT) & Real-time Metrics via SSE",
      "AI-Assisted Engine untuk Diagnostik Error & Optimasi Config"
    ],
    tech: ["Go", "Next.js", "Docker", "SQLite"],
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=1000&auto=format&fit=crop",
    github: "https://github.com/azka13labib-ops/Spanel",
    live: "#",
  },
  {
    id: 5,
    title: "ArthaOS",
    subtitle: "Modern POS & WhatsApp Commerce Platform",
    featured: false,
    gridSpan: "lg:col-span-4 md:col-span-1",
    description: "Platform kasir POS enterprise & manajemen bisnis ritel terintegrasi untuk UMKM Indonesia. Dilengkapi AI Copilot berbasis Groq LPU, WhatsApp Hub untuk otomasi penjualan, manajemen stok multi-outlet, dan laporan laba rugi real-time.",
    features: [
      "POS Kasir Cepat Multi-Metode (QRIS, Transfer, Kasbon)",
      "WhatsApp Hub & AI Copilot (Groq LPU) untuk Otomasi Bisnis",
      "Manajemen Stok Multi-Outlet & Laporan Laba Rugi Real-time"
    ],
    tech: ["Go", "Next.js", "PostgreSQL", "TypeScript"],
    image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1000&auto=format&fit=crop",
    github: "https://github.com/azka13labib-ops/ArthaOS",
    live: "#",
  }
];

export default function Projects() {
  const [selectedProject, setSelectedProject] = useState(null);

  return (
    <section 
      id="projects" 
      className="relative w-full min-h-screen bg-[#050505] text-white py-24 px-6 md:px-12 lg:px-20 flex flex-col justify-center z-30"
    >
      {/* Background Glow Accents */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-150 h-150 bg-[#FB64B6]/10 rounded-full blur-[160px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto w-full relative z-10">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6 border-b border-white/10 pb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FB64B6] animate-pulse"></span>
              <span className="font-mono text-xs text-[#FB64B6] tracking-widest uppercase font-bold">Curated Works</span>
            </div>
            <h2 className="font-orbitron font-black text-4xl md:text-6xl text-white tracking-tight">
              FEATURED <span className="text-[#FB64B6]">PROJECTS</span>
            </h2>
          </div>
          <p className="font-mono text-neutral-400 max-w-md text-xs md:text-sm leading-relaxed">
            Eksplorasi kumpulan proyek pilihan yang dirancang dengan arsitektur bersih, performa tinggi, dan antarmuka modern.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
          {projectsData.map((project) => (
            <motion.div
              key={project.id}
              whileHover={{ y: -6 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              onClick={() => setSelectedProject(project)}
              role="button"
              aria-label={`View details for ${project.title}`}
              className={`${project.gridSpan} group relative bg-[#0e0e0e] border border-white/10 hover:border-[#FB64B6]/50 rounded-3xl overflow-hidden cursor-pointer shadow-xl flex flex-col justify-between transition-colors duration-300 min-h-90 md:min-h-100`}
            >
              {/* Background Image Container */}
              <div className="absolute inset-0 z-0 overflow-hidden">
                <Image 
                  src={project.image} 
                  alt={project.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover object-center opacity-25 group-hover:opacity-45 group-hover:scale-105 transition-all duration-700 ease-out" 
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#0e0e0e] via-[#0e0e0e]/80 to-transparent"></div>
              </div>

              {/* Card Top Badges */}
              <div className="relative z-10 p-6 md:p-8 flex items-center justify-between">
                {project.featured ? (
                  <span className="flex items-center gap-1.5 px-3.5 py-1 text-[11px] font-mono font-bold bg-[#FB64B6] text-black rounded-full uppercase tracking-wider shadow-[0_0_15px_rgba(251,100,182,0.4)]">
                    <FaStar className="text-[10px]" /> Featured Case Study
                  </span>
                ) : project.wip ? (
                  <span className="flex items-center gap-1.5 px-3 py-1 text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full uppercase tracking-wider backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse inline-block"></span> In Progress
                  </span>
                ) : (
                  <span className="px-3 py-1 text-[10px] font-mono text-white/60 bg-white/10 rounded-full uppercase tracking-wider backdrop-blur-md border border-white/10">
                    Project 0{project.id}
                  </span>
                )}

                <div className="w-10 h-10 rounded-full bg-black/50 border border-white/10 flex items-center justify-center text-white/70 group-hover:text-[#FB64B6] group-hover:border-[#FB64B6]/50 group-hover:bg-[#FB64B6]/10 transition-all duration-300">
                  <FaExpandAlt className="text-xs group-hover:scale-110 transition-transform" />
                </div>
              </div>

              {/* Card Bottom Content */}
              <div className="relative z-10 p-6 md:p-8 pt-0">
                {/* Tech Stack Pills */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {project.tech.map((t, i) => (
                    <span 
                      key={i} 
                      className="px-2.5 py-0.5 text-[10px] font-mono font-semibold bg-[#FB64B6]/10 text-[#FB64B6] border border-[#FB64B6]/20 rounded-md uppercase"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Title & Subtitle */}
                <h3 className="font-orbitron font-black text-2xl md:text-3xl text-white group-hover:text-[#FB64B6] transition-colors duration-300 mb-1">
                  {project.title}
                </h3>
                <p className="font-mono text-xs text-neutral-400 mb-3 font-medium">
                  {project.subtitle}
                </p>

                <p className="font-mono text-xs text-neutral-400 line-clamp-2 leading-relaxed opacity-90">
                  {project.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Case Study Modal Dialog */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProject.title} case study`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-black/85 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[85vh] bg-[#0c0c0c] border border-white/15 rounded-3xl overflow-hidden flex flex-col shadow-2xl relative scrollbar-hide"
            >
              {/* Modal Header Bar */}
              <div className="flex items-center justify-between px-6 py-4 bg-[#141414] border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="w-3 h-3 rounded-full bg-[#FB64B6]"></span>
                  <span className="font-orbitron font-bold text-sm text-white tracking-widest uppercase">
                    Case Study Showcase
                  </span>
                </div>
                <button 
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close dialog"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <FaTimes className="text-sm" />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="overflow-y-auto p-6 md:p-10 space-y-8">
                {/* Banner Image */}
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                  <Image 
                    src={selectedProject.image} 
                    alt={selectedProject.title} 
                    fill
                    sizes="(max-width: 768px) 100vw, 800px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent"></div>
                  <div className="absolute bottom-6 left-6 right-6">
                    <span className="px-3 py-1 text-[10px] font-mono font-bold bg-[#FB64B6] text-black rounded-full uppercase tracking-wider">
                      {selectedProject.tech[0]} Stack
                    </span>
                    <h2 className="font-orbitron font-black text-3xl md:text-5xl text-white mt-2">
                      {selectedProject.title}
                    </h2>
                  </div>
                </div>

                {/* Subtitle & Description */}
                <div>
                  <h3 className="font-orbitron font-bold text-lg text-[#FB64B6] mb-2">
                    {selectedProject.subtitle}
                  </h3>
                  <p className="font-mono text-neutral-300 text-sm leading-relaxed">
                    {selectedProject.description}
                  </p>
                </div>

                {/* Key Features */}
                <div>
                  <h4 className="font-orbitron font-bold text-white text-base mb-4 uppercase tracking-wider">
                    Fitur & Arsitektur Utama
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedProject.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/5">
                        <FaCheckCircle className="text-[#FB64B6] text-sm shrink-0 mt-0.5" />
                        <span className="font-mono text-xs text-neutral-300">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tech Stack Used */}
                <div>
                  <h4 className="font-orbitron font-bold text-white text-base mb-3 uppercase tracking-wider">
                    Teknologi yang Digunakan
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.tech.map((t, i) => (
                      <span key={i} className="px-3.5 py-1.5 text-xs font-mono font-bold bg-[#FB64B6]/15 text-[#FB64B6] border border-[#FB64B6]/30 rounded-xl">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action CTA Buttons */}
                <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-white/10">
                  <a 
                    href={selectedProject.live} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="flex items-center gap-2 px-7 py-3.5 bg-[#FB64B6] text-black font-bold font-orbitron text-xs md:text-sm hover:bg-white transition-all rounded-full shadow-[0_0_20px_rgba(251,100,182,0.4)]"
                  >
                    <FaExternalLinkAlt className="text-xs" /> Live Preview
                  </a>
                  <a 
                    href={selectedProject.github} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="flex items-center gap-2 px-7 py-3.5 bg-white/5 text-white border border-white/20 font-bold font-orbitron text-xs md:text-sm hover:bg-white/15 transition-all rounded-full"
                  >
                    <FaGithub className="text-sm" /> Source Code
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
