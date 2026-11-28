/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Game rules, opponents and their habits.
 */

export type Choice = 'rock' | 'paper' | 'scissors';
export type Result = 'win' | 'lose' | 'draw';

export const CHOICES: Choice[] = ['rock', 'scissors', 'paper'];

export const choiceMeta: Record<
  Choice,
  { emoji: string; label: string; button: string; text: string; ring: string }
> = {
  rock: {
    emoji: '✊',
    label: 'グー',
    button: 'from-rose-100 to-rose-200 border-rose-300',
    text: 'text-rose-500',
    ring: 'ring-rose-300',
  },
  scissors: {
    emoji: '✌️',
    label: 'チョキ',
    button: 'from-amber-50 to-amber-100 border-amber-300',
    text: 'text-amber-500',
    ring: 'ring-amber-300',
  },
  paper: {
    emoji: '🖐️',
    label: 'パー',
    button: 'from-emerald-50 to-emerald-100 border-emerald-300',
    text: 'text-emerald-500',
    ring: 'ring-emerald-300',
  },
};

/** The hand that beats the given hand. */
export const counterOf: Record<Choice, Choice> = {
  rock: 'paper',
  scissors: 'rock',
  paper: 'scissors',
};

/** Result from the point of view of the first player. */
export function judge(a: Choice, b: Choice): Result {
  if (a === b) return 'draw';
  return counterOf[b] === a ? 'win' : 'lose';
}

export function randomChoice(): Choice {
  return CHOICES[Math.floor(Math.random() * CHOICES.length)];
}

/** One finished round, stored from the player's point of view. */
export interface Round {
  player: Choice;
  opponent: Choice;
  result: Result;
}

export interface Opponent {
  id: string;
  name: string;
  emoji: string;
  hearts: number;
  /** Tailwind classes for the opponent's color theme. */
  theme: { bg: string; text: string; ring: string; bubble: string };
  intro: string;
  /** Lines that hint at the opponent's habit, shown between rounds. */
  hints: string[];
  /** What the opponent says after the player wins / loses / draws a round. */
  reactions: Record<Result, string[]>;
  /** Picks the opponent's next hand from this stage's history (oldest first). */
  pick: (history: Round[]) => Choice;
}

const withChance = (chance: number, habit: () => Choice): Choice =>
  Math.random() < chance ? habit() : randomChoice();

export const OPPONENTS: Opponent[] = [
  {
    id: 'cat',
    name: 'ネコ',
    emoji: '🐱',
    hearts: 3,
    theme: { bg: 'from-orange-100 to-amber-100', text: 'text-orange-500', ring: 'ring-orange-200', bubble: 'bg-orange-50 border-orange-200' },
    intro: 'にゃーん！ グーで パンチ するのが だいすき なんだ♪',
    hints: ['グーって つよそうで すき〜', 'にくきゅう ぎゅっ！', 'こぶし みたいに まるまるのが すき'],
    reactions: {
      win: ['にゃにゃっ！？', 'まけちゃった にゃ…'],
      lose: ['にゃっはっは！', 'パンチ きまった にゃ！'],
      draw: ['おそろい にゃ！', 'きが あうね〜'],
    },
    // Throws rock most of the time.
    pick: () => withChance(0.6, () => 'rock'),
  },
  {
    id: 'rabbit',
    name: 'ウサギ',
    emoji: '🐰',
    hearts: 3,
    theme: { bg: 'from-pink-100 to-rose-100', text: 'text-pink-500', ring: 'ring-pink-200', bubble: 'bg-pink-50 border-pink-200' },
    intro: 'ぴょん！ かったら ごきげんで、まけたら くやしがり なんだ',
    hints: ['かったら おなじ手で いっちゃう♪', 'まけたら さっきの きみの手に かつ手で しかえし！'],
    reactions: {
      // From the player's point of view: 'win' means the rabbit lost.
      win: ['くやしい！ さっきの きみの手に かってやる！', 'むむっ… つぎは しかえし だよ！'],
      lose: ['やった！ つぎも おなじ手で いっちゃお♪', 'ごきげん！ この手 すき〜'],
      draw: ['あいこ だね、つぎは どうしよう…', 'ぴょこっ？'],
    },
    // Win-stay / lose-shift: repeats a winning hand, and after losing plays
    // the hand that beats what the player just threw.
    pick: (history) => {
      const last = history[history.length - 1];
      if (!last || last.result === 'draw') return randomChoice();
      return withChance(0.8, () => (last.result === 'lose' ? last.opponent : counterOf[last.player]));
    },
  },
  {
    id: 'bear',
    name: 'クマ',
    emoji: '🐻',
    hearts: 3,
    theme: { bg: 'from-amber-100 to-yellow-100', text: 'text-amber-600', ring: 'ring-amber-200', bubble: 'bg-amber-50 border-amber-200' },
    intro: 'のっし のっし… ボクは じゅんばんを まもるのが すき なんだ',
    hints: ['グー、チョキ、パー… じゅんばん だいじ', 'つぎは なにを だす ばんかな〜', 'いち、に、さん… ♪'],
    reactions: {
      win: ['あれれ〜？', 'いたたた…'],
      lose: ['じゅんばん どおり！', 'がおー！'],
      draw: ['おなじだね〜', 'ふむふむ'],
    },
    // Cycles rock → scissors → paper.
    pick: (history) => {
      const last = history[history.length - 1];
      if (!last) return 'rock';
      return withChance(0.8, () => CHOICES[(CHOICES.indexOf(last.opponent) + 1) % CHOICES.length]);
    },
  },
  {
    id: 'fox',
    name: 'キツネ',
    emoji: '🦊',
    hearts: 4,
    theme: { bg: 'from-violet-100 to-fuchsia-100', text: 'text-violet-500', ring: 'ring-violet-200', bubble: 'bg-violet-50 border-violet-200' },
    intro: 'ふふん、ボスの ボクに かてるかな？ きみの クセ、ぜんぶ おみとおし だよ',
    hints: ['きみが よく だす手、おぼえてる よ〜', 'いつもと ちがう手を だせるかな？', 'クセって なかなか なおらない よね♪'],
    reactions: {
      win: ['な、なんだって！？', 'よみが はずれた…！'],
      lose: ['ほらね、おみとおし♪', 'こんこん、よそうどおり！'],
      draw: ['なかなか やるね', 'ふーん…？'],
    },
    // Counters the player's most frequent hand in this stage.
    pick: (history) => {
      if (history.length < 2) return randomChoice();
      const counts: Record<Choice, number> = { rock: 0, scissors: 0, paper: 0 };
      history.forEach((r) => counts[r.player]++);
      const max = Math.max(...Object.values(counts));
      const favorites = CHOICES.filter((c) => counts[c] === max);
      const favorite = favorites[Math.floor(Math.random() * favorites.length)];
      return withChance(0.7, () => counterOf[favorite]);
    },
  },
];

export const PLAYER_MAX_HEARTS = 3;
export const MAX_COMBO_MULTIPLIER = 5;
export const WIN_POINTS = 100;

export const comboMultiplier = (streak: number) => Math.min(Math.max(streak, 1), MAX_COMBO_MULTIPLIER);

export const stageClearBonus = (stageIndex: number, heartsLeft: number) =>
  300 * (stageIndex + 1) + 100 * heartsLeft;
