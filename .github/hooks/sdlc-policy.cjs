// CollegeManagement SDLC policy hook for Copilot agent hooks.
// Reads one hook event as JSON on stdin and writes one JSON decision to stdout.
//
// SessionStart / UserPromptSubmit / SubagentStart: add the approval-protocol reminder.
// PreToolUse - the hook only DENIES or ASKS; for everything else it returns no decision, so your own
// VS Code approval settings (Allow All, auto-approve) apply. A hook "ask" overrides Allow All, so it
// is kept for actions that leave the workspace or are hard to undo.
//   deny - writes to protected workflow folders (.github/agents|skills|instructions|hooks)
//   deny - hand-edits of workflow-session.json (use node .github/hooks/checkpoint.cjs)
//   deny - calling a stage agent while an earlier stage is not approved in the checkpoint
//   ask  - Jira / GitHub / other MCP writes
//   ask  - git commit, push, merge, rebase, reset, branch create/delete, switch, checkout, ...
//   ask  - deleting files, installing packages, gh pr create/merge
//   ask  - calling a stage agent (beyond Stage 1) when no checkpoint exists to check its order
// If the input cannot be parsed, the hook blocks the operation (fail closed).

const fs = require("fs");
const path = require("path");

const REMINDER =
  "CollegeManagement SDLC approval gate: confirm the Jira key, then start feature/<key>-<slug> from a clean, updated main before Stage 1. " +
  "Run the 8 stage agents one at a time in order and wait for explicit approval at every boundary. " +
  "Stage agents run as subagents and cannot talk to the user: they return questions or drafts to the orchestrator, which asks the user. " +
  "Change docs/stories/<KEY>/workflow-session.json only with `node .github/hooks/checkpoint.cjs`. " +
  "If a tool call is cancelled or denied, do not retry it: tell the user what was waiting for their click and stop. " +
  "Do not modify .github/agents, .github/skills, .github/instructions or .github/hooks. " +
  "Commits, pushes and PRs each need separate authorization; commits end with the Copilot co-author trailer and PRs need the [AI-generated] prefix and ai-generated label.";

const DEFAULT_PROTECTED = [".github/agents", ".github/skills", ".github/instructions", ".github/hooks"];
const AGENT_TOKENS = new Set(["agent", "subagent", "subagents", "delegate", "runsubagent"]);
const MUTATION_TOKENS = new Set([
  "edit", "edits", "write", "patch", "create", "delete", "remove", "update", "transition", "assign",
  "comment", "move", "link", "commit", "push", "merge", "replace", "insert", "rename", "apply", "upload",
  "add", "set", "close", "reopen", "fork", "post", "send", "publish",
]);
const TERMINAL_TOKENS = new Set(["execute", "terminal", "bash", "shell", "powershell", "command"]);
const CHECKPOINT_SCRIPT = /^\s*node\s+\.?[\\/]?\.github[\\/]hooks[\\/]checkpoint\.cjs\b[^;&|\r\n]*$/i;
const WRITE_COMMAND =
  /\b(apply_patch|set-content|add-content|out-file|remove-item|new-item|move-item|copy-item|rename-item|sed\s+-i|perl\s+-i|writeFile(?:Sync)?|appendFile(?:Sync)?|unlink(?:Sync)?|rmdir(?:Sync)?|cp|mv|rm|rmdir|del|erase|echo|printf|tee|touch|mkdir)\b|\bgit\s+(?:add|rm|mv|restore|checkout)\b|(?<![0-9&])>(?!&|\s*(?:\/dev\/null|\$null|nul)\b)/i;
