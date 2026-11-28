/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Sparkles, RotateCcw, Heart, Star, Cloud, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { audioEngine } from './audio';

type Choice = 'rock' | 'paper' | 'scissors';
type Result = 'win' | 'lose' | 'draw' | null;

const choices: {
  id: Choice;
  emoji: string;
  label: string;
  button: string;
  text: string;
  ring: string;
}[] = [
  {
    id: 'rock',
    emoji: '✊',
    label: 'グー',
    button: 'from-rose-100 to-rose-200 border-rose-300',
    text: 'text-rose-500',
    ring: 'ring-rose-300',
  },
  {
    id: 'scissors',
    emoji: '✌️',
    label: 'チョキ',
    button: 'from-amber-50 to-amber-100 border-amber-300',
    text: 'text-amber-500',
    ring: 'ring-amber-300',
  },
  {
    id: 'paper',
    emoji: '🖐️',
    label: 'パー',
    button: 'from-emerald-50 to-emerald-100 border-emerald-300',
    text: 'text-emerald-500',
    ring: 'ring-emerald-300',
  },
];

const resultStyles = {
  win: {
    title: 'やったね！',
    message: 'あなたの かち だよ！✨',
    gradient: 'from-rose-500 to-pink-400',
    overlay: 'from-rose-50/95 to-pink-100/95',
  },
  lose: {
    title: 'ざんねん…',
    message: 'つぎは かてるよ！🍀',
    gradient: 'from-slate-400 to-indigo-300',
    overlay: 'from-slate-50/95 to-indigo-50/95',
  },
  draw: {
    title: 'あいこ！',
    message: 'もういっかい やろう！🌸',
    gradient: 'from-amber-400 to-orange-300',
    overlay: 'from-amber-50/95 to-orange-50/95',
  },
} as const;

// Soft floating shapes behind everything
const floaters = [
  { Icon: Heart, className: 'left-[6%] top-[18%] w-6 h-6 text-rose-300', duration: 6, delay: 0 },
  { Icon: Star, className: 'right-[8%] top-[28%] w-5 h-5 text-amber-300', duration: 7, delay: 1 },
  { Icon: Cloud, className: 'left-[10%] top-[62%] w-10 h-10 text-sky-200', duration: 9, delay: 0.5 },
  { Icon: Heart, className: 'right-[12%] top-[70%] w-4 h-4 text-pink-300', duration: 5, delay: 2 },
  { Icon: Star, className: 'left-[45%] top-[88%] w-4 h-4 text-violet-300', duration: 8, delay: 1.5 },
  { Icon: Cloud, className: 'right-[4%] top-[48%] w-8 h-8 text-violet-200', duration: 10, delay: 3 },
];

function Background({ reduceMotion }: { reduceMotion: boolean }) {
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

// Little hearts and stars that pop out when you win
function Celebration() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        const distance = 90 + Math.random() * 70;
        return {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance * 0.8,
          Icon: i % 2 === 0 ? Heart : Star,
          color: ['text-rose-400', 'text-amber-300', 'text-pink-300', 'text-violet-300'][i % 4],
          size: 12 + Math.random() * 10,
        };
      }),
    [],
  );

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30" aria-hidden="true">
      {pieces.map(({ x, y, Icon, color, size }, i) => (
        <motion.div
          key={i}
          className={`absolute ${color}`}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x, y, scale: 1, opacity: 0, rotate: 90 }}
          transition={{ duration: 1.1, ease: 'easeOut', delay: 0.15 }}
        >
          <Icon style={{ width: size, height: size }} className="fill-current" />
        </motion.div>
      ))}
    </div>
  );
}

function HandSlot({ choice, isShaking, mirrored }: { choice: Choice | null; isShaking: boolean; mirrored?: boolean }) {
  if (isShaking || choice) {
    return (
      <motion.div
        key={isShaking ? 'shaking' : choice}
        initial={isShaking ? { y: 0, scale: 1 } : { scale: 0.5, opacity: 0 }}
        animate={isShaking ? { y: [0, -20, 0], scale: [1, 1.1, 1] } : { scale: 1, opacity: 1 }}
        transition={isShaking ? { repeat: Infinity, duration: 0.3 } : { type: 'spring', stiffness: 400, damping: 15 }}
        className={`text-7xl drop-shadow-lg ${mirrored ? 'scale-x-[-1]' : ''}`}
      >
        {isShaking ? '✊' : choices.find((c) => c.id === choice)?.emoji}
      </motion.div>
    );
  }
  return (
    <div className="w-20 h-20 rounded-full border-4 border-dashed border-rose-200 bg-white/70 flex items-center justify-center text-3xl font-black text-rose-300">
      ?
    </div>
  );
}

