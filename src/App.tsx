/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RotateCcw, Heart, Star, Cloud, Moon, Sun, Volume2, VolumeX } from 'lucide-react';

type Choice = 'rock' | 'paper' | 'scissors';
type Result = 'win' | 'lose' | 'draw' | null;

const choices: { id: Choice; emoji: string; label: string; color: string; hoverColor: string }[] = [
  { id: 'rock', emoji: '✊', label: 'グー', color: 'bg-rose-200', hoverColor: 'hover:bg-rose-300' },
  { id: 'scissors', emoji: '✌️', label: 'チョキ', color: 'bg-amber-100', hoverColor: 'hover:bg-amber-200' },
  { id: 'paper', emoji: '🖐️', label: 'パー', color: 'bg-emerald-100', hoverColor: 'hover:bg-emerald-200' },
];

// Sound helper using Web Audio API
const playSound = (type: 'choice' | 'win' | 'lose' | 'draw') => {
  const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContext) return;
  
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;

  switch (type) {
    case 'choice':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
      break;
    case 'win':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.3); // C6
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
      break;
    case 'lose':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(293.66, now); // D4
      osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.4); // D3
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
      break;
    case 'draw':
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(440, now + 0.15);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.setValueAtTime(0, now + 0.1);
      gain.gain.setValueAtTime(0.05, now + 0.15);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
      break;
  }
};

