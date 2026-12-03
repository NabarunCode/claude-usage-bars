// Every word the card, its toasts and its pane say, in each language it speaks.
// English is the reference: a language that lacks a string falls back to it.

export type Strings = {
  context: string
  fiveHour: string
  weekly: string
  spend: string
  session: string
  short5h: string
  shortWeek: string
  // The same limits inside a sentence.
  the5h: string
  theWeek: string
  theSpend: string
  tokensOf: (used: string, window: string) => string
  untilSummary: (tokens: string) => string
  noAutoCompact: string
  left: (span: string) => string
  resets: (when: string) => string
  resetUnknown: string
  underPace: string
  onPace: string
  aheadPace: string
  fullIn: (span: string) => string
  limitReached: string
  of5h: string
  apiCost: (usd: string) => string
  noCost: string
  lastReply: string
  ofFiveH: (pts: string) => string
  showDetails: string
  collapse: string
  cacheWarm: (span: string) => string
  cacheCold: string
  workLeft: (span: string) => string
  firstOut: (name: string) => string
  plenty: string
  reached: (name: string, span: string, at: string) => string
  repliesLeft: (n: number) => string
  compactNow: string
  notifyAtReset: string
  notifySet: (at: string) => string
  cancel: string
  lighterModel: string
  thisWeek: string
  toastContext: (pct: number, left: string) => string
  toastContextSoon: (pct: number, left: string) => string
  toastContextFull: (pct: number) => string
  toastLimit: (name: string, pct: number, at: string) => string
  toastForecast: (name: string, span: string) => string
  toastReached: (name: string, at: string) => string
  toastFresh: (name: string) => string
  toastCache: (seconds: number, tokens: string) => string
  toastNotifySet: (at: string) => string
  toastNotifyOff: string
  toastLimitNoReset: (name: string, pct: number) => string
  toastReachedNoReset: (name: string) => string
  high: (title: string, pct: string) => string
  resetDone: (at: string) => string
  took: (s: string) => string
  filled: (cmd: string) => string
  compacting: string
  compacted: (before: string, after: string) => string
  compactedPlain: string
  compactSkipped: (why: string) => string
  notifyTitle: string
  notifyBody: (name: string) => string
  commandDescription: string
  paneTitle: string
  paneWeekly: string
  paneValue: (usd: string) => string
  paneByDay: string
  paneHours: string
  paneSessions: string
  paneEmpty: string
  paneByDayEmpty: string
  paneReplies: (n: number) => string
  paneLegend: string
  /** A reset time short enough for a narrow column: "↻ 2h 27m". */
  resetShort: (when: string) => string
  paneOpened: string
  paneNow: (pct: string, reset: string) => string
  paneLocal: string
}

