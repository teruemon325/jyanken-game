/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Game rules, habits, opponents and the endless tower.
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

const pickOne = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

export function randomChoice(): Choice {
  return pickOne(CHOICES);
}

export const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** One finished round, stored from the player's point of view. */
export interface Round {
  player: Choice;
  opponent: Choice;
  result: Result;
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export type HabitId =
  | 'rock'
  | 'scissors'
  | 'paper'
  | 'winStay'
  | 'cycle'
  | 'counterFavorite'
  | 'mimic'
  | 'avoidSelf';

export interface Habit {
  id: HabitId;
  /** Short description, used as a quiz answer. */
  label: string;
  /** Lines that hint at this habit. */
  hints: string[];
  /** The hand this habit wants to play, or null when it has no preference yet. */
  act: (history: Round[]) => Choice | null;
}

const favoriteOf = (history: Round[]): Choice => {
  const counts: Record<Choice, number> = { rock: 0, scissors: 0, paper: 0 };
  history.forEach((r) => counts[r.player]++);
  const max = Math.max(...Object.values(counts));
  return pickOne(CHOICES.filter((c) => counts[c] === max));
};

export const HABITS: Record<HabitId, Habit> = {
  rock: {
    id: 'rock',
    label: 'グーを よく だす',
    hints: ['こぶしを ぎゅっと するのが すき', 'まるい かたちって おちつく〜', 'パンチ パンチ♪'],
    act: () => 'rock',
  },
  scissors: {
    id: 'scissors',
    label: 'チョキを よく だす',
    hints: ['ピースサイン だいすき✌️', 'ちょきちょき するのが たのしい', 'カニさんって かわいいよね'],
    act: () => 'scissors',
  },
  paper: {
    id: 'paper',
    label: 'パーを よく だす',
    hints: ['て を ひろげると きもちいい〜', 'ぱあっと ひらくのが すき', 'おててを ふりふり♪'],
    act: () => 'paper',
  },
  winStay: {
    id: 'winStay',
    label: 'かったら おなじ手、まけたら しかえし',
    hints: ['かったら その手が すきに なっちゃう', 'まけたら くやしくて しかえし したくなる'],
    // Repeats a winning hand; after losing, plays what beats the player's last hand.
    act: (history) => {
      const last = history[history.length - 1];
      if (!last || last.result === 'draw') return null;
      return last.result === 'lose' ? last.opponent : counterOf[last.player];
    },
  },
  cycle: {
    id: 'cycle',
    label: 'グー→チョキ→パーの じゅんばん',
    hints: ['じゅんばんを まもるのが すき', 'いち、に、さん… ♪', 'つぎは なにを だす ばんかな〜'],
    act: (history) => {
      const last = history[history.length - 1];
      if (!last) return 'rock';
      return CHOICES[(CHOICES.indexOf(last.opponent) + 1) % CHOICES.length];
    },
  },
  counterFavorite: {
    id: 'counterFavorite',
    label: 'きみが よく だす手に かつ手',
    hints: ['きみが よく だす手、おぼえてる よ〜', 'クセって なかなか なおらない よね♪'],
    act: (history) => (history.length < 2 ? null : counterOf[favoriteOf(history)]),
  },
  mimic: {
    id: 'mimic',
    label: 'きみの さっきの手を まねする',
    hints: ['きみの まねっこ したいな〜', 'さっきの きみ、かっこよかった！', 'おそろい って うれしいよね'],
    act: (history) => history[history.length - 1]?.player ?? null,
  },
  avoidSelf: {
    id: 'avoidSelf',
    label: 'じぶんの さっきの手は ださない',
    hints: ['おなじ手は つづけて ださない しゅぎ', 'まいかい ちがう手が いいな', 'あきっぽい って いわれる…'],
    act: (history) => {
      const last = history[history.length - 1];
      return last ? pickOne(CHOICES.filter((c) => c !== last.opponent)) : null;
    },
  },
};

export const HABIT_IDS = Object.keys(HABITS) as HabitId[];

/** Follows the habit with the given probability, otherwise plays at random. */
export function pickWithHabit(habit: Habit, history: Round[], chance: number): Choice {
  const wanted = habit.act(history);
  return wanted && Math.random() < chance ? wanted : randomChoice();
}

// ---------------------------------------------------------------------------
// Opponents
// ---------------------------------------------------------------------------

export interface Theme {
  bg: string;
  text: string;
  ring: string;
  bubble: string;
  border: string;
}

export interface Opponent {
  id: string;
  name: string;
  emoji: string;
  hearts: number;
  theme: Theme;
  intro: string;
  /** Lines that hint at the opponent's habit, shown between rounds. */
  hints: string[];
  /** What the opponent says after the player wins / loses / draws a round. */
  reactions: Record<Result, string[]>;
  /** Picks the opponent's next hand from this battle's history (oldest first). */
  pick: (history: Round[]) => Choice;
  /** Optional hint that depends on the battle so far (overrides `hints`). */
  hintFor?: (history: Round[]) => string;
  /** The habit behind this opponent, when it has exactly one (used by the quiz). */
  habitId?: HabitId;
}

export const hintFor = (opponent: Opponent, history: Round[]) =>
  opponent.hintFor ? opponent.hintFor(history) : opponent.hints[history.length % opponent.hints.length];

const THEMES = {
  orange: { bg: 'from-orange-100 to-amber-100', text: 'text-orange-500', ring: 'ring-orange-200', bubble: 'bg-orange-50 border-orange-200', border: 'border-orange-200' },
  pink: { bg: 'from-pink-100 to-rose-100', text: 'text-pink-500', ring: 'ring-pink-200', bubble: 'bg-pink-50 border-pink-200', border: 'border-pink-200' },
  amber: { bg: 'from-amber-100 to-yellow-100', text: 'text-amber-600', ring: 'ring-amber-200', bubble: 'bg-amber-50 border-amber-200', border: 'border-amber-200' },
  violet: { bg: 'from-violet-100 to-fuchsia-100', text: 'text-violet-500', ring: 'ring-violet-200', bubble: 'bg-violet-50 border-violet-200', border: 'border-violet-200' },
  sky: { bg: 'from-sky-100 to-cyan-100', text: 'text-sky-500', ring: 'ring-sky-200', bubble: 'bg-sky-50 border-sky-200', border: 'border-sky-200' },
  emerald: { bg: 'from-emerald-100 to-teal-100', text: 'text-emerald-500', ring: 'ring-emerald-200', bubble: 'bg-emerald-50 border-emerald-200', border: 'border-emerald-200' },
  lime: { bg: 'from-lime-100 to-green-100', text: 'text-lime-600', ring: 'ring-lime-200', bubble: 'bg-lime-50 border-lime-200', border: 'border-lime-200' },
  rainbow: { bg: 'from-pink-100 via-violet-100 to-sky-100', text: 'text-fuchsia-500', ring: 'ring-fuchsia-200', bubble: 'bg-fuchsia-50 border-fuchsia-200', border: 'border-fuchsia-200' },
} satisfies Record<string, Theme>;

export const OPPONENTS: Opponent[] = [
  {
    id: 'cat',
    name: 'ネコ',
    emoji: '🐱',
    hearts: 3,
    theme: THEMES.orange,
    intro: 'にゃーん！ グーで パンチ するのが だいすき なんだ♪',
    hints: ['グーって つよそうで すき〜', 'にくきゅう ぎゅっ！', 'こぶし みたいに まるまるのが すき'],
    reactions: {
      win: ['にゃにゃっ！？', 'まけちゃった にゃ…'],
      lose: ['にゃっはっは！', 'パンチ きまった にゃ！'],
      draw: ['おそろい にゃ！', 'きが あうね〜'],
    },
    pick: (history) => pickWithHabit(HABITS.rock, history, 0.6),
    habitId: 'rock',
  },
  {
    id: 'rabbit',
    name: 'ウサギ',
    emoji: '🐰',
    hearts: 3,
    theme: THEMES.pink,
    intro: 'ぴょん！ かったら ごきげんで、まけたら くやしがり なんだ',
    hints: ['かったら おなじ手で いっちゃう♪', 'まけたら さっきの きみの手に かつ手で しかえし！'],
    reactions: {
      // From the player's point of view: 'win' means the rabbit lost.
      win: ['くやしい！ さっきの きみの手に かってやる！', 'むむっ… つぎは しかえし だよ！'],
      lose: ['やった！ つぎも おなじ手で いっちゃお♪', 'ごきげん！ この手 すき〜'],
      draw: ['あいこ だね、つぎは どうしよう…', 'ぴょこっ？'],
    },
    pick: (history) => pickWithHabit(HABITS.winStay, history, 0.8),
    habitId: 'winStay',
  },
  {
    id: 'bear',
    name: 'クマ',
    emoji: '🐻',
    hearts: 3,
    theme: THEMES.amber,
    intro: 'のっし のっし… ボクは じゅんばんを まもるのが すき なんだ',
    hints: ['グー、チョキ、パー… じゅんばん だいじ', 'つぎは なにを だす ばんかな〜', 'いち、に、さん… ♪'],
    reactions: {
      win: ['あれれ〜？', 'いたたた…'],
      lose: ['じゅんばん どおり！', 'がおー！'],
      draw: ['おなじだね〜', 'ふむふむ'],
    },
    pick: (history) => pickWithHabit(HABITS.cycle, history, 0.8),
    habitId: 'cycle',
  },
  {
    id: 'fox',
    name: 'キツネ',
    emoji: '🦊',
    hearts: 4,
    theme: THEMES.violet,
    intro: 'ふふん、ボスの ボクに かてるかな？ きみの クセ、ぜんぶ おみとおし だよ',
    hints: ['きみが よく だす手、おぼえてる よ〜', 'いつもと ちがう手を だせるかな？', 'クセって なかなか なおらない よね♪'],
    reactions: {
      win: ['な、なんだって！？', 'よみが はずれた…！'],
      lose: ['ほらね、おみとおし♪', 'こんこん、よそうどおり！'],
      draw: ['なかなか やるね', 'ふーん…？'],
    },
    pick: (history) => pickWithHabit(HABITS.counterFavorite, history, 0.7),
    habitId: 'counterFavorite',
  },
];

/** The unicorn switches between the four story habits every few rounds. */
const UNICORN_HABITS: Habit[] = [HABITS.rock, HABITS.winStay, HABITS.cycle, HABITS.counterFavorite];
export const UNICORN_SWITCH_EVERY = 3;
const unicornHabitAt = (roundIndex: number) =>
  UNICORN_HABITS[Math.floor(roundIndex / UNICORN_SWITCH_EVERY) % UNICORN_HABITS.length];

export const SECRET_BOSS: Opponent = {
  id: 'unicorn',
  name: 'ユニコーン',
  emoji: '🦄',
  hearts: 5,
  theme: THEMES.rainbow,
  intro: 'きらきら〜✨ みんなの くせを ぜんぶ つかえるよ。3かい ごとに きぶんが かわるから、みやぶってね！',
  hints: [],
  reactions: {
    win: ['きゃっ、やるね！', 'きらきらが へっちゃった…'],
    lose: ['ふふっ、きらりん♪', 'まだまだ だね〜'],
    draw: ['にじいろ あいこ！', 'おそろい〜✨'],
  },
  pick: (history) => pickWithHabit(unicornHabitAt(history.length), history, 0.8),
  hintFor: (history) => {
    const n = history.length;
    const habit = unicornHabitAt(n);
    const hint = habit.hints[Math.floor(n / UNICORN_SWITCH_EVERY) % habit.hints.length];
    return n > 0 && n % UNICORN_SWITCH_EVERY === 0 ? `✨ きぶんが かわった！ ${hint}` : hint;
  },
};

/** The full story: four animals, then the secret boss. */
export const STORY: Opponent[] = [...OPPONENTS, SECRET_BOSS];
export const STICKER_IDS = STORY.map((o) => o.id);

// ---------------------------------------------------------------------------
// Endless tower
// ---------------------------------------------------------------------------

const TOWER_ANIMALS: { name: string; emoji: string; theme: Theme; reactions: Record<Result, string[]> }[] = [
  { name: 'パンダ', emoji: '🐼', theme: THEMES.emerald, reactions: { win: ['ささ〜っ！？', 'まいった〜'], lose: ['もぐもぐ、かち♪', 'ぱんだ パンチ！'], draw: ['ころころ〜', 'あいこ だね'] } },
  { name: 'コアラ', emoji: '🐨', theme: THEMES.sky, reactions: { win: ['ねむい から かな…', 'ふにゃ〜'], lose: ['ゆっくり かち〜', 'えへへ'], draw: ['まったり あいこ', 'ふぁ〜あ'] } },
  { name: 'ブタ', emoji: '🐷', theme: THEMES.pink, reactions: { win: ['ぶひっ！？', 'くやしい ぶ〜'], lose: ['ぶっひっひ♪', 'かった ぶ〜'], draw: ['ぶ？', 'おなじ だね〜'] } },
  { name: 'カエル', emoji: '🐸', theme: THEMES.lime, reactions: { win: ['けろっ！？', 'げろげろ…'], lose: ['けろけろ♪', 'ぴょーん！'], draw: ['けろ？', 'あいこ けろ'] } },
  { name: 'ペンギン', emoji: '🐧', theme: THEMES.sky, reactions: { win: ['すべっちゃった…', 'ぺたぺた…'], lose: ['ぺんぺん♪', 'すいすい かち！'], draw: ['つるっ？', 'おなじ〜'] } },
  { name: 'ハムスター', emoji: '🐹', theme: THEMES.amber, reactions: { win: ['ほっぺ しぼむ〜', 'ちゅ…'], lose: ['ほっぺ ぱんぱん♪', 'ちゅちゅ！'], draw: ['もぐ？', 'あいこ ちゅ'] } },
  { name: 'イヌ', emoji: '🐶', theme: THEMES.orange, reactions: { win: ['くぅ〜ん', 'わふっ！？'], lose: ['わんわん♪', 'しっぽ ふりふり！'], draw: ['わふ？', 'おそろい わん'] } },
  { name: 'サル', emoji: '🐵', theme: THEMES.amber, reactions: { win: ['うきーっ！？', 'しっぱい…'], lose: ['うっきっき♪', 'よそうどおり！'], draw: ['うき？', 'まねっこ？'] } },
  { name: 'ヒヨコ', emoji: '🐤', theme: THEMES.amber, reactions: { win: ['ぴよっ！？', 'ぴよ〜…'], lose: ['ぴよぴよ♪', 'かった ぴよ！'], draw: ['ぴ？', 'あいこ ぴよ'] } },
  { name: 'ライオン', emoji: '🦁', theme: THEMES.orange, reactions: { win: ['がお…っ！？', 'やるな…'], lose: ['がおー！', 'おうさまの かち！'], draw: ['ふむ', 'がる？'] } },
];

export const TOWER_START_HEARTS = 3;

export const towerOpponentHearts = (floor: number) => Math.min(2 + Math.floor(floor / 3), 6);
export const towerHabitChance = (floor: number) => Math.max(0.85 - (floor - 1) * 0.02, 0.55);
export const towerFloorBonus = (floor: number) => 100 * floor;
export const QUIZ_BONUS = 300;

export function makeTowerOpponent(floor: number, previousHabit?: HabitId): Opponent {
  const animal = pickOne(TOWER_ANIMALS);
  const habit = HABITS[pickOne(HABIT_IDS.filter((id) => id !== previousHabit))];
  const chance = towerHabitChance(floor);
  return {
    id: `tower-${floor}`,
    name: animal.name,
    emoji: animal.emoji,
    hearts: towerOpponentHearts(floor),
    theme: animal.theme,
    intro: `${floor}かいの ${animal.name}だよ！ ボクの くせ、みやぶれるかな？ ${pickOne(habit.hints)}`,
    hints: habit.hints,
    reactions: animal.reactions,
    pick: (history) => pickWithHabit(habit, history, chance),
    habitId: habit.id,
  };
}

/** Three quiz answers: the right habit and two others, shuffled. */
export function quizOptions(answer: HabitId): HabitId[] {
  const others = shuffle(HABIT_IDS.filter((id) => id !== answer)).slice(0, 2);
  return shuffle([answer, ...others]);
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export const PLAYER_MAX_HEARTS = 3;
export const MAX_COMBO_MULTIPLIER = 5;
export const WIN_POINTS = 100;

export const comboMultiplier = (streak: number) => Math.min(Math.max(streak, 1), MAX_COMBO_MULTIPLIER);

export const stageBonus = (stageIndex: number) => 300 * (stageIndex + 1);
export const heartBonus = (heartsLeft: number) => 100 * heartsLeft;