export default function App() {
  const [userChoice, setUserChoice] = useState<Choice | null>(null);
  const [computerChoice, setComputerChoice] = useState<Choice | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [score, setScore] = useState({ user: 0, computer: 0 });
  const [isShaking, setIsShaking] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Background music setup
    const audio = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3');
    audio.loop = true;
    audio.volume = 0.2;
    bgMusicRef.current = audio;

    return () => {
      audio.pause();
      bgMusicRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (bgMusicRef.current) {
      if (isMuted) {
        bgMusicRef.current.pause();
      } else {
        bgMusicRef.current.play().catch(() => {
          // Auto-play might be blocked by browser
          setIsMuted(true);
        });
      }
    }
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

    if (!isMuted) playSound('choice');
    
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

      if (!isMuted) {
        if (gameResult === 'win') playSound('win');
        else if (gameResult === 'lose') playSound('lose');
        else playSound('draw');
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

  return (
    <div className="min-h-screen bg-rose-50 text-rose-900 font-sans selection:bg-rose-200">
      {/* Header */}
      <header className="p-6 flex justify-between items-center bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b-4 border-rose-100">
        <div className="flex items-center gap-3">
          <motion.div 
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-12 h-12 bg-rose-400 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-200"
          >
            <Sparkles className="w-7 h-7 text-white" />
          </motion.div>
          <h1 className="text-2xl font-black tracking-tight text-rose-500">
            ふわふわじゃんけん
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-3 rounded-full transition-all shadow-sm border-2 ${
              isMuted ? 'bg-slate-100 text-slate-400 border-slate-200' : 'bg-rose-100 text-rose-500 border-rose-200'
            }`}
            title={isMuted ? '音を出す' : '音を消す'}
          >
            {isMuted ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
          </button>
          <button
            onClick={resetGame}
            className="p-3 bg-white hover:bg-rose-100 text-rose-400 rounded-full transition-all shadow-sm border-2 border-rose-100 group"
            title="リセット"
          >
            <RotateCcw className="w-6 h-6 group-active:rotate-180 transition-transform duration-500" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 md:p-6">
        {/* Score Board */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1 bg-white border-2 border-rose-100 p-4 rounded-[1.5rem] flex flex-col items-center shadow-md shadow-rose-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-1 opacity-10">
              <Sun className="w-8 h-8" />
            </div>
            <div className="flex items-center gap-1 text-rose-300 text-[10px] font-bold mb-1">
              <Heart className="w-3 h-3 fill-current" /> あなた
            </div>
            <div className="text-4xl font-black text-rose-500">{score.user}</div>
          </div>
          <div className="flex-1 bg-white border-2 border-rose-100 p-4 rounded-[1.5rem] flex flex-col items-center shadow-md shadow-rose-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 p-1 opacity-10">
              <Moon className="w-8 h-8" />
            </div>
            <div className="flex items-center gap-1 text-rose-300 text-[10px] font-bold mb-1">
              <Cloud className="w-3 h-3 fill-current" /> あいて
            </div>
            <div className="text-4xl font-black text-rose-500">{score.computer}</div>
          </div>
        </div>

        {/* Battle Arena */}
        <div className="relative h-64 bg-white rounded-[2rem] border-4 border-rose-100 overflow-hidden flex items-center justify-center mb-6 shadow-xl shadow-rose-200/30">
          {/* Background Decorations */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-10">
            <Star className="absolute top-6 left-6 w-6 h-6 text-rose-300" />
            <Star className="absolute bottom-12 right-6 w-8 h-8 text-rose-300" />
            <Cloud className="absolute top-12 right-12 w-10 h-10 text-rose-200" />
            <Heart className="absolute bottom-6 left-12 w-6 h-6 text-rose-200" />
          </div>
          
          <div className="flex items-center justify-around w-full px-4 z-0">
            {/* User Hand */}
            <div className="flex flex-col items-center gap-2">
              <div className="px-2 py-0.5 bg-rose-50 rounded-full text-[8px] font-bold text-rose-300">PLAYER</div>
              <motion.div
                animate={isShaking ? { y: [0, -20, 0], scale: [1, 1.1, 1] } : {}}
                transition={{ repeat: Infinity, duration: 0.3 }}
                className="text-7xl filter drop-shadow-lg"
              >
                {isShaking ? '✊' : (userChoice ? choices.find(c => c.id === userChoice)?.emoji : '❔')}
              </motion.div>
            </div>

            <div className="text-2xl font-black text-rose-100 select-none">VS</div>

            {/* Computer Hand */}
            <div className="flex flex-col items-center gap-2">
              <div className="px-2 py-0.5 bg-rose-50 rounded-full text-[8px] font-bold text-rose-300">COMPUTER</div>
              <motion.div
                animate={isShaking ? { y: [0, -20, 0], scale: [1, 1.1, 1] } : {}}
                transition={{ repeat: Infinity, duration: 0.3 }}
                className="text-7xl filter drop-shadow-lg scale-x-[-1]"
              >
                {isShaking ? '✊' : (computerChoice ? choices.find(c => c.id === computerChoice)?.emoji : '❔')}
              </motion.div>
            </div>
          </div>

          {/* Result Overlay */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 flex items-center justify-center bg-white/95 backdrop-blur-md z-20"
              >
                <div className="text-center p-4 w-full">
                  {/* Comparison Display */}
                  <div className="flex items-center justify-center gap-4 mb-4">
                    <motion.div 
                      initial={{ x: -10, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="flex flex-col items-center"
                    >
                      <div className="text-4xl bg-rose-50 w-14 h-14 flex items-center justify-center rounded-2xl border-2 border-rose-100 shadow-inner">
                        {choices.find(c => c.id === userChoice)?.emoji}
                      </div>
                    </motion.div>

                    <div className="text-lg font-black text-rose-100 mt-2">VS</div>

                    <motion.div 
                      initial={{ x: 10, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="flex flex-col items-center"
                    >
                      <div className="text-4xl bg-rose-50 w-14 h-14 flex items-center justify-center rounded-2xl border-2 border-rose-100 shadow-inner scale-x-[-1]">
                        {choices.find(c => c.id === computerChoice)?.emoji}
                      </div>
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className={`text-4xl font-black tracking-tight mb-1 ${
                      result === 'win' ? 'text-rose-500' : result === 'lose' ? 'text-slate-400' : 'text-amber-400'
                    }`}
                  >
                    {result === 'win' ? 'やったね！' : result === 'lose' ? 'ざんねん…' : 'あいこ！'}
                  </motion.div>
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-sm font-bold text-rose-300 mb-4"
                  >
                    {result === 'win' ? 'あなたの かち だよ！✨' : result === 'lose' ? 'つぎは かてるよ！🍀' : 'もういっかい やろう！🌸'}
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
                    className="px-6 py-2 bg-rose-400 hover:bg-rose-500 text-white text-sm font-black rounded-full shadow-md shadow-rose-200 transition-all active:scale-95"
                  >
                    もういっかい！
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-3 gap-4">
          {choices.map((choice) => (
            <button
              key={choice.id}
              onClick={() => handleChoice(choice.id)}
              disabled={isShaking}
              className={`group relative flex flex-col items-center p-4 rounded-[1.5rem] border-2 border-rose-100 transition-all duration-300 shadow-md ${
                isShaking 
                  ? 'opacity-50 cursor-not-allowed' 
                  : `bg-white ${choice.hoverColor} hover:scale-105 active:scale-95`
              }`}
            >
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity rounded-[1.3rem] ${choice.color}`} />
              <span className="text-4xl mb-1 group-hover:scale-110 transition-transform duration-300 drop-shadow-sm">{choice.emoji}</span>
              <span className="text-sm font-black text-rose-400 group-hover:text-rose-600 transition-colors">
                {choice.label}
              </span>
            </button>
          ))}
        </div>

        {/* Footer Info */}
        <footer className="mt-8 text-center">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full border-2 border-rose-100 text-[10px] font-bold text-rose-300 shadow-sm"
          >
            <Star className="w-3 h-3 fill-current" />
            <span>ハイスコア を めざそうね！</span>
            <Star className="w-3 h-3 fill-current" />
          </motion.div>
        </footer>
      </main>
    </div>
  );
}
