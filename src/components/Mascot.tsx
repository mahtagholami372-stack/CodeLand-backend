import { motion } from 'motion/react';

export type MascotMood = 'idle' | 'thinking' | 'happy' | 'sad' | 'celebrating';

interface MascotProps {
  mood?: MascotMood;
  size?: number;
  speech?: string;
}

export function Mascot({ mood = 'idle', size = 84, speech }: MascotProps) {
  const visorColor =
    mood === 'happy' || mood === 'celebrating'
      ? '#10B981'
      : mood === 'sad'
        ? '#F43F5E'
        : mood === 'thinking'
          ? '#F59E0B'
          : '#38BDF8';

  const bodyAnimate =
    mood === 'celebrating'
      ? { y: [0, -10, 0, -6, 0], rotate: [0, -4, 4, -2, 0] }
      : mood === 'happy'
        ? { y: [0, -6, 0], scale: [1, 1.04, 1] }
        : mood === 'sad'
          ? { x: [0, -4, 4, -3, 0] }
          : { y: [0, -3, 0] };

  const transition =
    mood === 'idle'
      ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const }
      : { duration: 0.55, ease: 'easeOut' as const };

  return (
    <div className="flex items-center gap-3">
      <motion.div
        animate={bodyAnimate}
        transition={transition}
        style={{ width: size, height: size }}
        className="relative shrink-0 select-none"
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
          {/* Antenna */}
          <line x1="60" y1="14" x2="60" y2="28" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="11" r="6" fill={visorColor} />

          {/* Ear pods */}
          <rect x="14" y="46" width="10" height="24" rx="5" fill="#475569" />
          <rect x="96" y="46" width="10" height="24" rx="5" fill="#475569" />

          {/* Head shell */}
          <rect x="22" y="28" width="76" height="58" rx="18" fill="#1E293B" stroke="#334155" strokeWidth="3" />

          {/* Visor screen */}
          <rect x="31" y="39" width="58" height="32" rx="10" fill="#0D1117" stroke={visorColor} strokeWidth="2" />

          {/* Eyes */}
          {mood === 'happy' || mood === 'celebrating' ? (
            <>
              <path d="M40 55 Q46 47 52 55" stroke={visorColor} strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M68 55 Q74 47 80 55" stroke={visorColor} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </>
          ) : mood === 'sad' ? (
            <>
              <path d="M41 51 L51 58 M51 51 L41 58" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
              <path d="M69 51 L79 58 M79 51 L69 58" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="46" cy="54" r="5" fill={visorColor} />
              <circle cx="74" cy="54" r="5" fill={visorColor} />
            </>
          )}

          {/* Mouth / code prompt */}
          {mood === 'celebrating' ? (
            <path d="M51 64 Q60 70 69 64" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : mood === 'thinking' ? (
            <circle cx="60" cy="64" r="2.5" fill="#F59E0B" />
          ) : (
            <line x1="53" y1="64" x2="67" y2="64" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          )}

          {/* Body */}
          <rect x="36" y="90" width="48" height="22" rx="9" fill="#334155" />
          <rect x="49" y="96" width="22" height="10" rx="4" fill={visorColor} fillOpacity="0.85" />
        </svg>
      </motion.div>

      {speech && (
        <div className="flex-1 rounded-2xl border border-slate-200/90 bg-slate-50/90 px-4 py-3 text-xs sm:text-sm leading-6 text-slate-700">
          {speech}
        </div>
      )}
    </div>
  );
}