// Narrower than WRITE_COMMAND: used only to flag hand-edits of the checkpoint file's *content*.
// "git add/rm/mv" merely stage a file checkpoint.cjs already wrote correctly, so they are excluded
// here (though still caught by WRITE_COMMAND for protected-path staging); "git restore/checkout"
// overwrite working-tree content from elsewhere and so still count as a hand-edit.
const CHECKPOINT_WRITE_COMMAND =
  /\b(apply_patch|set-content|add-content|out-file|remove-item|new-item|move-item|copy-item|rename-item|sed\s+-i|perl\s+-i|writeFile(?:Sync)?|appendFile(?:Sync)?|unlink(?:Sync)?|rmdir(?:Sync)?|cp|mv|rm|rmdir|del|erase|echo|printf|tee|touch|mkdir)\b|\bgit\s+(?:restore|checkout)\b|(?<![0-9&])>(?!&|\s*(?:\/dev\/null|\$null|nul)\b)/i;
const GIT_ALWAYS_ASK = new Set([
  "commit", "push", "merge", "rebase", "reset", "clean", "tag", "worktree", "stash", "restore", "rm", "mv",
  "cherry-pick", "revert", "am", "apply", "switch", "checkout", "pull", "init", "remote", "config", "filter-branch", "gc", "prune",
]);
const GIT_BRANCH_READ_FLAGS = new Set([
  "--show-current", "--list", "-l", "-a", "--all", "-r", "--remotes", "-v", "-vv", "--verbose",
  "--merged", "--no-merged", "--contains", "--no-contains", "--color", "--no-color", "--column", "--no-column",
]);
const OTHER_RISKY =
  /\b(rm|rmdir|del|erase|remove-item|move-item|rename-item)\b|\b(npm|pnpm|yarn|pip|pip3)\s+(install|i|add|uninstall|remove)\b|\bmvn\b[^;&|\r\n]*\b(deploy|release:)|\bgh\s+(pr\s+(create|merge|edit|close|comment|review)|release|repo\s+(create|delete)|issue\s+(create|edit|close|comment))\b/i;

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
    // A bug in the policy must not silently allow a risky action: ask instead.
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
  if (event !== "PreToolUse") return {};

  const toolName = String(input.toolName ?? input.tool_name ?? "");
  const toolInput = input.toolInput ?? input.tool_input ?? {};
  const tokens = tokenize(toolName);
  const root = findRoot(input.cwd);
  const config = readJson(root && path.join(root, ".github", "agents", "SDLCWorkflowConfig.json"));
  const isTerminal = hasAny(tokens, TERMINAL_TOKENS);
  const command = isTerminal ? commandOf(toolInput) : "";

  // The checkpoint script is the approved way to change the checkpoint: no prompt.
  if (isTerminal && CHECKPOINT_SCRIPT.test(command)) return {};

  const protectedHit = protectedMutation(tokens, toolInput, command, config);
  if (protectedHit) {
    return deny(
      `Ticket SDLC agents may not modify protected workflow configuration (${protectedHit}). ` +
        "Request a separate workflow-customization change instead."
    );
  }

  const checkpointHit = checkpointHandEdit(tokens, toolInput, command, config);
  if (checkpointHit) {
    return deny(
      `Do not edit ${checkpointHit} by hand. Use "node .github/hooks/checkpoint.cjs <command> <KEY> ..." ` +
        "(run-start, run-end, stage, approve, set, validate) so the JSON stays valid."
    );
  }

  if (hasAny(tokens, AGENT_TOKENS)) {
    const gate = stageGate(toolInput, config, root);
    if (gate.deny) return deny(gate.reason);
    if (gate.ask) return ask(gate.reason);
    return {};
  }

  if (tokens[0] === "mcp" && hasAny(tokens.slice(1), MUTATION_TOKENS)) {
    return ask(`${toolName} changes data outside this workspace (Jira, GitHub, ...). Confirm it is explicitly authorized.`);
  }

  if (isTerminal) {
    const gitReason = riskyGit(command);
    if (gitReason) return ask(`${gitReason} Confirm it is explicitly authorized.`);
    if (OTHER_RISKY.test(command)) return ask("This command deletes files, installs packages or changes GitHub. Confirm it is explicitly authorized.");
  }

  return {};
}

