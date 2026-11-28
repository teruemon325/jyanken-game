/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Saves records and collected stickers in this browser.
 * Storage can be unavailable (private mode, blocked site data), so every
 * access is guarded and the game still works without it.
 */

const KEYS = {
  highScore: 'fuwafuwa-janken:high-score',
  stickers: 'fuwafuwa-janken:stickers',
  towerBestFloor: 'fuwafuwa-janken:tower-best-floor',
  towerHighScore: 'fuwafuwa-janken:tower-high-score',
  badges: 'fuwafuwa-janken:badges',
} as const;

type NumberKey = 'highScore' | 'towerBestFloor' | 'towerHighScore';

export function loadNumber(key: NumberKey): number {
  try {
    const value = Number(localStorage.getItem(KEYS[key]));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveNumber(key: NumberKey, value: number) {
  try {
    localStorage.setItem(KEYS[key], String(value));
  } catch {
    // Ignore: the record just won't be remembered.
  }
}

export function loadStickers(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEYS.stickers) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((id): id is string => typeof id === 'string');
    // The bear was replaced by the penguin; carry an earned sticker over.
    return [...new Set(ids.map((id) => (id === 'bear' ? 'penguin' : id)))];
  } catch {
    return [];
  }
}

export function loadBadges(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEYS.badges) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveBadges(ids: string[]) {
  try {
    localStorage.setItem(KEYS.badges, JSON.stringify(ids));
  } catch {
    // Ignore: badges just won't be remembered.
  }
}

export function saveStickers(ids: string[]) {
  try {
    localStorage.setItem(KEYS.stickers, JSON.stringify(ids));
  } catch {
    // Ignore: stickers just won't be remembered.
  }
}
