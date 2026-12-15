import { ArrowLeft, CornerDownLeft, Maximize2, Monitor, Move, MousePointer2 } from 'lucide-react'

type HudProps = {
  zoomed: boolean
  ready: boolean
  onFocus: () => void
  onBack: () => void
}

export function Hud({ zoomed, ready, onFocus, onBack }: HudProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-7">
      {/* top row */}
      <div className="flex items-start justify-between">
        {!zoomed && (
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] backdrop-blur-md">
              <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-mint">AZ</span>
            </div>
            <div className="leading-none">
              <div className="text-[13px] font-semibold tracking-[0.16em] text-white">AZKA LAB</div>
              <div className="mt-1 font-mono text-[8px] tracking-[0.24em] text-slate-500">
                PORTFOLIO / WORKSPACE 2026
              </div>
            </div>
          </div>
        )}

        {!zoomed && (
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3 py-1.5 font-mono text-[8.5px] tracking-[0.18em] text-slate-400 backdrop-blur-md md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" />
            ROOM VIEW / DESK_01
          </div>
        )}
      </div>

      {/* bottom row */}
      <div className="flex items-end justify-between gap-4">
        <div className="hidden flex-col gap-1.5 md:flex">
          {zoomed ? (
            <div className="flex items-center gap-2 text-[10px] text-slate-500">
              <CornerDownLeft size={11} className="text-slate-600" />
              Press Esc to return to the desk
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <Move size={11} className="text-slate-500" />
                Drag to orbit · scroll to zoom
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <MousePointer2 size={11} className="text-slate-600" />
                Click the monitor to enter AzkaOS
              </div>
            </>
          )}
        </div>

        <div className="pointer-events-auto ml-auto flex items-center gap-2">
          {zoomed ? (
            <button
              type="button"
              onClick={onBack}
              className="group flex items-center gap-2.5 rounded-full border border-white/12 bg-[#070a0f]/80 px-5 py-3 text-[12px] font-medium text-slate-200 shadow-[0_18px_45px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-all hover:border-mint/30 hover:bg-[#0a1219]/90 hover:text-white active:scale-[0.98]"
            >
              <ArrowLeft size={14} className="text-mint transition-transform group-hover:-translate-x-0.5" />
              Back to Desk
              <span className="ml-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8.5px] text-slate-500">
                ESC
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onFocus}
              disabled={!ready}
              className="group flex items-center gap-2.5 rounded-full border border-mint/20 bg-gradient-to-r from-mint/[0.14] to-cyan-400/[0.1] px-5 py-3 text-[12px] font-medium text-white shadow-[0_18px_45px_-18px_rgba(45,212,191,0.5)] backdrop-blur-xl transition-all hover:border-mint/40 hover:from-mint/[0.22] hover:to-cyan-400/[0.16] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Monitor size={14} className="text-mint" />
              Focus Monitor
              <Maximize2 size={11} className="ml-0.5 text-slate-500 transition-transform group-hover:scale-110 group-hover:text-mint" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
