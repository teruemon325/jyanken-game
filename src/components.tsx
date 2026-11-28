/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Heart, Star, Cloud } from 'lucide-react';
import { Choice, choiceMeta } from './game';

// Soft floating shapes behind everything
const floaters = [
  { Icon: Heart, className: 'left-[6%] top-[18%] w-6 h-6 text-rose-300', duration: 6, delay: 0 },
  { Icon: Star, className: 'right-[8%] top-[28%] w-5 h-5 text-amber-300', duration: 7, delay: 1 },
  { Icon: Cloud, className: 'left-[10%] top-[62%] w-10 h-10 text-sky-200', duration: 9, delay: 0.5 },
  { Icon: Heart, className: 'right-[12%] top-[70%] w-4 h-4 text-pink-300', duration: 5, delay: 2 },
  { Icon: Star, className: 'left-[45%] top-[88%] w-4 h-4 text-violet-300', duration: 8, delay: 1.5 },
  { Icon: Cloud, className: 'right-[4%] top-[48%] w-8 h-8 text-violet-200', duration: 10, delay: 3 },
];

export function Background({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute inset-0 bg-linear-to-b from-rose-50 via-pink-50 to-violet-50" />
      <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-rose-200/60 blur-3xl" />
      <div className="absolute top-1/3 -right-28 w-80 h-80 rounded-full bg-violet-200/50 blur-3xl" />
      <div className="absolute -bottom-28 left-1/4 w-80 h-80 rounded-full bg-amber-100/70 blur-3xl" />
      {floaters.map(({ Icon, className, duration, delay }, i) => (
        <motion.div
          key={i}
          className={`absolute opacity-60 ${className}`}
          animate={reduceMotion ? undefined : { y: [0, -14, 0], rotate: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration, delay, ease: 'easeInOut' }}
        >
          <Icon className="w-full h-full fill-current" />
        </motion.div>
      ))}
    </div>
  );
}

// Little hearts and stars that pop out from the center
export function Celebration({ count = 14, spread = 1 }: { count?: number; spread?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const distance = (90 + Math.random() * 70) * spread;
        return {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance * 0.8,
          Icon: i % 2 === 0 ? Heart : Star,
          color: ['text-rose-400', 'text-amber-300', 'text-pink-300', 'text-violet-300'][i % 4],
          size: 12 + Math.random() * 10,
        };
      }),
    [count, spread],
  );

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30" aria-hidden="true">
      {pieces.map(({ x, y, Icon, color, size }, i) => (
        <motion.div
          key={i}
          className={`absolute ${color}`}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x, y, scale: 1, opacity: 0, rotate: 90 }}
          transition={{ duration: 1.1, ease: 'easeOut', delay: 0.1 }}
        >
          <Icon style={{ width: size, height: size }} className="fill-current" />
        </motion.div>
      ))}
    </div>
  );
}

export function HandSlot({ choice, isShaking, mirrored }: { choice: Choice | null; isShaking: boolean; mirrored?: boolean }) {
  if (isShaking || choice) {
    return (
      <motion.div
        key={isShaking ? 'shaking' : choice}
        initial={isShaking ? { y: 0, scale: 1 } : { scale: 0.5, opacity: 0 }}
        animate={isShaking ? { y: [0, -20, 0], scale: [1, 1.1, 1] } : { scale: 1, opacity: 1 }}
        transition={isShaking ? { repeat: Infinity, duration: 0.3 } : { type: 'spring', stiffness: 400, damping: 15 }}
        className={`text-6xl drop-shadow-lg ${mirrored ? 'scale-x-[-1]' : ''}`}
      >
        {isShaking ? '✊' : choice && choiceMeta[choice].emoji}
      </motion.div>
    );
  }
  return (
    <div className="w-16 h-16 rounded-full border-4 border-dashed border-rose-200 bg-white/70 flex items-center justify-center text-2xl font-black text-rose-300">
      ?
    </div>
  );
}

export function Hearts({ current, max, color = 'text-rose-400', size = 'w-5 h-5' }: { current: number; max: number; color?: string; size?: string }) {
  return (
    <div className="flex items-center gap-1" role="img" aria-label={`ハート ${current} / ${max}`}>
      {Array.from({ length: max }, (_, i) => {
        const filled = i < current;
        return (
          <motion.div
            key={i}
            initial={false}
            animate={filled ? { scale: 1, opacity: 1 } : { scale: [1.4, 0.8], opacity: 0.35 }}
            transition={{ duration: 0.35 }}
          >
            <Heart className={`${size} ${filled ? `${color} fill-current` : 'text-slate-300'}`} />
          </motion.div>
        );
      })}
    </div>
  );
}

const buttonTones = {
  rose: 'from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 shadow-rose-200 border-rose-500/40',
  sky: 'from-violet-400 to-sky-400 hover:from-violet-500 hover:to-sky-500 shadow-violet-200 border-violet-500/40',
};

export function PrimaryButton({
  children,
  onClick,
  className = '',
  tone = 'rose',
}: {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  tone?: keyof typeof buttonTones;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`px-8 py-3 bg-linear-to-r ${buttonTones[tone]} text-white text-base font-black rounded-full shadow-lg border-b-4 active:border-b-2 transition-colors ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function SecondaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="px-6 py-3 bg-white/90 hover:bg-white text-rose-400 text-base font-black rounded-full shadow-md shadow-rose-100 border-2 border-rose-100 transition-colors"
    >
      {children}
    </motion.button>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative bg-white/80 backdrop-blur border-2 border-white rounded-[2rem] shadow-xl shadow-rose-200/40 ${className}`}>
      {children}
    </div>
  );
}
