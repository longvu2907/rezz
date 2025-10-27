'use server';

import { GLOBAL_STRATEGY_NAME } from '@/constants';
import { db } from '@/db/drizzle';
import {
  baseCashflow,
  combinedPerSchemeProbabilities,
  fundNames,
  periodStats,
  portfolioFunds,
  probabilities,
  ruleCashflow,
  userPortfolios,
} from '@/db/schema';
import { stackServerApp } from '@/stack/server';
import {
  and,
  asc,
  desc,
  eq,
  gte,
  lte,
  inArray,
  not,
  isNotNull,
} from 'drizzle-orm';

// Simple in-memory cache for server actions to reduce DB pressure for
// frequently repeated batch queries. Keys are deterministic strings; values
// are cached for `DEFAULT_TTL_MS` milliseconds.
const DEFAULT_TTL_MS = 30_000; // 30s
const _cache = new Map<string, { expires: number; value: any }>();

async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>) {
  const now = Date.now();
  const existing = _cache.get(key);
  if (existing && existing.expires > now) return existing.value as T;

  const value = await fn();
  _cache.set(key, { expires: now + ttlMs, value });
  return value;
}

export const getFundNames = async () => {
  const data = await db.select().from(fundNames).orderBy(fundNames.name);
  return data;
};

export async function getLatestPCheap(scheme: string) {
  const data = await db
    .select()
    .from(probabilities)
    .where(
      and(
        eq(probabilities.fundName, scheme),
        eq(probabilities.strategyName, GLOBAL_STRATEGY_NAME),
      ),
    )
    .limit(1)
    .orderBy(desc(probabilities.date));

  return data?.[0] ?? null;
}

// NEW: Batch fetch latest pCheap for multiple schemes at once
export async function getBatchLatestPCheap(schemes: string[]) {
  if (schemes.length === 0) return [];
  const sorted = [...schemes].slice().sort();
  const key = `latest_pcheap:${GLOBAL_STRATEGY_NAME}:${sorted.join('|')}`;

  return cached(key, DEFAULT_TTL_MS, async () => {
    const data = await db
      .select()
      .from(probabilities)
      .where(
        and(
          inArray(probabilities.fundName, schemes),
          eq(probabilities.strategyName, GLOBAL_STRATEGY_NAME),
        ),
      )
      .orderBy(desc(probabilities.date));

    // Get only the latest for each scheme (DB ordering helps but we dedupe client-side)
    const latestByScheme = new Map<string, any>();
    for (const row of data) {
      if (!latestByScheme.has(row.fundName)) {
        latestByScheme.set(row.fundName, row);
      }
    }

    return Array.from(latestByScheme.values());
  });
}

export async function getPeriodStats(
  scheme: string,
  startISO: string,
  endISO: string,
  duration: string,
) {
  const data = await db
    .select()
    .from(periodStats)
    .where(
      and(
        eq(periodStats.fundName, scheme),
        lte(periodStats.startDate, startISO),
        gte(periodStats.endDate, endISO),
        eq(periodStats.duration, duration),
      ),
    )
    .limit(1);
  return data?.[0] ?? null;
}

// NEW: Batch fetch period stats for multiple schemes
export async function getBatchPeriodStats(
  schemes: string[],
  startISO: string,
  endISO: string,
  duration: string,
) {
  if (schemes.length === 0) return [];
  const sorted = [...schemes].slice().sort();
  const key = `period_stats:${duration}:${startISO}:${endISO}:${sorted.join(
    '|',
  )}`;

  return cached(key, DEFAULT_TTL_MS, async () => {
    const data = await db
      .select()
      .from(periodStats)
      .where(
        and(
          inArray(periodStats.fundName, schemes),
          lte(periodStats.startDate, startISO),
          gte(periodStats.endDate, endISO),
          eq(periodStats.duration, duration),
        ),
      );

    // Return only first match per scheme
    const statsByScheme = new Map<string, any>();
    for (const row of data) {
      if (!statsByScheme.has(row.fundName)) {
        statsByScheme.set(row.fundName, row);
      }
    }

    return Array.from(statsByScheme.values());
  });
}

// NEW: Batch fetch combined probabilities for multiple schemes
export async function getBatchCombinedPerSchemeProbabilities(
  schemes: string[],
  duration: string,
) {
  if (schemes.length === 0) return [];
  const sorted = [...schemes].slice().sort();
  const key = `combined_probs:${duration}:${sorted.join('|')}`;

  return cached(key, DEFAULT_TTL_MS, async () => {
    const data = await db
      .select()
      .from(combinedPerSchemeProbabilities)
      .where(
        and(
          inArray(combinedPerSchemeProbabilities.fundName, schemes),
          eq(combinedPerSchemeProbabilities.duration, duration),
        ),
      );

    return data;
  });
}

