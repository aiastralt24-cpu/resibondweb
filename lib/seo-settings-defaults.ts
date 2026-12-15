export const defaultRobotAgents = ["*", "GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];
export const protectedRobotPaths = ["/admin", "/api", "/cms", "/mfa"];
export const defaultRobotRules = defaultRobotAgents.map(agent => ({
  agent, allow: "/", disallow: protectedRobotPaths.join("\n"),
}));

type RobotRule = { agent: string; allow?: string | null; disallow?: string | null };
const legacyAgents = ["*", "OAI-SearchBot", "ChatGPT-User", "GPTBot", "Claude-SearchBot", "Claude-User", "ClaudeBot", "PerplexityBot", "Perplexity-User", "Google-Extended"];
const lines = (value?: string | null) => (value || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);

export function normalizeRobotRules(rules?: RobotRule[] | null): RobotRule[] {
  if (!rules?.length) return defaultRobotRules.map(rule => ({ ...rule }));

  // Upgrade the previous untouched defaults while retaining any customized policy.
  const legacyDefault = rules.length === legacyAgents.length &&
    legacyAgents.every(agent => rules.some(rule => rule.agent === agent)) &&
    rules.every(rule => lines(rule.allow).join("\n") === "/" &&
      lines(rule.disallow).join("\n") === "/admin\n/api\n/cms");
  if (legacyDefault) return defaultRobotRules.map(rule => ({ ...rule }));

  const complete = [...rules];
  const fallback = rules.find(rule => rule.agent === "*") || { agent: "*", allow: "/", disallow: "" };
  for (const agent of defaultRobotAgents) {
    if (!complete.some(rule => rule.agent.toLowerCase() === agent.toLowerCase())) {
      complete.push({ ...fallback, agent });
    }
  }
  return complete.map(rule => ({
    ...rule,
    allow: lines(rule.allow).filter(path => !protectedRobotPaths.some(protectedPath => path.startsWith(protectedPath))).join("\n"),
    disallow: [...new Set([...lines(rule.disallow), ...protectedRobotPaths])].join("\n"),
  }));
}

export const defaultAIIntro = "Resibond is the seal specialist from Astral Adhesives, offering professional sealants and adhesives for residential, commercial and specialist applications.";