const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`

const en: Strings = {
  context: 'Context',
  fiveHour: '5-hour limit',
  weekly: 'Weekly limit',
  spend: 'Spend limit',
  session: 'Session',
  short5h: '5h',
  shortWeek: 'Weekly',
  the5h: 'the 5-hour limit',
  theWeek: 'the weekly limit',
  theSpend: 'the spend limit',
  tokensOf: (u, w) => `${u} of ${w} tokens`,
  untilSummary: t => `~${t} until summary`,
  noAutoCompact: 'auto-summary off',
  left: s => `${s} to reset`,
  resets: w => `resets ${w}`,
  resetUnknown: 'reset time unknown',
  underPace: 'under pace',
  onPace: 'on pace',
  aheadPace: 'ahead of pace',
  fullIn: s => `full in ~${s}`,
  limitReached: 'limit reached',
  of5h: 'share of 5h',
  apiCost: u => `≈ ${u} API`,
  noCost: 'no cost figure',
  lastReply: 'Last reply',
  ofFiveH: p => `${p} of 5h`,
  showDetails: 'Show details ▾',
  collapse: 'Collapse ▴',
  cacheWarm: s => `cache warm · ${s}`,
  cacheCold: 'cache cold',
  workLeft: s => `About ${s} of work left`,
  firstOut: n => `at this pace ${n} runs out first`,
  plenty: 'Plenty of room: at this pace no limit runs out before it resets',
  reached: (n, s, at) => `${n} reached · back in ${s} (${at})`,
  repliesLeft: n => (n <= 1 ? 'About 1 reply until this conversation is summarized' : `About ${n} replies until this conversation is summarized`),
  compactNow: 'Compact now',
  notifyAtReset: 'Notify me at reset',
  notifySet: at => `Notifying you at ${at}`,
  cancel: 'Cancel',
  lighterModel: 'Use a lighter model',
  thisWeek: 'This week ▸',
  toastContext: (p, l) => `Context ${p}% full: ~${l} tokens until it gets summarized.`,
  toastContextSoon: (p, l) => `Context ${p}% full: summary in ~${l} tokens. Wrap up or compact.`,
  toastContextFull: p => `Context ${p}% full. Compact or start a new session soon.`,
  toastLimit: (n, p, at) => `${cap(n)} is ${p}% used. Resets ${at}.`,
  toastForecast: (n, s) => `At this pace ${n} runs out in ~${s}, before it resets.`,
  toastReached: (n, at) => `${cap(n)} is used up. Back at ${at}.`,
  toastFresh: n => `Fresh start: ${n} has reset.`,
  toastCache: (s, t) => `Prompt cache goes cold in ${s}s (re-reading costs ~${t} tokens).`,
  toastNotifySet: at => `You'll get a notification at ${at}.`,
  toastNotifyOff: 'Reset notification canceled.',
  toastLimitNoReset: (n, p) => `${cap(n)} is ${p}% used.`,
  toastReachedNoReset: n => `${cap(n)} is used up.`,
  high: (title, p) => `${title} is ${p} used`,
  resetDone: at => `reset at ${at} · updates after your next message`,
  took: s => `took ${s}`,
  filled: cmd => `${cmd} is in the prompt box. Press Enter to run it.`,
  compacting: 'Compacting the conversation…',
  compacted: (b, a) => `Compacted: ${b} → ${a} tokens.`,
  compactedPlain: 'Conversation compacted.',
  compactSkipped: why => `Not compacted: ${why}`,
  notifyTitle: 'Claude usage',
  notifyBody: n => `${cap(n)} has reset. You can pick up where you left off.`,
  commandDescription: 'Show your Claude usage for the last 7 days',
  paneTitle: 'This week',
  paneWeekly: 'Weekly limit',
  paneValue: u => `≈ ${u} of usage at API rates in the last 7 days`,
  paneByDay: 'Share of the weekly limit used, by day',
  paneHours: 'When you work (usage by hour)',
  paneSessions: 'Costliest sessions',
  paneEmpty: 'No history yet. It fills in as you work, from this computer only.',
  paneByDayEmpty: 'Fills in as the weekly limit moves, over the next day or two.',
  paneReplies: n => (n === 1 ? '1 reply' : `${n} replies`),
  paneLegend: 'On a bar, ┃ marks how much of the window has passed and ┊ where the context gets summarized.',
  resetShort: w => `↻ ${w}`,
  paneOpened: 'Opened This week.',
  paneNow: (p, r) => `${p} used · ${r}`,
  paneLocal: 'Kept on this computer only. Costs are estimates at API rates, not billing figures.',
}

