import { ask, clearSession } from './approvals.js';
import { describeTool } from './transcript.js';
import { describeSuggestion } from './facts.js';

// What Claude Code's hooks send to the laptop service, and what it answers. Hook formats per
// code.claude.com/docs/en/hooks.

export const APPROVAL_WAIT_SEC = 290;

function decisionOutput(decision, input) {
  const out = (d) => ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: d } });
  if (decision === 'deny') return out({ behavior: 'deny', message: 'Denied from CodeDeck' });
  if (typeof decision?.deny === 'string') return out({ behavior: 'deny', message: decision.deny || 'Denied from CodeDeck' });
  if (decision === 'always') {
    const suggestion = input.permission_suggestions?.[0];
    return out(suggestion ? { behavior: 'allow', updatedPermissions: [suggestion] } : { behavior: 'allow' });
  }
  if (decision === 'allow') return out({ behavior: 'allow' });
  if (decision?.answers) {
    return out({ behavior: 'allow', updatedInput: { ...input.tool_input, answers: decision.answers } });
  }
  return null;
}

export async function handleHook(event, input, signal) {
  const sessionId = input.session_id;
  if (!sessionId) return {};

  if (event === 'PermissionRequest') {
    const { summary, detail, file } = describeTool(input.tool_name, input.tool_input ?? {}, input.cwd);
    const card = {
      sessionId,
      cwd: input.cwd,
      tool: input.tool_name,
      summary,
      detail,
      file,
      canAlways: Boolean(input.permission_suggestions?.length),
      alwaysLabel: describeSuggestion(input.permission_suggestions?.[0], input.cwd),
      questions: input.tool_name === 'AskUserQuestion' ? input.tool_input?.questions ?? null : null,
    };
    const decision = await ask(card, { signal, timeoutMs: APPROVAL_WAIT_SEC * 1000 });
    return decisionOutput(decision, input) ?? {};
  }

  // Anything else means the session went on: a card still showing for it was answered in the terminal
  if (['PostToolUse', 'UserPromptSubmit', 'Stop'].includes(event)) clearSession(sessionId);
  return {};
}
