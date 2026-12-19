// Experimental: asks Claude Code for /usage through the Agent SDK and saves the plan's limit rows to plan.json,
// so the relay's meter can show per-model weekly limits (seven_day_<model>). Uses the account this machine is
// already logged in with; reads no key files. If nothing comes back, the old file is left as it was.
// Output: first argument, else $RELAY_PLAN_FILE, else ~/.claude/usage/plan.json
import { query } from '@anthropic-ai/claude-agent-sdk';
import { writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname } from 'node:path';

const out = process.argv[2] || process.env.RELAY_PLAN_FILE || homedir() + '/.claude/usage/plan.json';
mkdirSync(dirname(out), { recursive: true });
let rl = null;
const timer = setTimeout(() => process.exit(2), 90000);
try {
  for await (const m of query({ prompt: '/usage', options: { cwd: tmpdir(), settingSources: [], maxTurns: 1, allowedTools: [] } })) {
    if (m.usage_report && m.usage_report.rate_limits) rl = m.usage_report.rate_limits;
  }
} catch (e) { console.error(new Date().toISOString(), 'ERR', String(e).slice(0, 200)); }
clearTimeout(timer);
if (!rl || !Array.isArray(rl.limits)) { console.error(new Date().toISOString(), 'no rows'); process.exit(1); }
// kind: session | weekly_all | weekly_scoped; model is set only for weekly_scoped rows
const limits = rl.limits.map((r) => ({ kind: r.kind, model: r.scope?.model?.display_name || null, used: r.percent, resets_at: r.resets_at, severity: r.severity }));
writeFileSync(out + '.tmp', JSON.stringify({ fetched_at: new Date().toISOString(), limits }));
renameSync(out + '.tmp', out);