const es: Partial<Strings> = {
  context: 'Contexto',
  fiveHour: 'Límite de 5 horas',
  weekly: 'Límite semanal',
  spend: 'Límite de gasto',
  session: 'Sesión',
  shortWeek: 'Semana',
  the5h: 'el límite de 5 horas',
  theWeek: 'el límite semanal',
  theSpend: 'el límite de gasto',
  tokensOf: (u, w) => `${u} de ${w} tokens`,
  untilSummary: t => `~${t} hasta el resumen`,
  noAutoCompact: 'resumen automático desactivado',
  left: s => `quedan ${s}`,
  resets: w => `se renueva ${w}`,
  resetUnknown: 'renovación desconocida',
  underPace: 'por debajo del ritmo',
  onPace: 'a ritmo',
  aheadPace: 'por encima del ritmo',
  fullIn: s => `lleno en ~${s}`,
  limitReached: 'límite alcanzado',
  of5h: 'de 5 h',
  apiCost: u => `API ≈ ${u}`,
  noCost: 'sin coste',
  lastReply: 'Última respuesta',
  ofFiveH: p => `${p} de 5 h`,
  showDetails: 'Ver detalles ▾',
  collapse: 'Contraer ▴',
  cacheWarm: s => `caché activa · ${s}`,
  cacheCold: 'caché fría',
  workLeft: s => `Te quedan unas ${s} de trabajo`,
  firstOut: n => `a este ritmo se agota antes ${n}`,
  plenty: 'Margen de sobra: a este ritmo ningún límite se agota antes de renovarse',
  reached: (n, s, at) => `${n} alcanzado · vuelve en ${s} (${at})`,
  repliesLeft: n => (n <= 1 ? 'Queda 1 respuesta antes de resumir esta conversación' : `Quedan unas ${n} respuestas antes de resumir esta conversación`),
  compactNow: 'Compactar ahora',
  notifyAtReset: 'Avisarme al renovarse',
  notifySet: at => `Te aviso a las ${at}`,
  cancel: 'Cancelar',
  lighterModel: 'Usar un modelo más ligero',
  thisWeek: 'Esta semana ▸',
  toastContext: (p, l) => `El contexto está al ${p}%: faltan unos ${l} tokens para que se resuman las partes antiguas. Buen momento para cerrar la tarea o compactar.`,
  toastContextSoon: (p, l) => `El contexto está al ${p}%: el resumen empieza en unos ${l} tokens y puede perderse detalle anterior.`,
  toastContextFull: p => `El contexto está al ${p}%. Inicia una sesión nueva o compacta pronto.`,
  toastLimit: (n, p, at) => `Has usado el ${p}% ${n.replace(/^el /, 'del ')}. Se renueva a las ${at}.`,
  toastForecast: (n, s) => `A este ritmo ${n} se agota en unas ${s}, antes de renovarse.`,
  toastReached: (n, at) => `Has alcanzado ${n}. Vuelve a las ${at}.`,
  toastFresh: n => `Nuevo comienzo: ${n} se ha renovado.`,
  toastCache: (s, t) => `Tu caché de prompt se enfría en ${s} s. La siguiente respuesta volverá a leer unos ${t} tokens.`,
  toastNotifySet: at => `Te enviaré una notificación a las ${at}.`,
  notifyTitle: 'Uso de Claude',
  notifyBody: n => `${n[0]!.toUpperCase()}${n.slice(1)} se ha renovado. Puedes seguir donde lo dejaste.`,
  commandDescription: 'Muestra tu uso de Claude de los últimos 7 días',
  paneTitle: 'Esta semana',
  paneWeekly: 'Límite semanal',
  paneValue: u => `≈ ${u} de uso a precios de API en los últimos 7 días`,
  paneByDay: 'Parte del límite semanal usada, por día',
  paneHours: 'Cuándo trabajas (uso por hora)',
  paneSessions: 'Sesiones más costosas',
  paneEmpty: 'Aún no hay historial. Se llena mientras trabajas, solo en este equipo.',
  paneReplies: n => (n === 1 ? '1 respuesta' : `${n} respuestas`),
  paneLegend: 'En una barra, ┃ marca cuánto ha pasado de la ventana y ┊ dónde se resume el contexto.',
  paneOpened: 'Se abrió Esta semana.',
  paneNow: (p, r) => `${p} usado · ${r}`,
  paneLocal: 'Se guarda solo en este equipo. Los costes son estimaciones a precios de API, no facturas.',
}

