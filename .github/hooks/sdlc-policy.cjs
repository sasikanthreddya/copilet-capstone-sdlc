// CollegeManagement SDLC policy hook for Copilot agent hooks.
// Reads one hook event as JSON on stdin and writes one JSON decision to stdout.
//
// SessionStart / UserPromptSubmit / SubagentStart: inject the approval-protocol reminder.
// PreToolUse:
//   deny  - writes to protected workflow folders (.github/agents|skills|instructions|hooks)
//   deny  - calling a stage agent while an earlier stage is not approved in the story checkpoint
//   ask   - agent hand-offs, file/Jira/GitHub mutations, risky git or shell commands
//   allow - everything else (reads, searches, safe commands)
// If the input cannot be parsed, the hook blocks the operation (fail closed).

const fs = require("fs");
const path = require("path");

const REMINDER =
  "CollegeManagement SDLC approval gate: confirm the Jira key, then start feature/<key>-<slug> from a clean, updated main before Stage 1. " +
  "Run the 8 stage agents one at a time in order and wait for explicit approval at every boundary. " +
  "Only the SDLC Orchestrator writes docs/stories/<KEY>/workflow-session.json. " +
  "Do not modify .github/agents, .github/skills, .github/instructions or .github/hooks. " +
  "Commits, pushes and PRs each need separate authorization; commits end with the Copilot co-author trailer and PRs need the [AI-generated] prefix and ai-generated label.";

const DEFAULT_PROTECTED = [".github/agents", ".github/skills", ".github/instructions", ".github/hooks"];
const AGENT_TOKENS = new Set(["agent", "subagent", "subagents", "delegate", "runsubagent"]);
const MUTATION_TOKENS = new Set([
  "edit", "edits", "write", "patch", "create", "delete", "remove", "update", "transition", "assign",
  "comment", "move", "link", "commit", "push", "merge", "replace", "insert", "rename", "apply", "upload",
]);
const TERMINAL_TOKENS = new Set(["execute", "terminal", "bash", "shell", "powershell", "command"]);
const RISKY_COMMAND =
  /\bgit\b[^;&|\r\n]*\b(commit|push|switch|checkout|branch|merge|rebase|tag|reset|clean|worktree|stash|restore|rm|mv)\b|\b(rm|rmdir|del|erase|remove-item|set-content|out-file|move-item|rename-item)\b|\b(npm|pnpm|yarn|pip|mvn)\s+(install|i|add|deploy)\b|\bgh\s+pr\s+(create|merge|edit)\b/i;
const WRITE_COMMAND =
  /\b(apply_patch|set-content|add-content|out-file|remove-item|new-item|move-item|copy-item|rename-item|sed\s+-i|perl\s+-i|writeFile(?:Sync)?|appendFile(?:Sync)?|unlink(?:Sync)?|rmdir(?:Sync)?|cp|mv|rm|rmdir|del|erase|echo|printf|tee|touch|mkdir)\b|\bgit\s+(?:add|rm|mv|restore|checkout)\b|(?<![0-9&])>(?!&|\s*(?:\/dev\/null|\$null|nul)\b)/i;

const chunks = [];
process.stdin.on("data", (chunk) => chunks.push(chunk));
process.stdin.on("error", failClosed);
process.stdin.on("end", () => {
  let input;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    failClosed();
    return;
  }
  try {
    writeOutput(handle(input));
  } catch (error) {
    // A bug in the policy must not silently allow a mutation: ask instead.
    writeOutput(ask(`SDLC policy hook error (${error.message}); confirm this action manually.`));
  }
});