export default function App() {
  const [userChoice, setUserChoice] = useState<Choice | null>(null);
  const [computerChoice, setComputerChoice] = useState<Choice | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [score, setScore] = useState({ user: 0, computer: 0 });
  const [isShaking, setIsShaking] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [round, setRound] = useState(0);
  const reduceMotion = useReducedMotion() ?? false;

  // Background music control using the procedural audio engine
  useEffect(() => {
    if (isMuted) {
      audioEngine.stopBgm();
    } else {
      audioEngine.startBgm();
    }
    return () => {
      audioEngine.stopBgm();
    };
  }, [isMuted]);

  const getResult = (user: Choice, computer: Choice): Result => {
    if (user === computer) return 'draw';
    if (
      (user === 'rock' && computer === 'scissors') ||
      (user === 'paper' && computer === 'rock') ||
      (user === 'scissors' && computer === 'paper')
    ) {
      return 'win';
    }
    return 'lose';
  };

  const handleChoice = (choice: Choice) => {
    if (isShaking) return;

    if (!isMuted) audioEngine.playSe('choice');

    setUserChoice(null);
    setComputerChoice(null);
    setResult(null);
    setIsShaking(true);

    setTimeout(() => {
      const computer = choices[Math.floor(Math.random() * choices.length)].id;
      const gameResult = getResult(choice, computer);

      setUserChoice(choice);
      setComputerChoice(computer);
      setResult(gameResult);
      setIsShaking(false);
      setRound((r) => r + 1);

      if (!isMuted) {
        if (gameResult === 'win') audioEngine.playSe('win');
        else if (gameResult === 'lose') audioEngine.playSe('lose');
        else audioEngine.playSe('draw');
      }

      if (gameResult === 'win') {
        setScore((prev) => ({ ...prev, user: prev.user + 1 }));
      } else if (gameResult === 'lose') {
        setScore((prev) => ({ ...prev, computer: prev.computer + 1 }));
      }
    }, 1000);
  };

  const resetGame = () => {
    setUserChoice(null);
    setComputerChoice(null);
    setResult(null);
    setScore({ user: 0, computer: 0 });
  };

  const style = result ? resultStyles[result] : null;

  return (
    <div className="relative isolate min-h-screen text-rose-900 font-sans selection:bg-rose-200">
      <Background reduceMotion={reduceMotion} />

      {/* Header */}
      <header className="px-4 py-4 sm:p-6 flex justify-between items-center gap-2 bg-white/60 backdrop-blur-md sticky top-0 z-10 border-b-2 border-white shadow-sm shadow-rose-100">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <motion.div
            animate={reduceMotion ? undefined : { rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="hidden min-[360px]:flex w-10 h-10 sm:w-12 sm:h-12 shrink-0 bg-linear-to-br from-rose-400 to-pink-300 rounded-2xl items-center justify-center shadow-lg shadow-rose-200"
          >
            <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
          </motion.div>
          <h1 className="text-lg min-[360px]:text-xl sm:text-2xl font-black tracking-tight whitespace-nowrap bg-linear-to-r from-rose-500 to-pink-400 bg-clip-text text-transparent">
            ふわふわじゃんけん
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-2.5 sm:p-3 rounded-full transition-all shadow-sm border-2 active:scale-90 ${
              isMuted ? 'bg-white/80 text-slate-400 border-slate-200' : 'bg-rose-100 text-rose-500 border-rose-200'
            }`}
            title={isMuted ? '音を出す' : '音を消す'}
            aria-label={isMuted ? '音を出す' : '音を消す'}
          >
            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
          <button
            onClick={resetGame}
            className="p-2.5 sm:p-3 bg-white/80 hover:bg-rose-100 text-rose-400 rounded-full transition-all shadow-sm border-2 border-rose-100 active:scale-90 group"
            title="リセット"
            aria-label="リセット"
          >
            <RotateCcw className="w-6 h-6 group-active:rotate-180 transition-transform duration-500" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 md:p-6">
        {/* Score Board */}
        <div className="flex gap-4 mb-6">
          {[
            { label: 'あなた', value: score.user, Icon: Heart, Deco: Sun, accent: 'from-rose-300 to-pink-300', decoPos: 'right-1' },
            { label: 'あいて', value: score.computer, Icon: Cloud, Deco: Moon, accent: 'from-violet-300 to-sky-300', decoPos: 'left-1' },
          ].map(({ label, value, Icon, Deco, accent, decoPos }) => (
            <div
              key={label}
              className="flex-1 bg-white/80 backdrop-blur border-2 border-white p-4 pt-5 rounded-[1.5rem] flex flex-col items-center shadow-lg shadow-rose-100 relative overflow-hidden"
            >
              <div className={`absolute top-0 inset-x-0 h-1.5 bg-linear-to-r ${accent}`} />
              <Deco className={`absolute top-2 ${decoPos} w-6 h-6 sm:w-8 sm:h-8 text-rose-200`} />
              <div className="flex items-center gap-1 text-rose-400 text-xs font-bold mb-1">
                <Icon className="w-3.5 h-3.5 fill-current" /> {label}
              </div>
              <motion.div
                key={value}
                initial={reduceMotion || value === 0 ? false : { scale: 1.6, y: -6 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 14 }}
                className="text-4xl font-black text-rose-500 tabular-nums"
              >
                {value}
              </motion.div>
            </div>
          ))}
        </div>

        {/* Battle Arena */}
        <div className="relative h-64 bg-linear-to-b from-white/90 to-rose-50/90 rounded-[2rem] border-4 border-white ring-2 ring-rose-100 overflow-hidden flex items-center justify-center mb-6 shadow-xl shadow-rose-200/40">
          {/* Background Decorations */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30" aria-hidden="true">
            <Star className="absolute top-6 left-6 w-5 h-5 text-amber-300 fill-current" />
            <Star className="absolute bottom-12 right-6 w-6 h-6 text-rose-200 fill-current" />
            <Cloud className="absolute top-10 right-12 w-10 h-10 text-sky-200 fill-current" />
            <Heart className="absolute bottom-6 left-12 w-5 h-5 text-pink-300 fill-current" />
          </div>

          <div className="flex items-center justify-around w-full px-4 z-0">
            {/* User Hand */}
            <div className="flex flex-col items-center gap-3">
              <div className="px-3 py-0.5 bg-rose-100 rounded-full text-[10px] font-black tracking-wider text-rose-400">
                あなた
              </div>
              <div className="h-20 flex items-center justify-center">
                <HandSlot choice={userChoice} isShaking={isShaking} />
              </div>
            </div>

            <div className="w-11 h-11 rounded-full bg-linear-to-br from-rose-300 to-pink-300 text-white text-sm font-black flex items-center justify-center shadow-md shadow-rose-200 select-none">
              VS
            </div>

            {/* Computer Hand */}
            <div className="flex flex-col items-center gap-3">
              <div className="px-3 py-0.5 bg-violet-100 rounded-full text-[10px] font-black tracking-wider text-violet-400">
                あいて
              </div>
              <div className="h-20 flex items-center justify-center">
                <HandSlot choice={computerChoice} isShaking={isShaking} mirrored />
              </div>
            </div>
          </div>

          {/* Result Overlay */}
          <AnimatePresence>
            {result && style && (
              <motion.div
                key={round}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={`absolute inset-0 flex items-center justify-center bg-linear-to-b ${style.overlay} backdrop-blur-md z-20`}
              >
                {result === 'win' && !reduceMotion && <Celebration />}
                <div className="text-center p-4 w-full">
                  {/* Comparison Display */}
                  <div className="flex items-center justify-center gap-4 mb-3">
                    <motion.div
                      initial={{ x: -10, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="text-4xl bg-white w-14 h-14 flex items-center justify-center rounded-2xl border-2 border-rose-100 shadow-md"
                    >
                      {choices.find((c) => c.id === userChoice)?.emoji}
                    </motion.div>

                    <div className="text-sm font-black text-rose-300">VS</div>

                    <motion.div
                      initial={{ x: 10, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="text-4xl bg-white w-14 h-14 flex items-center justify-center rounded-2xl border-2 border-violet-100 shadow-md"
                    >
                      <span className="scale-x-[-1]">{choices.find((c) => c.id === computerChoice)?.emoji}</span>
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ y: 10, opacity: 0, scale: 0.8 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', stiffness: 400, damping: 12 }}
                    className={`text-4xl font-black tracking-tight mb-1 py-1 bg-linear-to-r ${style.gradient} bg-clip-text text-transparent`}
                  >
                    {style.title}
                  </motion.div>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-sm font-bold text-rose-400 mb-4"
                  >
                    {style.message}
                  </motion.p>

                  <motion.button
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    onClick={() => {
                      setResult(null);
                      setUserChoice(null);
                      setComputerChoice(null);
                    }}
                    className="px-6 py-2 bg-linear-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-black rounded-full shadow-md shadow-rose-200 border-b-4 border-rose-500/40 transition-all active:scale-95 active:border-b-2"
                  >
                    もういっかい！
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {choices.map((choice) => {
            const selected = userChoice === choice.id && !isShaking;
            return (
              <motion.button
                key={choice.id}
                onClick={() => handleChoice(choice.id)}
                disabled={isShaking}
                whileHover={isShaking || reduceMotion ? undefined : { y: -4 }}
                whileTap={isShaking ? undefined : { scale: 0.94 }}
                className={`group flex flex-col items-center py-4 px-2 rounded-[1.5rem] bg-linear-to-b ${choice.button} border-2 border-b-[6px] shadow-md shadow-rose-100 transition-[opacity,box-shadow] duration-300 active:border-b-2 ${
                  selected ? `ring-4 ring-offset-2 ring-offset-rose-50 ${choice.ring}` : ''
                } ${isShaking ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="text-4xl mb-1 group-hover:scale-110 transition-transform duration-300 drop-shadow-sm">
                  {choice.emoji}
                </span>
                <span className={`text-sm font-black ${choice.text}`}>{choice.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Footer Info */}
        <footer className="mt-8 text-center">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur rounded-full border-2 border-white text-xs font-bold text-rose-400 shadow-sm shadow-rose-100"
          >
            <Star className="w-3 h-3 fill-current text-amber-300" />
            <span>ハイスコア を めざそうね！</span>
            <Star className="w-3 h-3 fill-current text-amber-300" />
          </motion.div>
        </footer>
      </main>
    </div>
  );
}