const fr: Partial<Strings> = {
  context: 'Contexte',
  fiveHour: 'Limite de 5 heures',
  weekly: 'Limite hebdo',
  spend: 'Limite de dépense',
  session: 'Session',
  shortWeek: 'Hebdo',
  the5h: 'la limite de 5 heures',
  theWeek: 'la limite hebdomadaire',
  theSpend: 'la limite de dépense',
  tokensOf: (u, w) => `${u} sur ${w} tokens`,
  untilSummary: t => `~${t} avant le résumé`,
  noAutoCompact: 'résumé auto désactivé',
  left: s => `encore ${s}`,
  resets: w => `repart ${w}`,
  resetUnknown: 'heure de remise à zéro inconnue',
  underPace: 'sous le rythme',
  onPace: 'dans le rythme',
  aheadPace: 'au-dessus du rythme',
  fullIn: s => `plein dans ~${s}`,
  limitReached: 'limite atteinte',
  of5h: 'des 5 h',
  apiCost: u => `API ≈ ${u}`,
  noCost: 'pas de coût',
  lastReply: 'Dernière réponse',
  ofFiveH: p => `${p} des 5 h`,
  showDetails: 'Détails ▾',
  collapse: 'Réduire ▴',
  cacheWarm: s => `cache chaud · ${s}`,
  cacheCold: 'cache froid',
  workLeft: s => `Environ ${s} de travail restant`,
  firstOut: n => `à ce rythme, ${n} s’épuise en premier`,
  plenty: 'De la marge : à ce rythme, aucune limite ne s’épuise avant sa remise à zéro',
  reached: (n, s, at) => `${n} atteinte · retour dans ${s} (${at})`,
  repliesLeft: n => (n <= 1 ? 'Environ 1 réponse avant le résumé de cette conversation' : `Environ ${n} réponses avant le résumé de cette conversation`),
  compactNow: 'Compacter',
  notifyAtReset: 'Me prévenir à la remise à zéro',
  notifySet: at => `Notification à ${at}`,
  cancel: 'Annuler',
  lighterModel: 'Prendre un modèle plus léger',
  thisWeek: 'Cette semaine ▸',
  toastContext: (p, l) => `Le contexte est plein à ${p} % : encore environ ${l} tokens avant que le début de la conversation soit résumé. Bon moment pour conclure ou compacter.`,
  toastContextSoon: (p, l) => `Le contexte est plein à ${p} % : le résumé commence dans environ ${l} tokens et des détails anciens peuvent se perdre.`,
  toastContextFull: p => `Le contexte est plein à ${p} %. Ouvrez une nouvelle session ou compactez bientôt.`,
  toastLimit: (n, p, at) => `Vous avez utilisé ${p} % de ${n}. Elle repart à ${at}.`,
  toastForecast: (n, s) => `À ce rythme, ${n} sera épuisée dans environ ${s}, avant de repartir.`,
  toastReached: (n, at) => `Vous avez atteint ${n}. Retour à ${at}.`,
  toastFresh: n => `Nouveau départ : ${n} est remise à zéro.`,
  toastCache: (s, t) => `Votre cache de prompt refroidit dans ${s} s. La réponse suivante relira environ ${t} tokens.`,
  toastNotifySet: at => `Je vous enverrai une notification à ${at}.`,
  notifyTitle: 'Utilisation de Claude',
  notifyBody: n => `${n[0]!.toUpperCase()}${n.slice(1)} est remise à zéro. Vous pouvez reprendre.`,
  commandDescription: 'Affiche votre utilisation de Claude sur 7 jours',
  paneTitle: 'Cette semaine',
  paneWeekly: 'Limite hebdomadaire',
  paneValue: u => `≈ ${u} d’utilisation au tarif API sur 7 jours`,
  paneByDay: 'Part de la limite hebdo utilisée, par jour',
  paneHours: 'Quand vous travaillez (utilisation par heure)',
  paneSessions: 'Sessions les plus coûteuses',
  paneEmpty: 'Pas encore d’historique. Il se remplit au fil du travail, sur cet ordinateur seulement.',
  paneReplies: n => (n === 1 ? '1 réponse' : `${n} réponses`),
  paneLegend: 'Sur une barre, ┃ marque la part de la fenêtre écoulée et ┊ le point où le contexte est résumé.',
  paneOpened: 'Cette semaine est ouvert.',
  paneNow: (p, r) => `${p} utilisé · ${r}`,
  paneLocal: 'Conservé sur cet ordinateur seulement. Les coûts sont des estimations au tarif API, pas des factures.',
}