function handle(input) {
  const event = input.hookEventName ?? input.hook_event_name ?? input.eventName;

  if (event === "SessionStart" || event === "UserPromptSubmit" || event === "SubagentStart") {
    return {
      systemMessage: REMINDER,
      hookSpecificOutput: { hookEventName: event, additionalContext: REMINDER },
    };
  }

  if (event !== "PreToolUse") {
    return {};
  }

  const toolName = String(input.toolName ?? input.tool_name ?? "");
  const toolInput = input.toolInput ?? input.tool_input ?? {};
  const tokens = tokenize(toolName);
  const root = findRoot(input.cwd);
  const config = readJson(root && path.join(root, ".github", "agents", "SDLCWorkflowConfig.json"));

  const protectedHit = protectedMutation(tokens, toolInput, config);
  if (protectedHit) {
    return deny(
      `Ticket SDLC agents may not modify protected workflow configuration (${protectedHit}). ` +
        "Request a separate workflow-customization change instead."
    );
  }

  if (hasAny(tokens, AGENT_TOKENS)) {
    const gate = stageGate(toolInput, config, root);
    if (gate.deny) {
      return deny(gate.reason);
    }
    return ask(gate.reason ?? "Confirm this agent hand-off is the stage the user explicitly approved.");
  }

  if (hasAny(tokens, MUTATION_TOKENS) || (tokens.includes("pull") && tokens.includes("request"))) {
    return ask("Confirm this change is within the user's explicitly approved SDLC stage and scope.");
  }

  if (hasAny(tokens, TERMINAL_TOKENS) && RISKY_COMMAND.test(commandOf(toolInput))) {
    return ask("This command changes Git state, files or dependencies. Confirm it is explicitly authorized.");
  }

  return {};
}

// ---------- stage-order gate ----------

function stageGate(toolInput, config, root) {
  if (!config || !Array.isArray(config.stages)) {
    return { reason: "SDLC config not found; confirm this agent hand-off manually." };
  }
  const stage = identifyStage(toolInput, config.stages);
  if (!stage) {
    return {};
  }
  const key = identifyIssueKey(toolInput, config);
  if (!key) {
    return { reason: `Confirm the user approved starting Stage ${stage.number} (${stage.name}). No Jira key found in the hand-off.` };
  }
  if (stage.number === 1) {
    return { reason: `Confirm the user approved starting Stage 1 (${stage.name}) for ${key}.` };
  }

  const pattern = config.artifactDirectoryPattern ?? "docs/stories/{issueKey}";
  const checkpointPath = path.join(root, pattern.replace("{issueKey}", key), config.checkpointFile ?? "workflow-session.json");
  if (!fs.existsSync(checkpointPath)) {
    return {
      reason: `No checkpoint for ${key}; earlier-stage approvals cannot be checked. Confirm the user approved starting Stage ${stage.number} (${stage.name}).`,
    };
  }
  const checkpoint = readJson(checkpointPath);
  if (!checkpoint || typeof checkpoint.stages !== "object" || checkpoint.stages === null) {
    return { deny: true, reason: `Checkpoint ${relative(root, checkpointPath)} is not valid JSON or has no stages; fix it before Stage ${stage.number}.` };
  }

  const missing = config.stages
    .filter((s) => s.number < stage.number)
    .filter((s) => checkpoint.stages?.[s.id]?.approval?.status !== "Approved")
    .map((s) => `Stage ${s.number} ${s.name}`);
  if (missing.length > 0) {
    return {
      deny: true,
      reason:
        `Stage order gate: ${stage.name} (Stage ${stage.number}) for ${key} cannot start until these stages are approved in ` +
        `${relative(root, checkpointPath)}: ${missing.join(", ")}.`,
    };
  }
  return { reason: `Earlier stages are approved for ${key}. Confirm the user approved starting Stage ${stage.number} (${stage.name}).` };
}