// NEW: Single optimized call to fetch all fund card data
export async function getBatchFundCardData(
  schemes: string[],
  startISO: string,
  endISO: string,
  duration: string,
) {
  if (schemes.length === 0) return [];

  // Fetch all data in parallel with a single batch query each
  const [periodStatsData, pCheapData, probabilitiesData] = await Promise.all([
    getBatchPeriodStats(schemes, startISO, endISO, duration),
    getBatchLatestPCheap(schemes),
    getBatchCombinedPerSchemeProbabilities(schemes, duration),
  ]);

  // Create lookup maps for O(1) access
  const statsMap = new Map(periodStatsData.map(s => [s.fundName, s]));
  const pCheapMap = new Map(pCheapData.map(p => [p.fundName, p]));
  const probMap = new Map(probabilitiesData.map(p => [p.fundName, p]));

  // Combine results
  return schemes.map(scheme => ({
    fundName: scheme,
    stats: statsMap.get(scheme) ?? null,
    pCheap: pCheapMap.get(scheme)?.pCheap ?? 0.5,
    pCheapDate: pCheapMap.get(scheme)?.date ?? '',
    winRate: probMap.get(scheme)?.winRate ?? 0,
  }));
}

export async function getBaseEvents(
  scheme: string,
  startISO: string,
  endISO: string,
) {
  const data = await db
    .select()
    .from(baseCashflow)
    .where(
      and(
        eq(baseCashflow.fundName, scheme),
        gte(baseCashflow.date, startISO),
        lte(baseCashflow.date, endISO),
      ),
    )
    .orderBy(asc(baseCashflow.date));

  return data;
}

export async function getRuleEvents(
  scheme: string,
  startISO: string,
  endISO: string,
  strategyName = GLOBAL_STRATEGY_NAME,
) {
  const data = await db
    .select()
    .from(ruleCashflow)
    .where(
      and(
        eq(ruleCashflow.fundName, scheme),
        eq(ruleCashflow.strategyName, strategyName),
        gte(ruleCashflow.date, startISO),
        lte(ruleCashflow.date, endISO),
      ),
    )
    .orderBy(asc(ruleCashflow.date));

  return data;
}

export async function getPCheapEvents(
  scheme: string,
  startISO: string,
  endISO: string,
  strategyName = GLOBAL_STRATEGY_NAME,
) {
  const data = await db
    .select()
    .from(probabilities)
    .where(
      and(
        eq(probabilities.fundName, scheme),
        eq(probabilities.strategyName, strategyName),
        gte(probabilities.date, startISO),
        lte(probabilities.date, endISO),
      ),
    )
    .orderBy(asc(probabilities.date));

  return data;
}

export async function getUserPortfolios() {
  const user = await stackServerApp.getUser();
  if (!user) throw new Error('User not authenticated');

  const data = await db.query.userPortfolios.findMany({
    where: (userPortfolio, { eq }) => eq(userPortfolio.userId, user.id),
    orderBy: (userPortfolio, { asc }) => [asc(userPortfolio.createdAt)],
    with: {
      funds: true,
    },
  });

  return data;
}

export async function addFundToPortfolio(
  portfolioId: string,
  fundName: string,
  weight = 1,
) {
  const data = await db
    .insert(portfolioFunds)
    .values({
      portfolioId,
      fundName,
      weight: weight,
    })
    .returning();

  return data?.[0] ?? null;
}

export async function createPortfolioWithSchemes(
  name: string,
  schemes: string[],
) {
  const user = await stackServerApp.getUser();
  if (!user) throw new Error('User not authenticated');

  const [newPortfolio] = await db
    .insert(userPortfolios)
    .values({
      userId: user.id,
      name,
    })
    .returning();

  if (newPortfolio && newPortfolio.id) {
    const insertValues = schemes.map(scheme => ({
      portfolioId: newPortfolio.id,
      fundName: scheme,
      weight: 1 / schemes.length,
    }));

    await db.insert(portfolioFunds).values(insertValues);
  }

  return newPortfolio;
}

export async function renamePortfolio(portfolioId: string, newName: string) {
  const user = await stackServerApp.getUser();
  if (!user) throw new Error('User not authenticated');

  const [updatedPortfolio] = await db
    .update(userPortfolios)
    .set({ name: newName })
    .where(
      and(
        eq(userPortfolios.id, portfolioId),
        eq(userPortfolios.userId, user.id),
      ),
    )
    .returning();

  return updatedPortfolio;
}

export async function updatePortfolioFunds(
  portfolioId: string,
  schemes: string[],
) {
  const user = await stackServerApp.getUser();
  if (!user) throw new Error('User not authenticated');

  const portfolio = await db.query.userPortfolios.findFirst({
    where: (userPortfolio, { eq, and }) =>
      and(eq(userPortfolio.id, portfolioId), eq(userPortfolio.userId, user.id)),
  });

  if (!portfolio) throw new Error('Portfolio not found or access denied');

  await db
    .delete(portfolioFunds)
    .where(eq(portfolioFunds.portfolioId, portfolioId));

  if (schemes.length > 0) {
    const insertValues = schemes.map(scheme => ({
      portfolioId,
      fundName: scheme,
      weight: 1 / schemes.length,
    }));

    await db.insert(portfolioFunds).values(insertValues);
  }

  return portfolio;
}

export async function getLatestPeriodStatsEndDate() {
  const data = await db
    .select({ endDate: periodStats.endDate })
    .from(periodStats)
    .where(isNotNull(periodStats.endDate))
    .orderBy(desc(periodStats.endDate))
    .limit(1);

  return data?.[0]?.endDate ?? null;
}
