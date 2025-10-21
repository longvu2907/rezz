#!/usr/bin/env bun
import { GLOBAL_STRATEGY_NAME } from '@/constants';
import fs from 'fs/promises';
import path from 'path';
import { db } from '../src/db/drizzle';

type Row = Record<string, string>;

function parseCSV(content: string): Row[] {
  const lines = content.split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];
  const header = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const parts = line.split(',');
    const row: Row = {};
    for (let i = 0; i < header.length; i++) {
      row[header[i]] = (parts[i] || '').trim();
    }
    return row;
  });
}

async function main() {
  const dry = process.argv.includes('--dry');
  const dataDir = path.join(process.cwd(), 'data');

  const periodFile = path.join(dataDir, 'period_stats.csv');
  const probFile = path.join(dataDir, 'prediction_probabilities.csv');
  const cashflowsDir = path.join(dataDir, 'cashflows');
  const winRateDir = path.join(dataDir, 'win_rate');

  // helper to escape SQL strings
  function esc(s: string | null | undefined) {
    if (s === null || s === undefined) return 'NULL';
    const t = String(s).trim();
    if (t === '') return 'NULL';
    return `'${t.replace(/'/g, "''")}'`;
  }

  // helper to format numeric or NULL
  function num(v: string | null | undefined) {
    if (v === null || v === undefined) return 'NULL';
    const n = Number(v);
    if (Number.isFinite(n)) return String(n);
    return 'NULL';
  }

  // Delete all existing rows from the target tables and then insert new data
  const deleteStmts = [
    `DELETE FROM ui_probabilities;`,
    `DELETE FROM ui_rule_cashflows;`,
    `DELETE FROM ui_base_cashflows;`,
    `DELETE FROM combined_per_scheme_probabilities;`,
    `DELETE FROM period_stats;`,
  ];

  if (dry) {
    console.log('DRY SQL (deletes):');
    for (const s of deleteStmts) console.log(s);
  } else {
    // execute statements one by one because the Neon HTTP driver doesn't accept multiple commands in one prepared statement
    for (const s of deleteStmts) {
      try {
        await (db as any).execute(s);
      } catch (err) {
        console.error('Error executing delete stmt', s, err);
        throw err;
      }
    }
  }

  // Insert period_stats
  if (await fileExists(periodFile)) {
    const content = await fs.readFile(periodFile, 'utf8');
    const rows = parseCSV(content);
    console.log(`Preparing ${rows.length} period_stats rows`);
    if (rows.length > 0) {
      const cols = [
        'scheme',
        'duration',
        'start_date',
        'end_date',
        'base_xirr',
        'rule_xirr',
        'excess_xirr',
        'base_capital',
        'rule_capital',
        'base_redemption_value',
        'rule_redemption_value',
        'excess_redemption_value',
        'excess_xirr_efficiency',
        'base_avg_nav',
        'rule_avg_nav',
        'excess_nav',
        'reason',
      ];
      const values = rows
        .map(r => {
          const fundName = r['scheme'] || r['fundName'] || r['fund_name'] || '';
          const duration = r['duration'] || r['period'] || null;
          const start = r['start_date'] || r['startDate'] || r['start'] || null;
          const end = r['end_date'] || r['endDate'] || r['end'] || null;
          return `(${esc(fundName)}, ${esc(duration)}, ${esc(start)}, ${esc(
            end,
          )}, ${num(r['base_xirr'] || r['baseXIRR'])}, ${num(
            r['rule_xirr'] || r['smartXIRR'],
          )}, ${num(r['excess_xirr'])}, ${num(r['base_capital'])}, ${num(
            r['rule_capital'],
          )}, ${num(r['base_redemption_value'])}, ${num(
            r['rule_redemption_value'],
          )}, ${num(r['excess_redemption_value'])}, ${num(
            r['excess_xirr_efficiency'],
          )}, ${num(r['base_avg_nav'])}, ${num(r['rule_avg_nav'])}, ${num(
            r['excess_nav'],
          )}, ${esc(r['reason'])})`;
        })
        .join(',\n');

      const insertSql = `INSERT INTO period_stats (${cols.join(
        ',',
      )}) VALUES\n${values};`;
      if (dry) console.log('DRY SQL (period_stats):\n', insertSql);
      else await (db as any).execute(insertSql);
    }
  }

  // Insert probabilities
  if (await fileExists(probFile)) {
    const content = await fs.readFile(probFile, 'utf8');
    const rows = parseCSV(content);
    console.log(`Preparing ${rows.length} probability rows`);
    if (rows.length > 0) {
      const cols = ['scheme', 'strategy_name', 'dt', 'p_cheap'];
      const values = rows
        .map(r => {
          const fundName =
            r['scheme'] ||
            r['scheme_code'] ||
            r['fundName'] ||
            r['fund_name'] ||
            '';
          const strategy =
            r['strategy_name'] || r['strategy'] || GLOBAL_STRATEGY_NAME;
          const dt =
            r['dt'] ||
            r['date'] ||
            r['timestamp'] ||
            new Date().toISOString().slice(0, 10);
          const pCheap = r['p_cheap'] || r['pCheap'] || r['pcheap'] || '0';
          return `(${esc(fundName)}, ${esc(strategy)}, ${esc(dt)}, ${num(
            pCheap,
          )})`;
        })
        .join(',\n');
      const insertSql = `INSERT INTO ui_probabilities (${cols.join(
        ',',
      )}) VALUES\n${values};`;
      if (dry) console.log('DRY SQL (probabilities):\n', insertSql);
      else await (db as any).execute(insertSql);
    }
  }

  // Insert cashflows (iterate fund folders)
  if (await dirExists(cashflowsDir)) {
    const fundDirs = await fs.readdir(cashflowsDir, { withFileTypes: true });
    const baseRows: string[] = [];
    const ruleRows: string[] = [];
    for (const d of fundDirs) {
      if (!d.isDirectory()) continue;
      const fundName = d.name;
      const fundPath = path.join(cashflowsDir, d.name);
      const files = await fs.readdir(fundPath);
      for (const f of files) {
        if (!f.endsWith('.csv')) continue;
        const filePath = path.join(fundPath, f);
        const rows = parseCSV(await fs.readFile(filePath, 'utf8'));
        const isRule =
          f.toLowerCase().includes('rule') ||
          f.toLowerCase().includes('model') ||
          f.toLowerCase().includes('strategy');
        for (const r of rows) {
          const date = r['date'] || r['dt'] || r['day'] || null;
          const nav = r['nav'] || r['price'] || r['value'] || null;
          const cashflow =
            r['cashflow'] || r['cash_flow'] || r['amount'] || r['cf'] || null;
          if (isRule) {
            ruleRows.push(
              `(${esc(fundName)}, ${esc(GLOBAL_STRATEGY_NAME)}, ${esc(
                date,
              )}, ${num(nav)}, ${num(cashflow)})`,
            );
          } else {
            baseRows.push(
              `(${esc(fundName)}, ${esc(date)}, ${num(nav)}, ${num(cashflow)})`,
            );
          }
        }
      }
    }

    if (baseRows.length > 0) {
      const insertSql = `INSERT INTO ui_base_cashflows (scheme, dt, nav, cashflow) VALUES\n${baseRows.join(
        ',\n',
      )};`;
      if (dry) console.log('DRY SQL (base cashflows):\n', insertSql);
      else await (db as any).execute(insertSql);
    }
    if (ruleRows.length > 0) {
      const insertSql = `INSERT INTO ui_rule_cashflows (scheme, strategy_name, dt, nav, cashflow) VALUES\n${ruleRows.join(
        ',\n',
      )};`;
      if (dry) console.log('DRY SQL (rule cashflows):\n', insertSql);
      else await (db as any).execute(insertSql);
    }
  }

  // Insert win_rates
  if (await dirExists(winRateDir)) {
    const files = await fs.readdir(winRateDir);
    const rowsSql: string[] = [];
    for (const f of files) {
      if (!f.endsWith('.csv')) continue;
      const content = await fs.readFile(path.join(winRateDir, f), 'utf8');
      const rows = parseCSV(content);
      // duration extraction
      const m = f.match(/excess_xirr_(\d+)([my])_probabilities\.csv/i);
      const duration = m
        ? `${Number(m[1])}${m[2]}`
        : f.replace(/[^a-z0-9_]/gi, '_');
      for (const r of rows) {
        const fundName =
          r['scheme'] || r['fundName'] || r['fund_name'] || r['name'] || '';
        const winRate =
          r['win_rate'] || r['winRate'] || r['probability'] || r['prob'] || '0';
        rowsSql.push(`(${esc(fundName)}, ${num(winRate)}, ${esc(duration)})`);
      }
    }
    if (rowsSql.length > 0) {
      const insertSql = `INSERT INTO combined_per_scheme_probabilities (scheme, win_rate, duration) VALUES\n${rowsSql.join(
        ',\n',
      )};`;
      if (dry) console.log('DRY SQL (win_rates):\n', insertSql);
      else await (db as any).execute(insertSql);
    }
  }

  console.log('Done');
}

async function fileExists(p: string) {
  try {
    const st = await fs.stat(p);
    return st.isFile();
  } catch (e) {
    return false;
  }
}

async function dirExists(p: string) {
  try {
    const st = await fs.stat(p);
    return st.isDirectory();
  } catch (e) {
    return false;
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
