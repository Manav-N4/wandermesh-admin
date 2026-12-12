import type { Lead } from '../types/lead';

/**
 * The website's invite form saves the screening answers in dedicated
 * columns AND appends a readable block to `why_join`:
 *
 *   <their own text>
 *
 *   Screening answers
 *   Price (INR 59,999, without flights): Yes
 *   Dates (Jan 23 – Jan 30): Need details
 *   Travelled solo before: No
 *   Confirm if approved: Within 3 days
 *   Excited most by: All of the above
 *
 * Columns win; the text block is the fallback for rows saved before the
 * migration was run. The block is stripped from the displayed "Why Join?".
 */

export interface ScreeningAnswers {
  price_ok: string | null;
  dates_ok: string | null;
  solo_before: string | null;
  confirm_timeline: string | null;
  excites_most: string | null;
}

export interface Screening {
  answers: ScreeningAnswers;
  priceQuote: string | null;
  datesQuote: string | null;
  whyText: string;
  hasScreening: boolean;
}

export const CONFIRM_TIMELINES = ['Immediately', 'Within 3 days', 'Within 7 days', 'Still exploring'] as const;

const HEADER = 'Screening answers';

const clean = (v: string | null | undefined): string | null => {
  const t = typeof v === 'string' ? v.trim() : '';
  return t ? t : null;
};

function parseBlock(block: string) {
  const parsed: Partial<ScreeningAnswers> = {};
  let priceQuote: string | null = null;
  let datesQuote: string | null = null;

  for (const raw of block.split('\n')) {
    const line = raw.trim();
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^Price \((.*)\):\s*(.+)$/))) {
      priceQuote = clean(m[1].replace(/,\s*without flights$/i, ''));
      parsed.price_ok = clean(m[2]);
    } else if ((m = line.match(/^Dates \((.*)\):\s*(.+)$/))) {
      datesQuote = clean(m[1]);
      parsed.dates_ok = clean(m[2]);
    } else if ((m = line.match(/^Travelled solo before:\s*(.+)$/))) {
      parsed.solo_before = clean(m[1]);
    } else if ((m = line.match(/^Confirm if approved:\s*(.+)$/))) {
      parsed.confirm_timeline = clean(m[1]);
    } else if ((m = line.match(/^Excited most by:\s*(.+)$/))) {
      parsed.excites_most = clean(m[1]);
    }
  }
  return { parsed, priceQuote, datesQuote };
}

export function getScreening(lead: Lead): Screening {
  const why = lead.why_join || '';
  const idx = why.search(new RegExp(`(^|\\n)${HEADER}\\s*\\n`));

  let whyText = why;
  let parsed: Partial<ScreeningAnswers> = {};
  let priceQuote: string | null = null;
  let datesQuote: string | null = null;

  if (idx !== -1) {
    whyText = why.slice(0, idx).trim();
    ({ parsed, priceQuote, datesQuote } = parseBlock(why.slice(idx)));
  }

  const answers: ScreeningAnswers = {
    price_ok: clean(lead.price_ok) ?? parsed.price_ok ?? null,
    dates_ok: clean(lead.dates_ok) ?? parsed.dates_ok ?? null,
    solo_before: clean(lead.solo_before) ?? parsed.solo_before ?? null,
    confirm_timeline: clean(lead.confirm_timeline) ?? parsed.confirm_timeline ?? null,
    excites_most: clean(lead.excites_most) ?? parsed.excites_most ?? null,
  };

  return {
    answers,
    priceQuote,
    datesQuote,
    whyText,
    hasScreening: Object.values(answers).some(Boolean),
  };
}

/** Ready to confirm right away and not put off by the price. */
export const isHotLead = (s: Screening) =>
  s.answers.confirm_timeline === 'Immediately' && s.answers.price_ok !== 'No';
