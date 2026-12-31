// Pi extension adapter for rule-gate.
// Auto-discovered from ~/.pi/agent/extensions/rule-gate.js (symlinked by hooks/install.mjs).
// Enforces the exact same ~/.agents/rules (plus <cwd>/.agents/rules) PreToolUse block and
// PostToolUse nudge discipline inside Pi (qwen Spark Local) without clobbering tool output.

import { runHook } from "./rule-gate.mjs";

function resolveSessionId(ctx) {
  try {
    return ctx?.sessionManager?.getSessionId?.() || "pi-session";
  } catch {
    return "pi-session";
  }
}

export default function piRuleGate(pi) {
  pi.on("tool_call", (event, ctx) => {
    if (process.env.RULE_GATE_DISABLE === "1") return undefined;
    try {
      const out = runHook({
        harness: "pi",
        hook_event_name: "PreToolUse",
        session_id: resolveSessionId(ctx),
        cwd: ctx?.cwd ?? process.cwd(),
        tool_name: event?.toolName,
        tool_input: event?.input,
      });
      if (out?.hookSpecificOutput?.permissionDecision === "deny") {
        return {
          block: true,
          reason: out.hookSpecificOutput.permissionDecisionReason,
        };
      }
    } catch {
      /* fail open */
    }
    return undefined;
  });

  pi.on("tool_result", (event, ctx) => {
    if (process.env.RULE_GATE_DISABLE === "1") return undefined;
    try {
      const out = runHook({
        harness: "pi",
        hook_event_name: "PostToolUse",
        session_id: resolveSessionId(ctx),
        cwd: ctx?.cwd ?? process.cwd(),
        tool_name: event?.toolName,
        tool_input: event?.input,
      });
      if (out?.decision === "block" && out.reason) {
        const existing = Array.isArray(event?.content) ? event.content : [];
        return {
          content: [
            ...existing,
            { type: "text", text: `\n\n[rule-gate nudge]\n${out.reason}` },
          ],
        };
      }
    } catch {
      /* fail open */
    }
    return undefined;
  });
}
