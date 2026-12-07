/** One plan or spend limit as the card shows it. Times are epoch milliseconds. */
export type LimitReading = { kind: string; percentUsed: number; resetsAt?: number }

/** The latest reading the card draws from. */
export type Snapshot = {
  takenAt: number
  startedAt: number
  contextTokens?: number
  contextWindow: number
  contextPercent?: number
  /** Tokens at which auto-summary starts; undefined when off or unknown. */
  compactAt?: number
  limits: LimitReading[]
  /** Points per millisecond over the recent past, by limit kind. */
  rates: Record<string, number>
  costUsd?: number
  /** The cost includes a model with no known price. */
  costIsRough?: boolean
  cache?: { isWarm: boolean; expiresAt?: number; ttlMs?: number; recacheTokens?: number }
  model?: string
  /** Percents of the previous reading, by bar, so a changed bar eases up. */
  prev: Record<string, number>
}

/** What the last finished reply used. */
export type LastReply = {
  seconds: number
  /** Points of the 5-hour limit; undefined off a subscription. */
  fivePts?: number
  usd?: number
}

/** One finished reply, for the sparkline. */
export type ReplyMark = { usd?: number; pts?: number }

/** Which alerts have been shown for a limit in its current window. */
export type AlertState = { resetsAt?: number; level: number; forecast: boolean }

/** A notification asked for at a limit's reset. */
export type ResetAlarm = { kind: string; at: number }

declare module 'claude-code' {
  interface PluginState {
    'usage-bars': {
      snap: Shaped<Snapshot | null>
      /** Points of the 5-hour limit this session's own replies used. */
      sessionPts: Shaped<number | null>
      /** True once a reply's share couldn't be told apart from another session's, so it was left out. */
      sharePartial: boolean
      /** The highest context warning already shown (0 = none), so each fires once. */
      warnedAt: number
      lastReply: Shaped<LastReply | null>
      replies: Shaped<ReplyMark[]>
      /** Tokens each recent reply added to the context. */
      growth: Shaped<number[]>
      alarm: Shaped<ResetAlarm | null>
      /** Moves every 30 seconds so countdowns redraw. */
      tick: number
      expandWhileWorking: boolean
    }
  }
}
