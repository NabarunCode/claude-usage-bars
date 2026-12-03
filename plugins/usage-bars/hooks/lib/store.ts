// The history kept across sessions in the plugin's own store, a JSON file on
// this computer that every session of the account shares. Nothing leaves it.

import type { EngineInterface } from 'claude-code'

import type { AlertState } from '../../types'

import type { Sample, Spend } from './pace'

export type DayStat = { usd: number; replies: number; hours: number[] }
export type SessionRec = { sid: string; startedAt: number; lastAt: number; usd: number; replies: number; folder: string }

export type StoreShape = {
  samples: Sample[]
  spend: Spend[]
  days: Record<string, DayStat>
  sessions: SessionRec[]
  /** The reset time of the last window a "fresh start" was announced for, by kind. */
  greeted: Record<string, number>
  /** Which limit alerts were shown in each limit's current window, by kind. */
  alerts: Record<string, AlertState>
}

export async function read<K extends keyof StoreShape>($: EngineInterface, key: K, fallback: StoreShape[K]): Promise<StoreShape[K]> {
  try {
    const v = (await $.store.get(key)) as StoreShape[K] | undefined
    return v ?? fallback
  } catch {
    return fallback
  }
}

/**
 * Reads, changes and writes one key, again if another session wrote it in
 * between. Answers the value written, or undefined when the store could not
 * be written (it is best effort: the card never depends on it).
 */
export async function mutate<K extends keyof StoreShape>(
  $: EngineInterface,
  key: K,
  fallback: StoreShape[K],
  fn: (v: StoreShape[K]) => StoreShape[K] | undefined,
): Promise<StoreShape[K] | undefined> {
  for (let i = 0; i < 4; i++) {
    try {
      const held = (await $.store.get(key, { isVersioned: true })) as { value: StoreShape[K] | undefined; version: number }
      const next = fn(held.value ?? fallback)
      if (next === undefined) return held.value ?? fallback
      const { isSet } = await $.store.set(key, next, { ifVersion: held.version })
      if (isSet) return next
    } catch {
      return undefined
    }
  }
  return undefined
}

export const trimDays = (days: Record<string, DayStat>, keep = 35) =>
  Object.fromEntries(
    Object.entries(days)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .slice(-keep),
  )
