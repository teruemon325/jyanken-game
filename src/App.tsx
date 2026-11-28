/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Sparkles, Home, Volume2, VolumeX, Trophy, Heart, Eye, Zap, Sticker, Lock, Castle } from 'lucide-react';
import { audioEngine } from './audio';
import {
  Choice,
  Result,
  Round,
  HabitId,
  Opponent,
  Theme,
  CHOICES,
  choiceMeta,
  judge,
  HABITS,
  OPPONENTS,
  STORY,
  SECRET_BOSS,
  UNICORN_SWITCH_EVERY,
  hintFor,
  makeTowerOpponent,
  towerFloorBonus,
  TOWER_START_HEARTS,
  PLAYER_MAX_HEARTS,
  WIN_POINTS,
  comboMultiplier,
  stageBonus,
  heartBonus,
} from './game';
import { loadNumber, saveNumber, loadStickers, saveStickers, loadBadges, saveBadges } from './storage';
import { Background, Celebration, HandSlot, Hearts, PrimaryButton, SecondaryButton, Card } from './components';
import {
  Badge,
  BadgeId,
  BADGES,
  BADGE_MAP,
  roundBadges,
  battleBadges,
  SCORE_BADGE_THRESHOLD,
  TOWER_BADGE_FLOOR,
} from './badges';

type Mode = 'story' | 'tower';
type Screen = 'title' | 'intro' | 'battle' | 'clear' | 'gameover' | 'allclear';

const resultText: Record<Result, { title: string; color: string }> = {
  win: { title: 'かち！', color: 'from-rose-500 to-pink-400' },
  lose: { title: 'まけ…', color: 'from-slate-400 to-indigo-300' },
  draw: { title: 'あいこ！', color: 'from-amber-400 to-orange-300' },
};

const pickLine = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
const BASE_STICKERS = OPPONENTS.map((o) => o.id);

