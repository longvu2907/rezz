'use server';

import { db } from '@/db/drizzle';
import {
  baseCashflow,
  combinedPerSchemeProbabilities,
  fundNames,
  graphPeriodStats,
  periodStats,
  portfolioFunds,
  probabilities,
  ruleCashflow,
  userPortfolios,
} from '@/db/schema';
import { stackServerApp } from '@/stack/server';
import { and, asc, desc, eq, gte, lte, or } from 'drizzle-orm';

const GLOBAL_STRATEGY_NAME = 'strategy0';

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

export async function getPeriodStats(
  scheme: string,
  startISO: string,
  endISO: string,
  periodWindow: number,
) {
  const data = await db
    .select()
    .from(periodStats)
    .where(
      and(
        eq(periodStats.fundName, scheme),
        eq(periodStats.strategyName, GLOBAL_STRATEGY_NAME),
        lte(periodStats.startDate, startISO),
        gte(periodStats.endDate, endISO),
        eq(periodStats.periodWindow, periodWindow),
      ),
    )
    .limit(1)
    .$withCache();

  return data?.[0] ?? null;
}

export async function getGraphPeriodStats(
  scheme: string,
  startISO: string,
  endISO: string,
  duration: string,
) {
  const data = await db
    .select()
    .from(graphPeriodStats)
    .where(
      and(
        eq(graphPeriodStats.fundName, scheme),
        lte(graphPeriodStats.startDate, startISO),
        gte(graphPeriodStats.endDate, endISO),
        eq(graphPeriodStats.duration, duration),
      ),
    )
    .limit(1)
    .$withCache();

  return data?.[0] ?? null;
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

export async function getPortfolioFunds(portfolioId: string) {
  const data = await db
    .select()
    .from(portfolioFunds)
    .where(eq(portfolioFunds.portfolioId, portfolioId))
    .orderBy(asc(portfolioFunds.fundName));

  return data;
}

export async function removeFundFromPortfolio(
  portfolioId: string,
  fundName: string,
) {
  const data = await db
    .delete(portfolioFunds)
    .where(
      and(
        eq(portfolioFunds.portfolioId, portfolioId),
        eq(portfolioFunds.fundName, fundName),
      ),
    )
    .returning();

  return data?.[0] ?? null;
}

export async function createPortfolioWithSchemes(
  name: string,
  schemes: string[],
) {
  const user = await stackServerApp.getUser();
  if (!user) throw new Error('User not authenticated');

  // Create the portfolio first
  const [newPortfolio] = await db
    .insert(userPortfolios)
    .values({
      userId: user.id,
      name,
    })
    .returning();

  if (newPortfolio && newPortfolio.id) {
    // Then add the funds to the portfolio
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

  // First, verify the portfolio belongs to the user
  const portfolio = await db.query.userPortfolios.findFirst({
    where: (userPortfolio, { eq, and }) =>
      and(eq(userPortfolio.id, portfolioId), eq(userPortfolio.userId, user.id)),
  });

  if (!portfolio) throw new Error('Portfolio not found or access denied');

  // Remove existing funds
  await db
    .delete(portfolioFunds)
    .where(eq(portfolioFunds.portfolioId, portfolioId));

  // Add new funds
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

export async function getCombinedPerSchemeProbabilities(
  scheme: string,
  duration: string,
) {
  const data = await db
    .select()
    .from(combinedPerSchemeProbabilities)
    .where(
      and(
        eq(combinedPerSchemeProbabilities.fundName, scheme),
        eq(combinedPerSchemeProbabilities.duration, duration),
      ),
    )
    .limit(1);

  return data?.[0] ?? null;
}
