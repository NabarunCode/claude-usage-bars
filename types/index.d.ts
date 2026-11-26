export type Snapshot = {
  startedAt: number
  contextTokens?: number
  contextWindow: number
  contextPercent?: number
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
  costUsd?: number
  /** Points of the 5-hour limit this session has used; undefined before a reading. */
  sessionFiveHour?: number
}

/** Where the 5-hour window stood when this session first saw it. */
export type Baseline = {
  resetsAt?: string
  startPercent: number
  lastPercent: number
  /** Points used in earlier windows this session ran through. */
  carried: number
}

/** What the last finished reply used. */
export type LastReply = {
  seconds: number
  /** Points of the 5-hour limit; undefined off a subscription or when the window rolled mid-reply. */
  fivePts?: number
  usd?: number
}

declare module 'claude-code' {
  interface PluginState {
    'usage-bars': { snap: Snapshot | null; baseline: Baseline | null; warnedAt: number; lastReply: LastReply | null; expandWhileWorking: boolean }
  }
}