export default function App() {
  const reduceMotion = useReducedMotion() ?? false;
  const [isMuted, setIsMuted] = useState(true);

  const [mode, setMode] = useState<Mode>('story');
  const [screen, setScreen] = useState<Screen>('title');
  const [stageIndex, setStageIndex] = useState(0);
  const [floor, setFloor] = useState(1);
  const [opponent, setOpponent] = useState<Opponent>(STORY[0]);
  const [playerHearts, setPlayerHearts] = useState(PLAYER_MAX_HEARTS);
  const [opponentHearts, setOpponentHearts] = useState(STORY[0].hearts);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<Round[]>([]);

  const [userChoice, setUserChoice] = useState<Choice | null>(null);
  const [opponentChoice, setOpponentChoice] = useState<Choice | null>(null);
  const [lastResult, setLastResult] = useState<Result | null>(null);
  const [lastPoints, setLastPoints] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [isStageOver, setIsStageOver] = useState(false);
  const [line, setLine] = useState('');
  const [round, setRound] = useState(0);

  const [highScore, setHighScore] = useState(() => loadNumber('highScore'));
  const [towerBestFloor, setTowerBestFloor] = useState(() => loadNumber('towerBestFloor'));
  const [towerHighScore, setTowerHighScore] = useState(() => loadNumber('towerHighScore'));
  const [stickers, setStickers] = useState<string[]>(loadStickers);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [isNewBestFloor, setIsNewBestFloor] = useState(false);
  const [clearInfo, setClearInfo] = useState({ stageBonus: 0, heartBonus: 0, newSticker: false, healed: false, towerUnlocked: false });

  const towerUnlocked = stickers.includes(SECRET_BOSS.id);
  const hasBaseStickers = BASE_STICKERS.every((id) => stickers.includes(id));

  // Badges: a ref mirrors the list so delayed callbacks never see a stale copy.
  const [badges, setBadges] = useState<string[]>(loadBadges);
  const badgesRef = useRef(badges);
  const [toasts, setToasts] = useState<{ key: number; badge: Badge }[]>([]);
  const toastKey = useRef(0);
  const grant = (ids: BadgeId[]) => {
    const fresh = [...new Set(ids)].filter((id) => !badgesRef.current.includes(id));
    if (fresh.length === 0) return;
    const next = [...badgesRef.current, ...fresh];
    badgesRef.current = next;
    setBadges(next);
    saveBadges(next);
    fresh.forEach((id, i) => {
      const key = ++toastKey.current;
      window.setTimeout(() => setToasts((t) => [...t, { key, badge: BADGE_MAP[id] }]), i * 400);
      window.setTimeout(() => setToasts((t) => t.filter((x) => x.key !== key)), 3200 + i * 400);
    });
  };

  // Award badges for records earned before badges existed.
  useEffect(() => {
    const ids: BadgeId[] = [];
    if (STORY.every((o) => stickers.includes(o.id))) ids.push('stickers');
    if (Math.max(highScore, towerHighScore) >= SCORE_BADGE_THRESHOLD) ids.push('score10k');
    if (towerBestFloor >= TOWER_BADGE_FLOOR) ids.push('tower10');
    grant(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const sound = (type: Parameters<typeof audioEngine.playSe>[0]) => {
    if (!isMuted) audioEngine.playSe(type);
  };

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

  const resetRoundView = () => {
    setUserChoice(null);
    setOpponentChoice(null);
    setLastResult(null);
    setIsShaking(false);
    setIsStageOver(false);
  };

  const meet = (next: Opponent) => {
    clearTimers();
    setOpponent(next);
    setOpponentHearts(next.hearts);
    setHistory([]);
    resetRoundView();
    setLine(next.intro);
    setScreen('intro');
  };

  const enterStage = (index: number) => {
    setStageIndex(index);
    meet(STORY[index]);
  };

  const enterFloor = (nextFloor: number, previousHabit?: HabitId) => {
    setFloor(nextFloor);
    meet(makeTowerOpponent(nextFloor, previousHabit));
  };

  const resetRun = () => {
    setScore(0);
    setStreak(0);
    setIsNewRecord(false);
    setIsNewBestFloor(false);
  };

  const startStory = () => {
    sound('choice');
    resetRun();
    setMode('story');
    setPlayerHearts(PLAYER_MAX_HEARTS);
    enterStage(0);
  };

  const startTower = () => {
    sound('choice');
    resetRun();
    setMode('tower');
    setPlayerHearts(TOWER_START_HEARTS);
    enterFloor(1);
  };

  const goHome = () => {
    const inProgress = screen === 'intro' || screen === 'battle' || screen === 'clear';
    if (inProgress && !window.confirm('タイトルに もどる？ いまの スコアは きえちゃうよ')) return;
    clearTimers();
    resetRoundView();
    setScreen('title');
  };

  const finishStory = (finalScore: number) => {
    const record = finalScore > highScore;
    if (record) {
      setHighScore(finalScore);
      saveNumber('highScore', finalScore);
    }
    setIsNewRecord(record);
  };

  const finishTower = (finalScore: number) => {
    const record = finalScore > towerHighScore;
    if (record) {
      setTowerHighScore(finalScore);
      saveNumber('towerHighScore', finalScore);
    }
    setIsNewRecord(record);
  };

  const clearStage = (heartsLeft: number, scoreSoFar: number, battle: Round[]) => {
    const sb = stageBonus(stageIndex);
    const hb = heartBonus(heartsLeft);
    const total = scoreSoFar + sb + hb;
    setScore(total);

    const newSticker = !stickers.includes(opponent.id);
    const nextStickers = newSticker ? [...stickers, opponent.id] : stickers;
    if (newSticker) {
      setStickers(nextStickers);
      saveStickers(nextStickers);
    }

    const earned = battleBadges(opponent.id, battle, heartsLeft);
    if (total >= SCORE_BADGE_THRESHOLD) earned.push('score10k');
    if (STORY.every((o) => nextStickers.includes(o.id))) earned.push('stickers');
    grant(earned);

    const isLast = stageIndex === STORY.length - 1;
    const healed = !isLast && heartsLeft < PLAYER_MAX_HEARTS;
    if (healed) setPlayerHearts(heartsLeft + 1);

    setClearInfo({ stageBonus: sb, heartBonus: hb, newSticker, healed, towerUnlocked: isLast && newSticker });
    sound('win');
    if (isLast) {
      finishStory(total);
      setScreen('allclear');
    } else {
      setScreen('clear');
    }
  };

  const clearFloor = (heartsLeft: number, scoreSoFar: number, battle: Round[]) => {
    const fb = towerFloorBonus(floor);
    const hb = heartBonus(heartsLeft);
    const total = scoreSoFar + fb + hb;
    setScore(total);

    const earned = battleBadges(opponent.id, battle, heartsLeft);
    if (total >= SCORE_BADGE_THRESHOLD) earned.push('score10k');
    if (floor >= TOWER_BADGE_FLOOR) earned.push('tower10');
    grant(earned);

    const healed = heartsLeft < PLAYER_MAX_HEARTS;
    if (healed) setPlayerHearts(heartsLeft + 1);
    if (floor > towerBestFloor) {
      setTowerBestFloor(floor);
      saveNumber('towerBestFloor', floor);
      setIsNewBestFloor(true);
    }
    setClearInfo({ stageBonus: fb, heartBonus: hb, newSticker: false, healed, towerUnlocked: false });
    sound('win');
    setScreen('clear');
  };

  const handleChoice = (choice: Choice) => {
    if (isShaking || isStageOver || screen !== 'battle') return;
    clearTimers();
    sound('choice');

    setUserChoice(null);
    setOpponentChoice(null);
    setLastResult(null);
    setIsShaking(true);
    setLine('じゃん けん…');

    later(() => {
      const opp = opponent.pick(history);
      const result = judge(choice, opp);
      const nextHistory = [...history, { player: choice, opponent: opp, result }];

      let nextStreak = streak;
      let points = 0;
      let nextPlayerHearts = playerHearts;
      let nextOpponentHearts = opponentHearts;

      if (result === 'win') {
        nextStreak = streak + 1;
        points = WIN_POINTS * comboMultiplier(nextStreak);
        nextOpponentHearts -= 1;
      } else if (result === 'lose') {
        nextStreak = 0;
        nextPlayerHearts -= 1;
      }
      const nextScore = score + points;

      setHistory(nextHistory);
      setUserChoice(choice);
      setOpponentChoice(opp);
      setLastResult(result);
      setLastPoints(points);
      setIsShaking(false);
      setRound((r) => r + 1);
      setStreak(nextStreak);
      setScore(nextScore);
      setPlayerHearts(nextPlayerHearts);
      setOpponentHearts(nextOpponentHearts);
      setLine(pickLine(opponent.reactions[result]));
      sound(result);
      grant(roundBadges(nextHistory, nextStreak, nextScore));

      if (nextOpponentHearts <= 0) {
        setIsStageOver(true);
        later(
          () =>
            mode === 'tower'
              ? clearFloor(nextPlayerHearts, nextScore, nextHistory)
              : clearStage(nextPlayerHearts, nextScore, nextHistory),
          1400,
        );
      } else if (nextPlayerHearts <= 0) {
        setIsStageOver(true);
        later(() => {
          if (mode === 'tower') finishTower(nextScore);
          else finishStory(nextScore);
          setScreen('gameover');
        }, 1400);
      } else {
        // After the reaction, the opponent drops a hint about its habit.
        later(() => setLine(hintFor(opponent, nextHistory)), 1800);
      }
    }, 1000);
  };

  const isBoss = mode === 'story' && opponent.id === SECRET_BOSS.id;
  const stageLabel =
    mode === 'tower' ? `タワー ${floor}かい` : isBoss ? 'かくしステージ' : `ステージ ${stageIndex + 1}/${OPPONENTS.length}`;
  const nextOpponent = mode === 'story' ? STORY[stageIndex + 1] : undefined;

  return (
    <div className="relative isolate min-h-screen text-rose-900 font-sans selection:bg-rose-200">
      <Background reduceMotion={reduceMotion} />

      {/* Header */}
      <header className="px-4 py-4 sm:p-6 flex justify-between items-center gap-2 bg-white/60 backdrop-blur-md sticky top-0 z-40 border-b-2 border-white shadow-sm shadow-rose-100">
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
          {screen !== 'title' && (
            <button
              onClick={goHome}
              className="p-2.5 sm:p-3 bg-white/80 hover:bg-rose-100 text-rose-400 rounded-full transition-all shadow-sm border-2 border-rose-100 active:scale-90"
              title="タイトルへ"
              aria-label="タイトルへ"
            >
              <Home className="w-6 h-6" />
            </button>
          )}
        </div>
      </header>

      {/* Badge toasts */}
      <div className="fixed top-24 inset-x-0 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none" aria-live="polite">
        <AnimatePresence>
          {toasts.map(({ key, badge }) => (
            <motion.div
              key={key}
              initial={{ y: -20, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-white/95 border-2 border-amber-200 shadow-lg shadow-amber-100"
            >
              <span className="w-9 h-9 rounded-full bg-linear-to-br from-amber-100 to-orange-100 flex items-center justify-center text-xl">
                {badge.emoji}
              </span>
              <span className="text-xs font-black text-amber-500">
                🏅 バッジ ゲット！
                <span className="block text-sm text-rose-500">{badge.name}</span>
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <main className="max-w-md mx-auto p-4 md:p-6">
        <AnimatePresence mode="wait">
          {screen === 'title' && (
            <motion.div key="title" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <TitleScreen
                highScore={highScore}
                stickers={stickers}
                badges={badges}
                hasBaseStickers={hasBaseStickers}
                towerUnlocked={towerUnlocked}
                towerBestFloor={towerBestFloor}
                towerHighScore={towerHighScore}
                reduceMotion={reduceMotion}
                onStart={startStory}
                onTower={startTower}
              />
            </motion.div>
          )}

          {screen === 'intro' && (
            <motion.div key={`intro-${opponent.id}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <Card className="p-6 text-center overflow-hidden">
                {isBoss && !reduceMotion && <Celebration count={16} spread={1.2} />}
                <div className="text-sm font-black text-rose-300 tracking-widest mb-2">
                  {stageLabel}
                  {mode === 'story' && opponent.id === 'fox' && <span className="ml-2 text-violet-400">ボス</span>}
                  {isBoss && <span className="ml-2 text-fuchsia-400">かくしボス</span>}
                </div>
                <motion.div
                  initial={{ scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 12 }}
                  className={`mx-auto w-28 h-28 rounded-full bg-linear-to-br ${opponent.theme.bg} ring-4 ${opponent.theme.ring} flex items-center justify-center text-6xl shadow-lg mb-3`}
                >
                  {opponent.emoji}
                </motion.div>
                <div className={`text-2xl font-black mb-1 ${opponent.theme.text}`}>{opponent.name}が あらわれた！</div>
                <div className="flex justify-center mb-4">
                  <Hearts current={opponent.hearts} max={opponent.hearts} color={opponent.theme.text} />
                </div>
                <SpeechBubble text={opponent.intro} className={opponent.theme.bubble} />
                {mode === 'story' && stageIndex === 0 && (
                  <Tip>💡 あいての ことばに「くせ」の ヒントが かくれてるよ。みやぶって かとう！</Tip>
                )}
                {mode === 'tower' && floor === 1 && (
                  <Tip>💡 タワーでは くせが まいかい ランダム！ ことばを ヒントに みやぶろう。1かい のぼるごとに ハートが 1つ かいふく するよ</Tip>
                )}
                <div className="mt-5 flex items-center justify-center gap-2 text-sm font-bold text-rose-400">
                  あなたの ハート <Hearts current={playerHearts} max={PLAYER_MAX_HEARTS} />
                </div>
                <PrimaryButton
                  className="mt-5"
                  onClick={() => {
                    sound('choice');
                    setLine(hintFor(opponent, []));
                    setScreen('battle');
                  }}
                >
                  たたかう！
                </PrimaryButton>
              </Card>
            </motion.div>
          )}

          {screen === 'battle' && (
            <motion.div key={`battle-${opponent.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {/* Status */}
              <div className="flex items-center justify-between gap-2 mb-3 text-xs font-black">
                <div className="px-3 py-1 rounded-full bg-white/80 border-2 border-white text-rose-400 shadow-sm whitespace-nowrap">
                  {stageLabel}
                </div>
                <AnimatePresence>
                  {streak >= 2 && (
                    <motion.div
                      key={streak}
                      initial={{ scale: 1.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      className="px-3 py-1 rounded-full bg-linear-to-r from-amber-300 to-orange-300 text-white shadow-md shadow-amber-200 flex items-center gap-1 whitespace-nowrap"
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" /> {streak}れんしょう ×{comboMultiplier(streak)}
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="px-3 py-1 rounded-full bg-white/80 border-2 border-white text-rose-500 shadow-sm tabular-nums whitespace-nowrap">
                  スコア{' '}
                  <motion.span key={score} initial={reduceMotion ? false : { scale: 1.4 }} animate={{ scale: 1 }} className="inline-block">
                    {score}
                  </motion.span>
                </div>
              </div>

              {/* Opponent */}
              <Card className={`p-4 mb-4 bg-linear-to-br ${opponent.theme.bg}`}>
                <div className="flex items-center gap-3">
                  <motion.div
                    key={`${round}-${lastResult}`}
                    animate={
                      reduceMotion || !lastResult
                        ? undefined
                        : lastResult === 'win'
                          ? { x: [0, -6, 6, -4, 4, 0] }
                          : lastResult === 'lose'
                            ? { y: [0, -10, 0], rotate: [0, -8, 8, 0] }
                            : { scale: [1, 1.1, 1] }
                    }
                    transition={{ duration: 0.5 }}
                    className={`w-16 h-16 shrink-0 rounded-full bg-white ring-4 ${opponent.theme.ring} flex items-center justify-center text-4xl shadow-md`}
                  >
                    {opponent.emoji}
                  </motion.div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`font-black ${opponent.theme.text}`}>{opponent.name}</span>
                      <Hearts current={opponentHearts} max={opponent.hearts} color={opponent.theme.text} size="w-4 h-4" />
                    </div>
                    <AnimatePresence mode="wait">
                      <motion.div key={line} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                        <SpeechBubble text={line} className={opponent.theme.bubble} small />
                      </motion.div>
                    </AnimatePresence>
                    {isBoss && (
                      <div className="mt-1.5 text-[10px] font-black text-fuchsia-400">
                        ✨ きぶん チェンジまで あと {UNICORN_SWITCH_EVERY - (history.length % UNICORN_SWITCH_EVERY)}かい
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              {/* Arena */}
              <div className="relative h-52 bg-linear-to-b from-white/90 to-rose-50/90 rounded-[2rem] border-4 border-white ring-2 ring-rose-100 overflow-hidden mb-4 shadow-xl shadow-rose-200/40">
                <div className="absolute inset-0 flex items-center justify-around px-4 pb-8">
                  <div className="flex flex-col items-center gap-2">
                    <div className="px-3 py-0.5 bg-rose-100 rounded-full text-[10px] font-black tracking-wider text-rose-400">あなた</div>
                    <div className="h-16 flex items-center justify-center">
                      <HandSlot choice={userChoice} isShaking={isShaking} />
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-rose-300 to-pink-300 text-white text-xs font-black flex items-center justify-center shadow-md shadow-rose-200 select-none">
                    VS
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="px-3 py-0.5 bg-violet-100 rounded-full text-[10px] font-black tracking-wider text-violet-400">{opponent.name}</div>
                    <div className="h-16 flex items-center justify-center">
                      <HandSlot choice={opponentChoice} isShaking={isShaking} mirrored />
                    </div>
                  </div>
                </div>

                <AnimatePresence>
                  {lastResult && (
                    <motion.div
                      key={round}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                      className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-2"
                    >
                      <span className={`text-2xl font-black bg-linear-to-r ${resultText[lastResult].color} bg-clip-text text-transparent`}>
                        {resultText[lastResult].title}
                      </span>
                      {lastPoints > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-400 text-white text-xs font-black">+{lastPoints}</span>
                      )}
                      {lastResult === 'lose' && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-300 text-white text-xs font-black flex items-center gap-0.5">
                          <Heart className="w-3 h-3 fill-current" /> -1
                        </span>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
                {lastResult === 'win' && !reduceMotion && (
                  <React.Fragment key={round}>
                    <Celebration count={10} spread={0.8} />
                  </React.Fragment>
                )}
              </div>

              {/* Player hearts */}
              <div className="flex items-center justify-center gap-2 mb-4 text-xs font-black text-rose-400">
                あなたの ハート <Hearts current={playerHearts} max={PLAYER_MAX_HEARTS} />
              </div>

              {/* Controls */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {CHOICES.map((id) => {
                  const meta = choiceMeta[id];
                  const disabled = isShaking || isStageOver;
                  const selected = userChoice === id && !isShaking;
                  return (
                    <motion.button
                      key={id}
                      onClick={() => handleChoice(id)}
                      disabled={disabled}
                      whileHover={disabled || reduceMotion ? undefined : { y: -4 }}
                      whileTap={disabled ? undefined : { scale: 0.94 }}
                      className={`group flex flex-col items-center py-4 px-2 rounded-[1.5rem] bg-linear-to-b ${meta.button} border-2 border-b-[6px] shadow-md shadow-rose-100 transition-[opacity,box-shadow] duration-300 active:border-b-2 ${
                        selected ? `ring-4 ring-offset-2 ring-offset-rose-50 ${meta.ring}` : ''
                      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <span className="text-4xl mb-1 group-hover:scale-110 transition-transform duration-300 drop-shadow-sm">{meta.emoji}</span>
                      <span className={`text-sm font-black ${meta.text}`}>{meta.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {screen === 'clear' && (
            <motion.div key={`clear-${mode}-${opponent.id}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <Card className="p-6 text-center overflow-hidden">
                {!reduceMotion && <Celebration count={18} />}
                <div className="text-sm font-black text-rose-300 tracking-widest mb-1">{stageLabel} クリア！</div>
                <div className={`text-2xl font-black mb-4 ${opponent.theme.text}`}>{opponent.name}に かった！</div>
                {mode === 'story' ? (
                  <StickerGet opponent={opponent} isNew={clearInfo.newSticker} />
                ) : (
                  <div className={`mb-4 rounded-2xl border-2 ${opponent.theme.bubble} px-4 py-3 text-sm font-bold text-rose-900/80`}>
                    {opponent.emoji} {opponent.name}の くせは
                    <div className={`text-base font-black mt-1 ${opponent.theme.text}`}>
                      「{opponent.habitId ? HABITS[opponent.habitId].label : '？'}」
                    </div>
                    だったよ！
                  </div>
                )}
                <ScoreLines
                  lines={[
                    [mode === 'tower' ? `${floor}かい クリアボーナス` : 'クリアボーナス', clearInfo.stageBonus],
                    ['のこりハート ボーナス', clearInfo.heartBonus],
                  ]}
                  total={score}
                />
                {clearInfo.healed && <HealBadge />}
                {mode === 'tower' && (
                  <div className="mt-5">
                    {isNewBestFloor && floor === towerBestFloor && (
                      <div className="mb-3 text-xs font-black text-amber-500">🏰 さいこう きろく こうしん！ {floor}かい</div>
                    )}
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-rose-400 mb-4">
                      あなたの ハート <Hearts current={playerHearts} max={PLAYER_MAX_HEARTS} />
                    </div>
                    <PrimaryButton onClick={() => enterFloor(floor + 1, opponent.habitId)}>{floor + 1}かいへ のぼる！</PrimaryButton>
                  </div>
                )}
                {nextOpponent && (
                  <div className="mt-5">
                    <div className="text-xs font-bold text-rose-300 mb-2">つぎの あいて</div>
                    {nextOpponent.id === SECRET_BOSS.id ? (
                      <>
                        <motion.div
                          animate={reduceMotion ? undefined : { scale: [1, 1.08, 1], rotate: [0, 6, -6, 0] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                          className="mx-auto w-16 h-16 rounded-full bg-linear-to-br from-pink-200 via-violet-200 to-sky-200 flex items-center justify-center text-2xl font-black text-white shadow-lg shadow-violet-200 mb-2"
                        >
                          ？
                        </motion.div>
                        <p className="text-sm font-black text-fuchsia-400 mb-4">きらきら… なにかが ちかづいてくる！</p>
                      </>
                    ) : (
                      <div className="text-4xl mb-4 grayscale opacity-60">{nextOpponent.emoji}</div>
                    )}
                    <PrimaryButton onClick={() => enterStage(stageIndex + 1)}>つぎへ すすむ！</PrimaryButton>
                  </div>
                )}
              </Card>
            </motion.div>
          )}

          {(screen === 'gameover' || screen === 'allclear') && (
            <motion.div key={screen} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <Card className="p-6 text-center overflow-hidden">
                {screen === 'allclear' && !reduceMotion && <Celebration count={24} spread={1.4} />}
                {screen === 'allclear' ? (
                  <>
                    <div className="text-5xl mb-2">🌈</div>
                    <div className="text-3xl font-black bg-linear-to-r from-rose-500 via-amber-400 to-violet-400 bg-clip-text text-transparent py-1">
                      ぜんぶ クリア！
                    </div>
                    <p className="text-sm font-bold text-rose-400 mb-4">ユニコーンの きまぐれも みやぶったね！</p>
                    <StickerGet opponent={opponent} isNew={clearInfo.newSticker} />
                    <ScoreLines
                      lines={[
                        ['クリアボーナス', clearInfo.stageBonus],
                        ['のこりハート ボーナス', clearInfo.heartBonus],
                      ]}
                      total={score}
                    />
                    {clearInfo.towerUnlocked && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.8, type: 'spring' }}
                        className="mt-4 rounded-2xl bg-linear-to-r from-sky-100 to-violet-100 border-2 border-white px-4 py-3 text-sm font-black text-violet-500"
                      >
                        🏰 「どうぶつタワー」が あそべるように なったよ！
                      </motion.div>
                    )}
                  </>
                ) : mode === 'tower' ? (
                  <>
                    <div className="text-5xl mb-2">🏰</div>
                    <div className="text-3xl font-black text-slate-400 mb-1">{floor}かいで ざんねん…</div>
                    <p className="text-sm font-bold text-rose-400 mb-4">
                      {opponent.name}の くせは「{opponent.habitId ? HABITS[opponent.habitId].label : '？'}」だったよ
                    </p>
                    <div className="flex justify-center gap-6">
                      <div>
                        <div className="text-xs font-bold text-rose-300">のぼった かい</div>
                        <div className="text-4xl font-black text-rose-500 tabular-nums">{floor - 1}</div>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-rose-300">スコア</div>
                        <div className="text-4xl font-black text-rose-500 tabular-nums">{score}</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-5xl mb-2">🥺</div>
                    <div className="text-3xl font-black text-slate-400 mb-1">まけちゃった…</div>
                    <p className="text-sm font-bold text-rose-400 mb-4">
                      {opponent.name}の くせ、みやぶれたかな？ つぎは かてるよ！🍀
                    </p>
                    <div className="text-xs font-bold text-rose-300">スコア</div>
                    <div className="text-4xl font-black text-rose-500 tabular-nums">{score}</div>
                  </>
                )}

                <div className="mt-3 flex items-center justify-center gap-2 text-sm font-bold text-rose-400">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  {mode === 'tower' ? `さいこう ${towerBestFloor}かい ・ ハイスコア ${towerHighScore}` : `ハイスコア ${highScore}`}
                </div>
                {isNewRecord && (
                  <motion.div
                    initial={{ scale: 0, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.3, type: 'spring' }}
                    className="mt-2 inline-block px-4 py-1 rounded-full bg-linear-to-r from-amber-300 to-orange-300 text-white text-sm font-black shadow-md shadow-amber-200"
                  >
                    🎉 しんきろく！
                  </motion.div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {screen === 'allclear' && towerUnlocked ? (
                    <PrimaryButton onClick={startTower} tone="sky">タワーに いどむ！</PrimaryButton>
                  ) : (
                    <PrimaryButton onClick={mode === 'tower' ? startTower : startStory}>もういちど！</PrimaryButton>
                  )}
                  <SecondaryButton onClick={goHome}>タイトルへ</SecondaryButton>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function SpeechBubble({ text, className = '', small }: { text: string; className?: string; small?: boolean }) {
  return (
    <div className={`relative rounded-2xl border-2 ${className} ${small ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm'} font-bold text-rose-900/80 text-left`}>
      {text}
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-xs font-bold text-rose-400 bg-rose-50 rounded-2xl px-3 py-2 text-left">{children}</p>;
}

function HealBadge() {
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.4, type: 'spring' }}
      className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-100 text-rose-500 text-xs font-black"
    >
      <Heart className="w-3.5 h-3.5 fill-current" /> ハートが 1つ かいふく！
    </motion.div>
  );
}

function TitleScreen({
  highScore,
  stickers,
  badges,
  hasBaseStickers,
  towerUnlocked,
  towerBestFloor,
  towerHighScore,
  reduceMotion,
  onStart,
  onTower,
}: {
  highScore: number;
  stickers: string[];
  badges: string[];
  hasBaseStickers: boolean;
  towerUnlocked: boolean;
  towerBestFloor: number;
  towerHighScore: number;
  reduceMotion: boolean;
  onStart: () => void;
  onTower: () => void;
}) {
  const collected = STORY.filter((o) => stickers.includes(o.id)).length;
  return (
    <div className="space-y-4">
      <Card className="p-6 text-center">
        <div className="flex justify-center gap-3 text-4xl mb-3">
          {OPPONENTS.map((o, i) => (
            <motion.span
              key={o.id}
              animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 1.6, delay: i * 0.2, ease: 'easeInOut' }}
            >
              {o.emoji}
            </motion.span>
          ))}
        </div>
        <div className="text-2xl font-black bg-linear-to-r from-rose-500 to-violet-400 bg-clip-text text-transparent py-1">
          どうぶつ じゃんけんバトル
        </div>
        <p className="text-sm font-bold text-rose-400 mb-5">4ひきの どうぶつに かてるかな？</p>

        <ul className="text-left space-y-2 mb-6">
          {[
            { Icon: Eye, text: 'あいてには それぞれ「くせ」が あるよ。ことばを ヒントに みやぶろう！', color: 'text-violet-400' },
            { Icon: Heart, text: 'まけると ハートが へるよ。あいての ハートを 0に したら クリア！', color: 'text-rose-400 fill-current' },
            { Icon: Zap, text: 'れんしょうで スコアが ×2、×3…と アップ！', color: 'text-amber-400 fill-current' },
            { Icon: Sticker, text: 'かった あいての シールが もらえるよ。ぜんぶ あつめよう！', color: 'text-emerald-400' },
          ].map(({ Icon, text, color }) => (
            <li key={text} className="flex items-start gap-2 text-xs font-bold text-rose-900/70 bg-white/70 rounded-2xl px-3 py-2">
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
              <span>{text}</span>
            </li>
          ))}
        </ul>

        <PrimaryButton onClick={onStart} className="text-lg px-10">
          はじめる！
        </PrimaryButton>
        <div className="mt-4 flex items-center justify-center gap-1 text-sm font-bold text-rose-400">
          <Trophy className="w-4 h-4 text-amber-400" /> ハイスコア <span className="text-xl font-black text-rose-500 tabular-nums">{highScore}</span>
        </div>
      </Card>

      <Card className="p-4 text-center">
        <div className="flex items-center justify-center gap-1 text-xs font-bold text-rose-400 mb-2">
          <Sticker className="w-4 h-4 text-emerald-400" /> シール {collected}/{STORY.length} {collected === STORY.length && '🌈'}
        </div>
        <div className="flex justify-center gap-2">
          {STORY.map((o) => {
            const has = stickers.includes(o.id);
            const isSecret = o.id === SECRET_BOSS.id;
            return (
              <div
                key={o.id}
                title={has ? o.name : '？？？'}
                className={`w-11 h-11 rounded-full flex items-center justify-center text-2xl ${
                  has
                    ? `bg-linear-to-br ${o.theme.bg} ring-2 ${o.theme.ring} shadow-sm`
                    : isSecret && hasBaseStickers
                      ? 'bg-linear-to-br from-pink-200 via-violet-200 to-sky-200 text-white font-black text-base'
                      : 'bg-slate-100 text-slate-300 font-black text-base'
                }`}
              >
                {has ? o.emoji : isSecret && hasBaseStickers ? '✨' : '?'}
              </div>
            );
          })}
        </div>
      </Card>

      <BadgeBook badges={badges} />

      {towerUnlocked ? (
        <Card className="p-5 text-center bg-linear-to-br from-sky-50/90 to-violet-50/90">
          <div className="flex items-center justify-center gap-2 text-xl font-black text-violet-500 mb-1">
            <Castle className="w-6 h-6" /> どうぶつタワー
          </div>
          <p className="text-xs font-bold text-violet-400 mb-3">
            くせが まいかい ランダムな どうぶつが つぎつぎ でてくるよ。なんかい まで のぼれるかな？
          </p>
          <div className="flex justify-center gap-6 mb-4 text-xs font-bold text-violet-400">
            <div>
              さいこう <span className="text-2xl font-black text-violet-500 tabular-nums">{towerBestFloor}</span>かい
            </div>
            <div>
              ハイスコア <span className="text-2xl font-black text-violet-500 tabular-nums">{towerHighScore}</span>
            </div>
          </div>
          <PrimaryButton onClick={onTower} tone="sky">
            タワーに いどむ！
          </PrimaryButton>
        </Card>
      ) : (
        <Card className="p-5 text-center opacity-80">
          <div className="flex items-center justify-center gap-2 text-lg font-black text-slate-400 mb-1">
            <Lock className="w-5 h-5" /> ？？？
          </div>
          <p className="text-xs font-bold text-slate-400">
            {hasBaseStickers ? 'キツネの むこうで、きらきらした だれかが まってる…' : 'シールを あつめると なにかが おこる かも…？'}
          </p>
        </Card>
      )}
    </div>
  );
}

function BadgeBook({ badges }: { badges: string[] }) {
  const [open, setOpen] = useState(false);
  const earned = BADGES.filter((b) => badges.includes(b.id)).length;
  return (
    <Card className="p-4 text-center">
      <button onClick={() => setOpen(!open)} className="w-full" aria-expanded={open}>
        <div className="flex items-center justify-center gap-1 text-xs font-bold text-rose-400 mb-2">
          🏅 バッジ {earned}/{BADGES.length} {earned === BADGES.length && '👑'}
        </div>
        <div className="grid grid-cols-6 gap-1.5 justify-items-center w-fit mx-auto">
          {BADGES.map((b) => (
            <span
              key={b.id}
              className={`w-7 h-7 rounded-full flex items-center justify-center text-sm ${
                badges.includes(b.id) ? 'bg-linear-to-br from-amber-100 to-orange-100' : 'bg-slate-100 text-slate-300 text-xs font-black'
              }`}
            >
              {badges.includes(b.id) ? b.emoji : '?'}
            </span>
          ))}
        </div>
        <div className="mt-2 text-[11px] font-black text-rose-300">{open ? 'とじる ▲' : 'ミッションを みる ▼'}</div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden text-left space-y-1.5"
          >
            {BADGES.map((b) => {
              const has = badges.includes(b.id);
              return (
                <li
                  key={b.id}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2 first:mt-3 ${has ? 'bg-amber-50' : 'bg-slate-50'}`}
                >
                  <span
                    className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-lg ${
                      has ? 'bg-linear-to-br from-amber-100 to-orange-100 shadow-sm' : 'bg-slate-100 grayscale opacity-50'
                    }`}
                  >
                    {b.emoji}
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-xs font-black ${has ? 'text-amber-600' : 'text-slate-400'}`}>
                      {b.name} {has && '✓'}
                    </span>
                    <span className={`block text-[11px] font-bold ${has ? 'text-rose-900/60' : 'text-slate-400'}`}>{b.desc}</span>
                  </span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </Card>
  );
}

function StickerGet({ opponent, isNew }: { opponent: Opponent; isNew: boolean }) {
  const theme: Theme = opponent.theme;
  return (
    <div className="flex items-center justify-center gap-3 mb-4">
      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: -8 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 12 }}
        className={`w-20 h-20 rounded-full bg-linear-to-br ${theme.bg} ring-4 ring-white shadow-lg flex items-center justify-center text-5xl border-4 border-dashed ${theme.border}`}
      >
        {opponent.emoji}
      </motion.div>
      <div className="text-left">
        <div className={`text-sm font-black ${theme.text}`}>{opponent.name}の シール</div>
        <div className="text-xs font-bold text-rose-400">{isNew ? '✨ あたらしく ゲット！' : 'もう もってるよ'}</div>
      </div>
    </div>
  );
}

function ScoreLines({ lines, total }: { lines: [string, number][]; total: number }) {
  return (
    <div className="bg-white/70 rounded-2xl px-4 py-3 text-sm font-bold text-rose-900/70 space-y-1">
      {lines.map(([label, value]) => (
        <div key={label} className="flex justify-between">
          <span>{label}</span>
          <span className="text-rose-500">+{value}</span>
        </div>
      ))}
      <div className="flex justify-between border-t-2 border-dashed border-rose-100 pt-1 mt-1">
        <span>スコア</span>
        <span className="text-xl font-black text-rose-500 tabular-nums">{total}</span>
      </div>
    </div>
  );
}