const de: Partial<Strings> = {
  context: 'Kontext',
  fiveHour: '5-Stunden-Limit',
  weekly: 'Wochenlimit',
  spend: 'Ausgabenlimit',
  session: 'Sitzung',
  shortWeek: 'Woche',
  the5h: 'das 5-Stunden-Limit',
  theWeek: 'das Wochenlimit',
  theSpend: 'das Ausgabenlimit',
  tokensOf: (u, w) => `${u} von ${w} Tokens`,
  untilSummary: t => `~${t} bis zur Zusammenfassung`,
  noAutoCompact: 'Auto-Zusammenfassung aus',
  left: s => `noch ${s}`,
  resets: w => `neu ${w}`,
  resetUnknown: 'Zurücksetzung unbekannt',
  underPace: 'unter Tempo',
  onPace: 'im Tempo',
  aheadPace: 'über Tempo',
  fullIn: s => `voll in ~${s}`,
  limitReached: 'Limit erreicht',
  of5h: 'von 5 h',
  apiCost: u => `API ≈ ${u}`,
  noCost: 'keine Kosten',
  lastReply: 'Letzte Antwort',
  ofFiveH: p => `${p} von 5 h`,
  showDetails: 'Details ▾',
  collapse: 'Einklappen ▴',
  cacheWarm: s => `Cache warm · ${s}`,
  cacheCold: 'Cache kalt',
  workLeft: s => `Noch etwa ${s} Arbeit`,
  firstOut: n => `bei diesem Tempo ist zuerst ${n} aufgebraucht`,
  plenty: 'Genug Luft: bei diesem Tempo ist kein Limit vor dem Zurücksetzen aufgebraucht',
  reached: (n, s, at) => `${n} erreicht · wieder da in ${s} (${at})`,
  repliesLeft: n => (n <= 1 ? 'Noch etwa 1 Antwort bis zur Zusammenfassung' : `Noch etwa ${n} Antworten bis zur Zusammenfassung`),
  compactNow: 'Jetzt kompaktieren',
  notifyAtReset: 'Beim Zurücksetzen benachrichtigen',
  notifySet: at => `Benachrichtigung um ${at}`,
  cancel: 'Abbrechen',
  lighterModel: 'Leichteres Modell nutzen',
  thisWeek: 'Diese Woche ▸',
  toastContext: (p, l) => `Der Kontext ist zu ${p} % voll, noch etwa ${l} Tokens bis ältere Teile zusammengefasst werden. Guter Moment, die Aufgabe abzuschließen oder zu kompaktieren.`,
  toastContextSoon: (p, l) => `Der Kontext ist zu ${p} % voll: in etwa ${l} Tokens beginnt die Zusammenfassung, Details von früher können verloren gehen.`,
  toastContextFull: p => `Der Kontext ist zu ${p} % voll. Starte bald eine neue Sitzung oder kompaktiere.`,
  toastLimit: (n, p, at) => `${n[0]!.toUpperCase()}${n.slice(1)} ist zu ${p} % genutzt. Es wird um ${at} zurückgesetzt.`,
  toastForecast: (n, s) => `Bei diesem Tempo ist ${n} in etwa ${s} aufgebraucht, vor dem Zurücksetzen.`,
  toastReached: (n, at) => `Du hast ${n} erreicht. Es ist um ${at} wieder da.`,
  toastFresh: n => `Neustart: ${n} wurde zurückgesetzt.`,
  toastCache: (s, t) => `Dein Prompt-Cache wird in ${s} s kalt. Die nächste Antwort liest dann etwa ${t} Tokens neu.`,
  toastNotifySet: at => `Ich sende um ${at} eine Benachrichtigung.`,
  notifyTitle: 'Claude-Nutzung',
  notifyBody: n => `${n[0]!.toUpperCase()}${n.slice(1)} wurde zurückgesetzt. Du kannst weitermachen.`,
  commandDescription: 'Zeigt deine Claude-Nutzung der letzten 7 Tage',
  paneTitle: 'Diese Woche',
  paneWeekly: 'Wochenlimit',
  paneValue: u => `≈ ${u} Nutzung zu API-Preisen in den letzten 7 Tagen`,
  paneByDay: 'Genutzter Anteil des Wochenlimits, pro Tag',
  paneHours: 'Wann du arbeitest (Nutzung pro Stunde)',
  paneSessions: 'Teuerste Sitzungen',
  paneEmpty: 'Noch kein Verlauf. Er füllt sich beim Arbeiten, nur auf diesem Computer.',
  paneReplies: n => (n === 1 ? '1 Antwort' : `${n} Antworten`),
  paneLegend: 'Auf einem Balken zeigt ┃, wie viel vom Zeitfenster vergangen ist, und ┊, wo der Kontext zusammengefasst wird.',
  paneOpened: 'Diese Woche geöffnet.',
  paneNow: (p, r) => `${p} genutzt · ${r}`,
  paneLocal: 'Nur auf diesem Computer gespeichert. Kosten sind Schätzungen zu API-Preisen, keine Rechnungen.',
}

