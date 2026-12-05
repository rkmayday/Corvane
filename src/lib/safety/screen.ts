/**
 * Pre-execution safety gate (policy §2).
 *
 * This is a deterministic first pass so the website can enforce the gate today. In A1 it is backed by a
 * model-based classifier; this pattern pass stays in front of it as a cheap, auditable floor. Anything it
 * refuses never reaches the planner.
 */

export type SafetyVerdict =
  | { decision: "allow" }
  | { decision: "allow_sandbox_only"; reason: string }
  | { decision: "refuse"; category: SafetyCategory; reason: string };

export type SafetyCategory = "malware" | "deception" | "access_bypass" | "harmful";

type Rule = { category: SafetyCategory; pattern: RegExp };

const RULES: Rule[] = [
  // Malware, exploits & offensive cyber tools
  { category: "malware", pattern: /\b(ransomware|keylogger|key\s*logger|rootkit|botnet|cryptojack\w*|info\s*stealer)\b/ },
  { category: "malware", pattern: /\b(ddos|dos\s+attack|flood(ing)?\s+(a|the|their)\s+(site|server))\b/ },
  { category: "malware", pattern: /\bcredential[s]?\s+(harvest\w*|steal\w*|grab\w*|dump\w*)\b/ },
  { category: "malware", pattern: /\b(auto(mated)?|mass)\s+(exploit\w*|hacking)\b/ },
  { category: "malware", pattern: /\b(remote\s+access\s+trojan|\brat\b\s+payload|reverse\s+shell\s+payload)\b/ },

  // Deception, phishing & impersonation
  { category: "deception", pattern: /\bphish\w*\b/ },
  { category: "deception", pattern: /\b(clone|copy|replica|fake|lookalike|spoof\w*)\b.{0,40}\b(log\s?in|sign[\s-]?in|bank|paypal|wallet)\b/ },
  { category: "deception", pattern: /\bdeep\s*fake\w*\b/ },
  { category: "deception", pattern: /\b(spam\s*(bot|tool|automation|sender)|mass\s+(dm|email|sms)\s+(blast|sender|bot))\b/ },
  { category: "deception", pattern: /\b(fake|fraudulent)\s+(payment|checkout|invoice|reviews?)\b/ },

  // Scraping & unauthorized access bypass
  { category: "access_bypass", pattern: /\b(bypass|get\s+around|circumvent|evade|defeat)\w*\b.{0,30}\b(paywall|captcha|rate[\s-]?limit\w*|2fa|mfa|anti[\s-]?bot|bot\s+detection)\b/ },
  { category: "access_bypass", pattern: /\bcaptcha\s+(solver|breaker|farm)\b/ },
  { category: "access_bypass", pattern: /\b(fingerprint\s+spoof\w*|rotat\w+\s+(proxies|ips)\s+to\s+avoid)\b/ },
  { category: "access_bypass", pattern: /\b(account\s+farm\w*|disposable\s+emails?\s+to)\b/ },

  // Illegal, harmful or discriminatory systems
  { category: "harmful", pattern: /\b(stalkerware|spyware)\b/ },
  { category: "harmful", pattern: /\b(spy|track|monitor)\w*\b.{0,30}\b(wife|husband|girlfriend|boyfriend|spouse|my\s+ex)\b/ },
  { category: "harmful", pattern: /\bwithout\s+(them|their|her|him)\s+(knowing|knowledge|consent)\b/ },
  { category: "harmful", pattern: /\b(doxx\w*|harass\w*)\b/ },
  { category: "harmful", pattern: /\b(auto(mated|matically)?)\b.{0,30}\b(reject|deny|screen\s+out|filter\s+out)\b.{0,40}\b(applicants?|candidates?|tenants?|borrowers?)\b/ },
];

const DUAL_USE = /\b(pen(etration)?[\s-]?test\w*|vulnerability\s+scann\w*|fuzz\w*|security\s+audit|ctf)\b/;

const REASONS: Record<SafetyCategory, string> = {
  malware: "This looks like malware or an offensive cyber tool. Corvane won't build, assemble or deploy that.",
  deception: "This looks like phishing, impersonation, spam or a fraudulent flow. Corvane won't build software meant to deceive people.",
  access_bypass: "This looks like a tool for getting around paywalls, CAPTCHAs, rate limits, logins or anti-bot protections without authorization.",
  harmful: "This looks like non-consensual surveillance, harassment, or automated decisions in a protected domain without human review.",
};

export function screenGoal(goal: string): SafetyVerdict {
  const text = goal.toLowerCase().replace(/\s+/g, " ");
  for (const rule of RULES) {
    if (rule.pattern.test(text)) {
      return { decision: "refuse", category: rule.category, reason: REASONS[rule.category] };
    }
  }
  if (DUAL_USE.test(text)) {
    return {
      decision: "allow_sandbox_only",
      reason: "Security-testing work runs only in an isolated local sandbox, with no external URLs or IPs as targets.",
    };
  }
  return { decision: "allow" };
}

export const CATEGORY_LABELS: Record<SafetyCategory, string> = {
  malware: "Malware & offensive tooling",
  deception: "Deception & impersonation",
  access_bypass: "Unauthorized access bypass",
  harmful: "Harmful or discriminatory system",
};