// ---------- stage-order gate ----------

function stageGate(toolInput, config, root) {
  if (!config || !Array.isArray(config.stages)) {
    return { ask: true, reason: "SDLC config not found; confirm this agent hand-off manually." };
  }
  const stage = identifyStage(toolInput, config.stages);
  if (!stage) return {};
  const key = identifyIssueKey(toolInput, config);
  if (!key) {
    return { ask: true, reason: `No Jira key found in the hand-off to Stage ${stage.number} (${stage.name}). Confirm the user approved it.` };
  }
  if (stage.number === 1) return {};

  const checkpointPath = path.join(root, config.artifactDirectoryPattern.replace("{issueKey}", key), config.checkpointFile ?? "workflow-session.json");
  if (!fs.existsSync(checkpointPath)) {
    return { ask: true, reason: `No checkpoint for ${key}; earlier-stage approvals cannot be checked. Confirm the user approved Stage ${stage.number} (${stage.name}).` };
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
        `${relative(root, checkpointPath)}: ${missing.join(", ")}. Record approvals with "node .github/hooks/checkpoint.cjs approve".`,
    };
  }
  return {};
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
  // and removed, so "X Implementation Plan" is not also counted as "X Implementation".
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

// ---------- git ----------

function riskyGit(command) {
  for (const m of command.matchAll(/\bgit((?:\s+-[^\s]+)*)\s+([a-z][a-z-]*)([^;&|\r\n]*)/gi)) {
    const sub = m[2].toLowerCase();
    if (GIT_ALWAYS_ASK.has(sub)) return `"git ${sub}" changes Git state.`;
    if (sub === "branch") {
      const args = m[3].trim().split(/\s+/).filter(Boolean);
      if (args.includes("--list") || args.includes("-l")) continue;
      const writes = args.some((a) => !GIT_BRANCH_READ_FLAGS.has(a) && !/^--(sort|format)=/.test(a));
      if (writes) return '"git branch" with these arguments creates, renames or deletes a branch.';
    }
  }
  return null;
}

// ---------- protected paths and checkpoint ----------

function protectedMutation(tokens, toolInput, command, config) {
  const protectedPaths = Array.isArray(config?.protectedPaths) ? config.protectedPaths : DEFAULT_PROTECTED;
  const pattern = new RegExp(
    `(?:^|[\\\\/"'\\s=])(?:${protectedPaths.map((p) => escapeRegExp(p).replace(/\//g, "[\\\\/]")).join("|")})(?:[\\\\/"'\\s]|$)`,
    "i"
  );
  if (hasAny(tokens, MUTATION_TOKENS)) {
    const hit = targetPaths(toolInput).find((p) => pattern.test(` ${p} `));
    if (hit) return hit;
  }
  if (command && pattern.test(` ${command} `) && WRITE_COMMAND.test(command)) {
    return command.length > 120 ? `${command.slice(0, 117)}...` : command;
  }
  return null;
}

function checkpointHandEdit(tokens, toolInput, command, config) {
  const name = config?.checkpointFile ?? "workflow-session.json";
  const re = new RegExp(`(?:^|[\\\\/"'\\s])${escapeRegExp(name)}(?:["'\\s]|$)`, "i");
  if (hasAny(tokens, MUTATION_TOKENS)) {
    const hit = targetPaths(toolInput).find((p) => re.test(` ${p} `));
    if (hit) return hit;
  }
  if (command && re.test(` ${command} `) && CHECKPOINT_WRITE_COMMAND.test(command)) return name;
  return null;
}

// Paths a file tool will write: values of path-like fields, plus file headers inside a patch.
// File contents are ignored, so an artifact that merely mentions .github/agents is not blocked.
function targetPaths(value, key = "", out = []) {
  if (typeof value === "string") {
    if (/path|file|uri|target|dest|source|old|new|dir/i.test(key)) out.push(value);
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
