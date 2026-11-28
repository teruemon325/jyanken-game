/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Saves the high score and collected stickers in this browser.
 * Storage can be unavailable (private mode, blocked site data), so every
 * access is guarded and the game still works without it.
 */

const HIGH_SCORE_KEY = 'fuwafuwa-janken:high-score';
const STICKERS_KEY = 'fuwafuwa-janken:stickers';

export function loadHighScore(): number {
  try {
    const value = Number(localStorage.getItem(HIGH_SCORE_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // Ignore: the score just won't be remembered.
  }
}

export function loadStickers(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STICKERS_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStickers(ids: string[]) {
  try {
    localStorage.setItem(STICKERS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore: stickers just won't be remembered.
  }
}