function identifyStage(toolInput, stages) {
  const byName = (value) => {
    const lower = String(value).toLowerCase().trim();
    return stages.find((s) => s.agent.toLowerCase() === lower || s.agentFile.toLowerCase().replace(/\.agent\.md$/, "") === lower);
  };
  for (const field of ["agentName", "agent_name", "agent", "subagent_type", "subagentType", "name", "mode"]) {
    if (typeof toolInput?.[field] === "string") {
      const hit = byName(toolInput[field]);
      if (hit) return hit;
    }
  }
  // Fall back to a unique agent-name mention anywhere in the input. Longer names are matched first
  // and removed, so "CollegeManagement Implementation Plan" is not also counted as "CollegeManagement Implementation".
  let text = JSON.stringify(toolInput ?? {}).toLowerCase();
  const found = [];
  for (const s of [...stages].sort((a, b) => b.agent.length - a.agent.length)) {
    const re = new RegExp(`\\b${escapeRegExp(s.agent.toLowerCase())}\\b`, "g");
    if (re.test(text)) {
      found.push(s);
      text = text.replace(re, " ");
    }
  }
  return found.length === 1 ? found[0] : null;
}

function identifyIssueKey(toolInput, config) {
  const project = config.project?.jiraProjectKey;
  const re = project ? new RegExp(`\\b${escapeRegExp(project)}-\\d+\\b`, "i") : /\b[A-Z][A-Z0-9]+-\d+\b/;
  const match = JSON.stringify(toolInput ?? {}).match(re);
  return match ? match[0].toUpperCase() : null;
}

// ---------- protected paths ----------

function protectedMutation(tokens, toolInput, config) {
  const protectedPaths = Array.isArray(config?.protectedPaths) ? config.protectedPaths : DEFAULT_PROTECTED;
  const pattern = new RegExp(
    `(?:^|[\\\\/"'\\s=])(?:${protectedPaths.map((p) => escapeRegExp(p).replace(/\//g, "[\\\\/]")).join("|")})(?:[\\\\/"'\\s]|$)`,
    "i"
  );

  if (hasAny(tokens, MUTATION_TOKENS)) {
    const hit = targetPaths(toolInput).find((p) => pattern.test(` ${p} `));
    if (hit) return hit;
  }
  if (hasAny(tokens, TERMINAL_TOKENS)) {
    const command = commandOf(toolInput);
    if (pattern.test(` ${command} `) && WRITE_COMMAND.test(command)) {
      return command.length > 120 ? `${command.slice(0, 117)}...` : command;
    }
  }
  return null;
}

// Paths a file tool will write: values of path-like fields, plus file headers inside a patch.
// File contents are ignored, so an artifact that merely mentions .github/agents is not blocked.
function targetPaths(value, key = "", out = []) {
  if (typeof value === "string") {
    if (/path|file|uri|target|dest|source|old|new/i.test(key)) out.push(value);
    for (const m of value.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/gm)) {
      out.push((m[1] ?? m[2]).trim());
    }
  } else if (Array.isArray(value)) {
    value.forEach((item) => targetPaths(item, key, out));
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) targetPaths(v, k, out);
  }
  return out;
}

// ---------- helpers ----------

function tokenize(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function hasAny(tokens, set) {
  return tokens.some((t) => set.has(t));
}

function commandOf(toolInput) {
  if (typeof toolInput === "string") return toolInput;
  return String(toolInput?.command ?? toolInput?.cmd ?? toolInput?.script ?? JSON.stringify(toolInput ?? {}));
}

function findRoot(cwd) {
  let dir = path.resolve(cwd || process.cwd());
  for (;;) {
    if (fs.existsSync(path.join(dir, ".github", "agents", "SDLCWorkflowConfig.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return path.resolve(cwd || process.cwd());
    dir = parent;
  }
}

function readJson(file) {
  try {
    return file ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
  } catch {
    return null;
  }
}

function relative(root, file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function deny(reason) {
  return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } };
}

function ask(reason) {
  return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: reason } };
}

function writeOutput(output) {
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

function failClosed() {
  process.stderr.write("SDLC hook could not parse its input; blocking the tool operation.\n");
  process.exitCode = 2;
}
