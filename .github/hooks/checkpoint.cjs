#!/usr/bin/env node
// Safe updates to docs/stories/<KEY>/workflow-session.json.
// Agents must use this script instead of editing the JSON by hand: it always reads, changes and
// re-writes the whole file, so it cannot leave duplicate keys or broken JSON behind.
//
// Usage (run from the repository root):
//   node .github/hooks/checkpoint.cjs init      <KEY> --title "..." --url "..." --branch "..."
//   node .github/hooks/checkpoint.cjs run-start <KEY> <stageId> [--inputs a.md,b.md] [--summary "..."]
//   node .github/hooks/checkpoint.cjs run-end   <KEY> <runId> --status Passed|Failed|Blocked|Not Verified [--outputs a.md] --summary "..."
//   node .github/hooks/checkpoint.cjs stage     <KEY> <stageId> --status <status> [--artifacts a.md,b.md] [--notes "..."]
//   node .github/hooks/checkpoint.cjs approve   <KEY> <stageId> --evidence "<user's words>"
//   node .github/hooks/checkpoint.cjs reject    <KEY> <stageId> --evidence "<user's words>"
//   node .github/hooks/checkpoint.cjs set       <KEY> [--current <stageId>] [--workflow-status <status>] [--next "..."] [--context Keep|Fresh] [--commit <stageId>=<hash>]
//   node .github/hooks/checkpoint.cjs exception <KEY> --check "..." --approver "..." --scope "..." --risk "..."
//   node .github/hooks/checkpoint.cjs show      <KEY>
//   node .github/hooks/checkpoint.cjs validate  <KEY>

const fs = require("fs");
const path = require("path");

const STAGE_STATUSES = ["Not Started", "In Progress", "Awaiting Approval", "Passed", "Failed", "Blocked", "Not Verified"];
const WORKFLOW_STATUSES = [...STAGE_STATUSES, "Completed"];
const RUN_STATUSES = ["In Progress", "Passed", "Failed", "Blocked", "Not Verified"];

function main(argv) {
  const [command, key, ...rest] = argv;
  if (!command || command === "help" || command === "--help") return usage();
  const root = findRoot(process.cwd());
  const config = readJson(path.join(root, ".github", "agents", "SDLCWorkflowConfig.json"), "workflow config");
  if (!key) fail("Missing Jira key.");
  if (!new RegExp(config.project?.issueKeyPattern ?? "^[A-Z][A-Z0-9]+-[0-9]+$").test(key)) fail(`"${key}" is not a valid Jira key.`);
  const file = path.join(root, config.artifactDirectoryPattern.replace("{issueKey}", key), config.checkpointFile);
  const { positional, options } = parseArgs(rest);

  if (command === "init") return init(file, key, options, config, root);
  if (!fs.existsSync(file)) fail(`No checkpoint for ${key} at ${rel(root, file)}. Run "init" first.`);
  const cp = readJson(file, "checkpoint");
  const stageOf = (id) => {
    if (!cp.stages[id]) fail(`Unknown stage "${id}". Stages: ${Object.keys(cp.stages).join(", ")}`);
    return cp.stages[id];
  };

  switch (command) {
    case "run-start": {
      const stageId = positional[0] ?? fail("Missing stageId.");
      const stage = stageOf(stageId);
      const n = cp.agentRuns.filter((r) => r.stage === stageId).length + 1;
      const run = {
        runId: `${stageId}-${n}`,
        stage: stageId,
        agent: stage.agent,
        status: "In Progress",
        startedAt: now(),
        finishedAt: null,
        inputs: list(options.inputs),
        outputs: [],
        summary: options.summary ?? "",
      };
      cp.agentRuns.push(run);
      stage.status = "In Progress";
      cp.currentStage = stageId;
      cp.workflowStatus = "In Progress";
      save(file, cp);
      console.log(run.runId);
      return;
    }
    case "run-end": {
      const runId = positional[0] ?? fail("Missing runId.");
      const run = cp.agentRuns.find((r) => r.runId === runId) ?? fail(`Unknown run "${runId}".`);
      run.status = oneOf(options.status, RUN_STATUSES, "--status");
      run.finishedAt = now();
      if (options.outputs !== undefined) run.outputs = list(options.outputs);
      if (options.summary !== undefined) run.summary = options.summary;
      return save(file, cp);
    }
    case "stage": {
      const stage = stageOf(positional[0] ?? fail("Missing stageId."));
      stage.status = oneOf(options.status, STAGE_STATUSES, "--status");
      if (options.artifacts !== undefined) {
        const dir = path.dirname(file);
        const artifacts = list(options.artifacts);
        const missing = artifacts.filter((a) => !fs.existsSync(path.join(dir, a)));
        if (missing.length) fail(`Artifacts not found in ${rel(root, dir)}: ${missing.join(", ")}`);
        stage.artifacts = artifacts;
      }
      if (options.notes !== undefined) stage.notes = options.notes;
      return save(file, cp);
    }
    case "approve":
    case "reject": {
      const stage = stageOf(positional[0] ?? fail("Missing stageId."));
      if (!options.evidence) fail("--evidence is required: the user's own words.");
      stage.approval = { status: command === "approve" ? "Approved" : "Rejected", evidence: options.evidence, date: now() };
      return save(file, cp);
    }
    case "set": {
      if (options.current !== undefined) { stageOf(options.current); cp.currentStage = options.current; }
      if (options["workflow-status"] !== undefined) cp.workflowStatus = oneOf(options["workflow-status"], WORKFLOW_STATUSES, "--workflow-status");
      if (options.next !== undefined) cp.nextAction = options.next;
      if (options.context !== undefined) cp.context.implementationChoice = oneOf(options.context, ["Keep", "Fresh", "Pending"], "--context");
      if (options.commit !== undefined) {
        const [id, hash] = String(options.commit).split("=");
        if (!/^[0-9a-f]{7,40}$/i.test(hash ?? "")) fail("--commit must be <stageId>=<commit hash>.");
        stageOf(id).commit = hash;
      }
      return save(file, cp);
    }
    case "exception": {
      for (const k of ["check", "approver", "scope", "risk"]) if (!options[k]) fail(`--${k} is required.`);
      cp.exceptions.push({ check: options.check, approver: options.approver, scope: options.scope, residualRisk: options.risk, date: now() });
      return save(file, cp);
    }
    case "show":
      return console.log(summary(cp));
    case "validate": {
      const problems = validate(cp, config, key, path.dirname(file));
      if (problems.length) fail(`Checkpoint problems:\n- ${problems.join("\n- ")}`);
      return console.log(`Checkpoint OK: ${rel(root, file)}`);
    }
    default:
      fail(`Unknown command "${command}". Run with --help.`);
  }
}

