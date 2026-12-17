import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react'
import { FaLocationDot } from 'react-icons/fa6'
import { SiDiscord, SiGithub, SiProtonmail } from 'react-icons/si'
import { PROFILE } from '../data/profile'
import { PRESS_SPRING, SNAP_SPRING } from '../lib/motion'
import { MarqueeBar } from './MarqueeBar'

function useWibTime() {
  const format = () =>
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date())

  const [time, setTime] = useState(format)

  useEffect(() => {
    const id = window.setInterval(() => setTime(format()), 15000)
    return () => window.clearInterval(id)
  }, [])

  return time
}

export function ContactsSection({
  sectionRef,
  scrollRef,
  mode,
  onBackToTop,
}: {
  sectionRef: React.RefObject<HTMLElement | null>
  scrollRef: React.RefObject<HTMLDivElement | null>
  mode: 'monitor' | 'fullscreen'
  onBackToTop: () => void
}) {
  const [copiedKey, setCopiedKey] = useState<'discord' | 'email' | null>(null)
  const wibTime = useWibTime()

  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  const copyValue = (key: 'discord' | 'email', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {})
    setCopiedKey(key)
    window.setTimeout(() => setCopiedKey(null), 1600)
  }

  return (
    <>
      <section ref={sectionRef} className="w-full bg-[#000000]">
        <MarqueeBar text="CONTACT & COLLAB" bgClass="bg-[#FF2A00]" textClass="text-[#EEFF00]" />

        <div className="flex min-h-[420px] w-full flex-col items-center justify-center px-5 py-14 sm:px-10 sm:py-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ root: scrollRef, once: true, amount: 0.15 }}
            transition={SNAP_SPRING}
            className="relative w-full max-w-[600px] border-[3px] border-[#002EFF] bg-[#A3FF00] p-6 text-[#0A0A0A] sm:p-8"
            style={{ boxShadow: '8px 8px 0px #002EFF' }}
          >
            {/* Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-sans text-[22px] font-bold tracking-[0.06em] text-[#002EFF] sm:text-[24px]">
                CONTACTS | SOCIALS
              </h2>

              <div className="flex items-center gap-2">
                <AnimatePresence>
                  {copiedKey && (
                    <motion.span
                      initial={{ opacity: 0, y: 6, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1, transition: SNAP_SPRING }}
                      exit={{ opacity: 0, y: -4, scale: 0.92, transition: { duration: 0.14 } }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-[#A3FF00]"
                    >
                      <Check size={11} /> Copied!
                    </motion.span>
                  )}
                </AnimatePresence>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#002EFF] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#B8FF00]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B8FF00]" />
                  AVAILABLE
                </span>
              </div>
            </div>

            {/* 2x2 Interactive App-Tile Grid */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* 1. Discord */}
              <motion.button
                type="button"
                onPointerDown={stop}
                onClick={(e) => {
                  e.stopPropagation()
                  copyValue('discord', PROFILE.handles.discord)
                }}
                whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
                style={{ boxShadow: '3px 3px 0px #0A0A0A' }}
                className="flex items-center gap-3 rounded-[12px] border-[2px] border-[#0A0A0A] bg-[#F4F4F2] p-3 text-left"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-[2px] border-[#0A0A0A] bg-[#5865F2] text-white"
                  style={{ boxShadow: '2px 2px 0px #0A0A0A' }}
                >
                  <SiDiscord className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                    Discord
                  </div>
                  <div className="truncate font-sans text-[13.5px] font-bold text-[#0A0A0A]">
                    {PROFILE.handles.discord}
                  </div>
                </div>
                <span
                  className={`ml-auto inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase ${
                    copiedKey === 'discord' ? 'text-[#16A34A]' : 'text-[#52525B]'
                  }`}
                >
                  {copiedKey === 'discord' ? (
                    <>
                      <Check size={11} /> COPIED
                    </>
                  ) : (
                    <>
                      <Copy size={11} /> COPY
                    </>
                  )}
                </span>
              </motion.button>

              {/* 2. GitHub */}
              <motion.a
                href={`https://${PROFILE.handles.github}`}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={stop}
                onClick={stop}
                whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
                style={{ boxShadow: '3px 3px 0px #0A0A0A' }}
                className="flex items-center gap-3 rounded-[12px] border-[2px] border-[#0A0A0A] bg-[#F4F4F2] p-3 text-left"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-[2px] border-[#0A0A0A] bg-[#181717] text-white"
                  style={{ boxShadow: '2px 2px 0px #0A0A0A' }}
                >
                  <SiGithub className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                    GitHub
                  </div>
                  <div className="truncate font-sans text-[13.5px] font-bold text-[#0A0A0A]">
                    azka13labib-ops
                  </div>
                </div>
                <span className="ml-auto inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-semibold uppercase text-[#52525B]">
                  OPEN <ArrowUpRight size={11} />
                </span>
              </motion.a>

              {/* 3. Email (Proton Mail) */}
              <motion.button
                type="button"
                onPointerDown={stop}
                onClick={(e) => {
                  e.stopPropagation()
                  copyValue('email', 'azka.labib@proton.me')
                }}
                whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
                whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
                style={{ boxShadow: '3px 3px 0px #0A0A0A' }}
                className="flex items-center gap-3 rounded-[12px] border-[2px] border-[#0A0A0A] bg-[#F4F4F2] p-3 text-left"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-[2px] border-[#0A0A0A] bg-[#6D4AFF] text-white"
                  style={{ boxShadow: '2px 2px 0px #0A0A0A' }}
                >
                  <SiProtonmail className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                    Email
                  </div>
                  <div className="truncate font-sans text-[13px] font-bold text-[#0A0A0A]">
                    azka.labib@proton.me
                  </div>
                </div>
                <span
                  className={`ml-auto inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase ${
                    copiedKey === 'email' ? 'text-[#16A34A]' : 'text-[#52525B]'
                  }`}
                >
                  {copiedKey === 'email' ? (
                    <>
                      <Check size={11} /> COPIED
                    </>
                  ) : (
                    <>
                      <Copy size={11} /> COPY
                    </>
                  )}
                </span>
              </motion.button>

              {/* 4. Location */}
              <div
                style={{ boxShadow: '3px 3px 0px #0A0A0A' }}
                className="flex items-center gap-3 rounded-[12px] border-[2px] border-[#0A0A0A] bg-[#F4F4F2] p-3 text-left"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-[2px] border-[#0A0A0A] bg-[#002EFF] text-white"
                  style={{ boxShadow: '2px 2px 0px #0A0A0A' }}
                >
                  <FaLocationDot className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-500">
                    Location
                  </div>
                  <div className="truncate font-sans text-[13.5px] font-bold text-[#0A0A0A]">
                    East Java, ID
                  </div>
                </div>
                <span className="ml-auto shrink-0 font-mono text-[10px] font-semibold tabular-nums text-[#52525B]">
                  {wibTime} WIB
                </span>
              </div>
            </div>

            {/* Bottom Full-Width Action Strip */}
            <motion.a
              href="mailto:azka.labib@proton.me"
              onPointerDown={stop}
              onClick={stop}
              whileHover={{ x: -2, y: -2, transition: PRESS_SPRING }}
              whileTap={{ x: 2, y: 2, transition: PRESS_SPRING }}
              style={{ boxShadow: '3px 3px 0px #0A0A0A' }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-[10px] border-[2px] border-[#0A0A0A] bg-[#002EFF] py-3.5 font-sans text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#B8FF00]"
            >
              SEND AN EMAIL <ArrowUpRight size={15} />
            </motion.a>
          </motion.div>

          <p className="mt-5 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-[#A1A1AA]">
            FASTEST RESPONSE VIA DISCORD · WIB (UTC+7)
          </p>
        </div>
      </section>

      {/* Slim #000000 Footer Bar */}
      <footer
        className={`flex w-full items-center justify-between border-t border-[#1F1F1F] bg-[#000000] px-5 py-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[#A1A1AA] sm:px-10 ${
          mode === 'monitor' ? 'pr-48' : ''
        }`}
      >
        <span>AZKA LAB © 2026</span>
        <button
          type="button"
          onPointerDown={stop}
          onClick={(e) => {
            e.stopPropagation()
            onBackToTop()
          }}
          className="inline-flex items-center gap-1.5 text-[#A1A1AA] transition-colors hover:text-[#A3FF00]"
        >
          BACK TO TOP <ArrowUp size={12} />
        </button>
      </footer>
    </>
  )
}
