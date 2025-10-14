import { InferSelectModel, relations } from 'drizzle-orm';
import {
  date,
  integer,
  numeric,
  pgTable,
  real,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

export const fundNames = pgTable('ui_fund_names', {
  name: text('name').primaryKey(),
});
export type FundName = InferSelectModel<typeof fundNames> & {
  displayName: string;
};

export const periodStats = pgTable('ui_period_stats', {
  fundName: text('scheme').primaryKey(),
  strategyName: text('strategy_name').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  baseXIRR: real('base_xirr'),
  smartXIRR: real('smart_xirr'),
  baseCapital: real('base_capital'),
  smartCapital: real('smart_capital'),
  avgBaseNav: real('avg_base_nav'),
  avgSmartNav: real('avg_smart_nav'),
  excessXIRR: real('excess_xirr'),
  periodWindow: integer('period_window'),
});
export type PeriodStat = InferSelectModel<typeof periodStats>;

export const probabilities = pgTable('ui_probabilities', {
  fundName: text('scheme').primaryKey(),
  strategyName: text('strategy_name').notNull(),
  date: date('dt').notNull(),
  pCheap: real('p_cheap').notNull(),
});
export type Probability = InferSelectModel<typeof probabilities>;

export const ruleCashflow = pgTable('ui_rule_cashflows', {
  fundName: text('scheme').primaryKey(),
  strategyName: text('strategy_name'),
  date: date('dt').notNull(),
  nav: integer('nav'),
  cashflow: integer('cashflow').notNull(),
});
export type RuleCashflow = InferSelectModel<typeof ruleCashflow>;

export const userPortfolios = pgTable('user_portfolios', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  createdAt: date('created_at').defaultNow(),
});
export type UserPortfolio = InferSelectModel<typeof userPortfolios> & {
  funds?: PortfolioFund[];
};

export const portfolioFunds = pgTable('portfolio_funds', {
  portfolioId: uuid('portfolio_id')
    .notNull()
    .references(() => userPortfolios.id, { onDelete: 'cascade' })
    .primaryKey(),
  fundName: text('fund_name').notNull().primaryKey(),
  weight: real('weight').notNull(),
});
export type PortfolioFund = InferSelectModel<typeof portfolioFunds>;

export const portfolioRelationship = relations(userPortfolios, ({ many }) => ({
  funds: many(portfolioFunds),
}));

export const portfolioFundsRelationship = relations(
  portfolioFunds,
  ({ one }) => ({
    portfolio: one(userPortfolios, {
      fields: [portfolioFunds.portfolioId],
      references: [userPortfolios.id],
    }),
  }),
);

export const baseCashflow = pgTable('ui_base_cashflows', {
  fundName: text('scheme').primaryKey(),
  date: date('dt').notNull(),
  nav: integer('nav'),
  cashflow: integer('cashflow').notNull(),
});
export type BaseCashflow = InferSelectModel<typeof baseCashflow>;

export const combinedPerSchemeProbabilities = pgTable(
  'combined_per_scheme_probabilities',
  {
    fundName: text('scheme').primaryKey(),
    winRate: real('win_rate').notNull(),
    duration: text('duration').notNull(),
  },
);
export type CombinedPerSchemeProbability = InferSelectModel<
  typeof combinedPerSchemeProbabilities
>;