function init(file, key, options, config, root) {
  if (fs.existsSync(file)) fail(`Checkpoint already exists: ${rel(root, file)}. Use "show" or "validate".`);
  for (const k of ["title", "branch"]) if (!options[k]) fail(`--${k} is required.`);
  const cp = {
    schemaVersion: 1,
    issue: { key, title: options.title, url: options.url ?? "Not Found", branch: options.branch, targetBranch: config.targetBranch },
    artifactDirectory: config.artifactDirectoryPattern.replace("{issueKey}", key),
    currentStage: config.stages[0].id,
    workflowStatus: "Not Started",
    nextAction: `Start Stage 1, ${config.stages[0].name}`,
    context: { keptThroughPlanning: true, implementationChoice: "Pending" },
    stages: Object.fromEntries(
      config.stages.map((s) => [
        s.id,
        { number: s.number, name: s.name, agent: s.agent, status: "Not Started", artifacts: [], approval: { status: "Pending", evidence: null, date: null }, commit: null, notes: "" },
      ])
    ),
    agentRuns: [],
    exceptions: [],
    updatedAt: now(),
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  save(file, cp);
}

function validate(cp, config, key, dir) {
  const p = [];
  if (cp.issue?.key !== key) p.push(`issue.key is "${cp.issue?.key}", expected "${key}"`);
  for (const s of config.stages) {
    const st = cp.stages?.[s.id];
    if (!st) { p.push(`missing stage "${s.id}"`); continue; }
    if (!STAGE_STATUSES.includes(st.status)) p.push(`stage ${s.id}: invalid status "${st.status}"`);
    if (!["Pending", "Approved", "Rejected", "Not Verified"].includes(st.approval?.status)) p.push(`stage ${s.id}: invalid approval status`);
    if (st.approval?.status === "Approved" && !st.approval.evidence) p.push(`stage ${s.id}: approved without evidence`);
    for (const a of st.artifacts ?? []) if (!fs.existsSync(path.join(dir, a))) p.push(`stage ${s.id}: artifact ${a} does not exist`);
  }
  const ids = new Set();
  for (const r of cp.agentRuns ?? []) {
    if (ids.has(r.runId)) p.push(`duplicate runId ${r.runId}`);
    ids.add(r.runId);
    if (!RUN_STATUSES.includes(r.status)) p.push(`run ${r.runId}: invalid status "${r.status}"`);
    if (r.status === "In Progress" && r.finishedAt) p.push(`run ${r.runId}: finished but still "In Progress"`);
  }
  return p;
}

function summary(cp) {
  const lines = [`${cp.issue.key}: ${cp.issue.title}  (branch ${cp.issue.branch})`, `Workflow: ${cp.workflowStatus}, current stage: ${cp.currentStage}`, `Next: ${cp.nextAction}`, ""];
  for (const [id, s] of Object.entries(cp.stages)) {
    lines.push(`Stage ${s.number} ${s.name.padEnd(24)} ${s.status.padEnd(18)} approval: ${s.approval.status}${s.artifacts.length ? "  [" + s.artifacts.join(", ") + "]" : ""}`);
  }
  const open = cp.agentRuns.filter((r) => r.status === "In Progress");
  if (open.length) lines.push("", `Open runs: ${open.map((r) => r.runId).join(", ")}`);
  return lines.join("\n");
}

// ---------- helpers ----------

function parseArgs(args) {
  const positional = [];
  const options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const name = args[i].slice(2);
      const value = args[i + 1] !== undefined && !args[i + 1].startsWith("--") ? args[++i] : "true";
      options[name] = value;
    } else positional.push(args[i]);
  }
  return { positional, options };
}

function list(value) {
  return value === undefined || value === "" ? [] : String(value).split(",").map((s) => s.trim()).filter(Boolean);
}

function oneOf(value, allowed, flag) {
  if (!allowed.includes(value)) fail(`${flag} must be one of: ${allowed.join(", ")}`);
  return value;
}

function save(file, cp) {
  cp.updatedAt = now();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(cp, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

function readJson(file, label) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    fail(`Cannot read ${label} at ${file}: ${e.message}`);
  }
}

function findRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, ".github", "agents", "SDLCWorkflowConfig.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) fail("Run this from inside the repository (SDLCWorkflowConfig.json not found).");
    dir = parent;
  }
}

function now() {
  return new Date().toISOString();
}

function rel(root, file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function usage() {
  const text = fs.readFileSync(__filename, "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n");
  console.log(text);
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

main(process.argv.slice(2));