const pt: Partial<Strings> = {
  context: 'Contexto',
  fiveHour: 'Limite de 5 horas',
  weekly: 'Limite semanal',
  spend: 'Limite de gastos',
  session: 'Sessão',
  shortWeek: 'Semana',
  the5h: 'o limite de 5 horas',
  theWeek: 'o limite semanal',
  theSpend: 'o limite de gastos',
  tokensOf: (u, w) => `${u} de ${w} tokens`,
  untilSummary: t => `~${t} até o resumo`,
  noAutoCompact: 'resumo automático desligado',
  left: s => `faltam ${s}`,
  resets: w => `renova ${w}`,
  resetUnknown: 'renovação desconhecida',
  underPace: 'abaixo do ritmo',
  onPace: 'no ritmo',
  aheadPace: 'acima do ritmo',
  fullIn: s => `cheio em ~${s}`,
  limitReached: 'limite atingido',
  of5h: 'de 5 h',
  apiCost: u => `API ≈ ${u}`,
  noCost: 'sem custo',
  lastReply: 'Última resposta',
  ofFiveH: p => `${p} de 5 h`,
  showDetails: 'Detalhes ▾',
  collapse: 'Recolher ▴',
  cacheWarm: s => `cache quente · ${s}`,
  cacheCold: 'cache frio',
  workLeft: s => `Cerca de ${s} de trabalho restante`,
  firstOut: n => `neste ritmo ${n} acaba primeiro`,
  plenty: 'Folga de sobra: neste ritmo nenhum limite acaba antes de renovar',
  reached: (n, s, at) => `${n} atingido · volta em ${s} (${at})`,
  repliesLeft: n => (n <= 1 ? 'Cerca de 1 resposta até esta conversa ser resumida' : `Cerca de ${n} respostas até esta conversa ser resumida`),
  compactNow: 'Compactar agora',
  notifyAtReset: 'Avisar quando renovar',
  notifySet: at => `Aviso às ${at}`,
  cancel: 'Cancelar',
  lighterModel: 'Usar um modelo mais leve',
  thisWeek: 'Esta semana ▸',
  toastContext: (p, l) => `O contexto está ${p}% cheio, cerca de ${l} tokens até as partes antigas serem resumidas. Bom momento para fechar a tarefa ou compactar.`,
  toastContextSoon: (p, l) => `O contexto está ${p}% cheio: o resumo começa em cerca de ${l} tokens e detalhes antigos podem se perder.`,
  toastContextFull: p => `O contexto está ${p}% cheio. Comece uma nova sessão ou compacte em breve.`,
  toastLimit: (n, p, at) => `Você usou ${p}% d${n.slice(1)}. Ele renova às ${at}.`,
  toastForecast: (n, s) => `Neste ritmo ${n} acaba em cerca de ${s}, antes de renovar.`,
  toastReached: (n, at) => `Você atingiu ${n}. Ele volta às ${at}.`,
  toastFresh: n => `Recomeço: ${n} foi renovado.`,
  toastCache: (s, t) => `Seu cache de prompt esfria em ${s} s. A próxima resposta vai reler cerca de ${t} tokens.`,
  toastNotifySet: at => `Vou enviar uma notificação às ${at}.`,
  notifyTitle: 'Uso do Claude',
  notifyBody: n => `${n[0]!.toUpperCase()}${n.slice(1)} foi renovado. Você pode continuar de onde parou.`,
  commandDescription: 'Mostra seu uso do Claude nos últimos 7 dias',
  paneTitle: 'Esta semana',
  paneWeekly: 'Limite semanal',
  paneValue: u => `≈ ${u} de uso a preços de API nos últimos 7 dias`,
  paneByDay: 'Parte do limite semanal usada, por dia',
  paneHours: 'Quando você trabalha (uso por hora)',
  paneSessions: 'Sessões mais caras',
  paneEmpty: 'Ainda sem histórico. Ele se preenche enquanto você trabalha, só neste computador.',
  paneReplies: n => (n === 1 ? '1 resposta' : `${n} respostas`),
  paneLegend: 'Numa barra, ┃ marca quanto da janela já passou e ┊ onde o contexto é resumido.',
  paneOpened: 'Esta semana aberto.',
  paneNow: (p, r) => `${p} usado · ${r}`,
  paneLocal: 'Guardado só neste computador. Custos são estimativas a preços de API, não cobranças.',
}

