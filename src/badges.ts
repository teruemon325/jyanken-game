/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Missions: small goals that award a badge when achieved.
 */

import { Round } from './game';

export type BadgeId =
  | 'firstWin'
  | 'noDamage'
  | 'comeback'
  | 'combo5'
  | 'draw3'
  | 'straightCat'
  | 'rockOnly'
  | 'allHands'
  | 'foxNoDamage'
  | 'score10k'
  | 'tower10'
  | 'stickers';

export interface Badge {
  id: BadgeId;
  emoji: string;
  name: string;
  /** How to earn it, shown in the badge book. */
  desc: string;
}

export const BADGES: Badge[] = [
  { id: 'firstWin', emoji: '🌱', name: 'はじめの いっぽ', desc: 'はじめて じゃんけんに かつ' },
  { id: 'noDamage', emoji: '🛡️', name: 'ノーダメージ', desc: 'ハートを へらさずに クリア' },
  { id: 'comeback', emoji: '💪', name: 'ぎりぎり', desc: 'のこりハート 1つで クリア' },
  { id: 'combo5', emoji: '⚡', name: '5れんしょう', desc: '5かい れんぞくで かつ' },
  { id: 'draw3', emoji: '🤝', name: 'なかよし', desc: 'あいこが 3かい つづく' },
  { id: 'straightCat', emoji: '💯', name: 'かんぺき', desc: 'ネコに いちども まけず あいこも なしで かつ' },
  { id: 'rockOnly', emoji: '✊', name: 'グーいっぽん', desc: 'グーだけを だして クリア' },
  { id: 'allHands', emoji: '🎲', name: 'オールラウンド', desc: 'グー・チョキ・パー ぜんぶで かって クリア' },
  { id: 'foxNoDamage', emoji: '🦊', name: 'キツネがえし', desc: 'キツネに ハートを へらされずに かつ' },
  { id: 'score10k', emoji: '🔥', name: 'スコア1まん', desc: '1かいの プレイで 10000てん' },
  { id: 'tower10', emoji: '🏰', name: 'タワー10かい', desc: 'どうぶつタワーで 10かいを クリア' },
  { id: 'stickers', emoji: '🌈', name: 'シールコンプリート', desc: 'シールを ぜんぶ あつめる' },
];

export const BADGE_MAP = Object.fromEntries(BADGES.map((b) => [b.id, b])) as Record<BadgeId, Badge>;

export const SCORE_BADGE_THRESHOLD = 10000;
export const TOWER_BADGE_FLOOR = 10;

/** Badges earned by a single round. `battle` includes this round. */
export function roundBadges(battle: Round[], streak: number, score: number): BadgeId[] {
  const ids: BadgeId[] = [];
  const last = battle[battle.length - 1];
  if (last?.result === 'win') ids.push('firstWin');
  if (streak >= 5) ids.push('combo5');
  if (battle.length >= 3 && battle.slice(-3).every((r) => r.result === 'draw')) ids.push('draw3');
  if (score >= SCORE_BADGE_THRESHOLD) ids.push('score10k');
  return ids;
}

/** Badges earned by winning a whole battle (a story stage or a tower floor). */
export function battleBadges(opponentId: string, battle: Round[], heartsLeft: number): BadgeId[] {
  const ids: BadgeId[] = [];
  const noDamage = battle.every((r) => r.result !== 'lose');
  if (noDamage) ids.push('noDamage');
  if (heartsLeft === 1) ids.push('comeback');
  if (opponentId === 'cat' && battle.every((r) => r.result === 'win')) ids.push('straightCat');
  if (battle.every((r) => r.player === 'rock')) ids.push('rockOnly');
  if (new Set(battle.filter((r) => r.result === 'win').map((r) => r.player)).size === 3) ids.push('allHands');
  if (opponentId === 'fox' && noDamage) ids.push('foxNoDamage');
  return ids;
}