const ja: Partial<Strings> = {
  context: 'コンテキスト',
  fiveHour: '5時間制限',
  weekly: '週間制限',
  spend: '支出制限',
  session: 'セッション',
  shortWeek: '週間',
  the5h: '5時間制限',
  theWeek: '週間制限',
  theSpend: '支出制限',
  tokensOf: (u, w) => `${w} トークン中 ${u}`,
  untilSummary: t => `要約まで ~${t}`,
  noAutoCompact: '自動要約オフ',
  left: s => `残り ${s}`,
  resets: w => `${w} にリセット`,
  resetUnknown: 'リセット時刻不明',
  underPace: 'ペース以下',
  onPace: 'ペース通り',
  aheadPace: 'ペース超過',
  fullIn: s => `約 ${s} で上限`,
  limitReached: '上限に到達',
  of5h: '/ 5時間',
  apiCost: u => `API ≈ ${u}`,
  noCost: '費用なし',
  lastReply: '直前の応答',
  ofFiveH: p => `5時間の ${p}`,
  showDetails: '詳細 ▾',
  collapse: 'たたむ ▴',
  cacheWarm: s => `キャッシュ有効 · ${s}`,
  cacheCold: 'キャッシュ切れ',
  workLeft: s => `あと約 ${s} 作業できます`,
  firstOut: n => `このペースだと${n}が先に尽きます`,
  plenty: '余裕あり: このペースならリセット前にどの制限も尽きません',
  reached: (n, s, at) => `${n}に到達 · ${s}後に回復 (${at})`,
  repliesLeft: n => `この会話が要約されるまで約 ${n} 回の応答`,
  compactNow: '今すぐ圧縮',
  notifyAtReset: 'リセット時に通知',
  notifySet: at => `${at} に通知します`,
  cancel: 'キャンセル',
  lighterModel: '軽いモデルに切り替え',
  thisWeek: '今週 ▸',
  toastContext: (p, l) => `コンテキストが ${p}% に達しました。あと約 ${l} トークンで会話の古い部分が要約されます。タスクを区切るか圧縮するのに良いタイミングです。`,
  toastContextSoon: (p, l) => `コンテキストが ${p}% です。約 ${l} トークンで要約が始まり、以前の細部が失われることがあります。`,
  toastContextFull: p => `コンテキストが ${p}% です。新しいセッションを始めるか、早めに圧縮してください。`,
  toastLimit: (n, p, at) => `${n}の ${p}% を使いました。${at} にリセットされます。`,
  toastForecast: (n, s) => `このペースだと${n}は約 ${s} でリセット前に尽きます。`,
  toastReached: (n, at) => `${n}に到達しました。${at} に回復します。`,
  toastFresh: n => `${n}がリセットされました。`,
  toastCache: (s, t) => `プロンプトキャッシュは ${s} 秒後に切れます。次の応答では約 ${t} トークンを読み直します。`,
  toastNotifySet: at => `${at} に通知を送ります。`,
  notifyTitle: 'Claude の使用量',
  notifyBody: n => `${n}がリセットされました。続きから作業できます。`,
  commandDescription: '過去7日間の Claude の使用量を表示',
  paneTitle: '今週',
  paneWeekly: '週間制限',
  paneValue: u => `過去7日間で API 料金換算 ≈ ${u}`,
  paneByDay: '日別の週間制限の使用率',
  paneHours: '作業時間帯（時間別の使用量）',
  paneSessions: '費用の大きいセッション',
  paneEmpty: 'まだ履歴がありません。作業するとこのコンピューター上にだけ記録されます。',
  paneReplies: n => `${n} 回の応答`,
  paneLegend: 'バーの ┃ は期間の経過分、┊ はコンテキストが要約される位置です。',
  paneOpened: '今週を開きました。',
  paneNow: (p, r) => `${p} 使用 · ${r}`,
  paneLocal: 'このコンピューターにのみ保存。費用は API 料金での見積もりで、請求額ではありません。',
}

const zh: Partial<Strings> = {
  context: '上下文',
  fiveHour: '5 小时限额',
  weekly: '每周限额',
  spend: '支出限额',
  session: '会话',
  shortWeek: '每周',
  the5h: '5 小时限额',
  theWeek: '每周限额',
  theSpend: '支出限额',
  tokensOf: (u, w) => `${u} / ${w} tokens`,
  untilSummary: t => `距摘要 ~${t}`,
  noAutoCompact: '自动摘要已关闭',
  left: s => `剩余 ${s}`,
  resets: w => `${w} 重置`,
  resetUnknown: '重置时间未知',
  underPace: '低于进度',
  onPace: '符合进度',
  aheadPace: '超出进度',
  fullIn: s => `约 ${s} 后用完`,
  limitReached: '已达上限',
  of5h: '占 5 小时',
  apiCost: u => `API ≈ ${u}`,
  noCost: '无费用数据',
  lastReply: '上一条回复',
  ofFiveH: p => `占 5 小时 ${p}`,
  showDetails: '详情 ▾',
  collapse: '收起 ▴',
  cacheWarm: s => `缓存有效 · ${s}`,
  cacheCold: '缓存已失效',
  workLeft: s => `大约还能工作 ${s}`,
  firstOut: n => `按此速度${n}会先用完`,
  plenty: '余量充足：按此速度，任何限额都不会在重置前用完',
  reached: (n, s, at) => `${n}已用完 · ${s}后恢复（${at}）`,
  repliesLeft: n => `大约还有 ${n} 条回复后此对话会被摘要`,
  compactNow: '立即压缩',
  notifyAtReset: '重置时通知我',
  notifySet: at => `将在 ${at} 通知你`,
  cancel: '取消',
  lighterModel: '换用更轻的模型',
  thisWeek: '本周 ▸',
  toastContext: (p, l) => `上下文已用 ${p}%，再过约 ${l} tokens 较早的对话内容会被摘要。现在适合收尾或压缩。`,
  toastContextSoon: (p, l) => `上下文已用 ${p}%：约 ${l} tokens 后开始摘要，较早的细节可能丢失。`,
  toastContextFull: p => `上下文已用 ${p}%。请尽快开启新会话或压缩。`,
  toastLimit: (n, p, at) => `你已用掉${n}的 ${p}%，将在 ${at} 重置。`,
  toastForecast: (n, s) => `按此速度，${n}约 ${s} 后会在重置前用完。`,
  toastReached: (n, at) => `你已用完${n}，将在 ${at} 恢复。`,
  toastFresh: n => `${n}已重置。`,
  toastCache: (s, t) => `你的提示缓存将在 ${s} 秒后失效，之后的下一条回复将重新读取约 ${t} tokens。`,
  toastNotifySet: at => `我会在 ${at} 发送通知。`,
  notifyTitle: 'Claude 用量',
  notifyBody: n => `${n}已重置，可以继续工作了。`,
  commandDescription: '查看过去 7 天的 Claude 用量',
  paneTitle: '本周',
  paneWeekly: '每周限额',
  paneValue: u => `过去 7 天按 API 价格约合 ${u}`,
  paneByDay: '每日消耗的每周限额比例',
  paneHours: '工作时段（按小时用量）',
  paneSessions: '费用最高的会话',
  paneEmpty: '还没有历史记录。工作时会在这台电脑上逐步记录。',
  paneReplies: n => `${n} 条回复`,
  paneLegend: '条形中的 ┃ 表示时间窗口已过的部分，┊ 表示上下文将被总结的位置。',
  paneOpened: '已打开本周。',
  paneNow: (p, r) => `已用 ${p} · ${r}`,
  paneLocal: '仅保存在这台电脑上。费用为按 API 价格的估算，并非账单。',
}

export const LANGUAGES: Record<string, Partial<Strings>> = { en, es, fr, de, pt, ja, zh }

/** The language code to use for a setting of `auto` or a code, given the environment's locale. */
export const pickLanguage = (setting: string, envLocale: string | undefined): string => {
  const want = setting && setting !== 'auto' ? setting : (envLocale ?? 'en')
  const code = want.toLowerCase().replace('_', '-').split(/[-.@]/)[0] ?? 'en'
  return code in LANGUAGES ? code : 'en'
}

export const stringsFor = (code: string): Strings => ({ ...en, ...(LANGUAGES[code] ?? {}) })

/** The BCP 47 tag dates and numbers are written with. */
export const localeTag = (code: string, envLocale: string | undefined): string => {
  const env = envLocale?.split('.')[0]?.replace('_', '-')
  if (env && env !== 'C' && env !== 'POSIX' && env.toLowerCase().startsWith(code)) return env
  return { en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', ja: 'ja-JP', zh: 'zh-CN' }[code] ?? 'en-US'
}
