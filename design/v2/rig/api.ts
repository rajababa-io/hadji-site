// SCREENSHOT SCRATCH: answers the console's /api reads from stub data.
import { ago, CONVERSATIONS, MESSAGES, ORG, PEOPLE, PROJECTS } from "@/lib/shots/data"

const counts = () =>
  Object.fromEntries(
    PROJECTS.map((p) => {
      const cs = CONVERSATIONS.filter((c) => c.projectId === p.id && !c.spawnedBy)
      return [p.id, { chats: cs.length, working: cs.filter((c) => c.state === "working").length, needsYou: cs.filter((c) => c.state === "needs_you").length, yourTurn: cs.filter((c) => c.state === "needs_you").length }]
    })
  )

export function stubApi(path: string, q: URLSearchParams, method: string): unknown {
  if (method !== "GET") return { ok: true }
  let m: RegExpMatchArray | null
  if (path === "/api/version") return { commit: "" }
  const base = `/api/o/${ORG.slug}`
  if (!path.startsWith(base)) return undefined
  const rest = path.slice(base.length)
  if (rest === "/presentation")
    return { supported: true, presentation: Object.fromEntries(PROJECTS.map((p, i) => [p.id, { icon: p.icon, color: p.color, name: p.display, sortOrder: i }])) }
  if (rest === "/counts") return { counts: counts() }
  if (rest === "/issue-counts") return { issues: { p_shop: 14, p_gym: 6, p_site: 3, p_ops: 2 } }
  if (rest === "/providers") return { providers: [{ id: "claude", displayName: "Claude", effortLevels: ["low", "medium", "high"], modelFamilies: [OPUS], modelsUpdatedAt: "2026-11-18" }] }
  if (rest === "/me/provider-keys") return KEYS
  if (rest === "/ai-defaults") return { tiers: { small: { provider: "claude", model: "haiku" }, medium: null, large: { provider: "claude", model: "opus" }, daily: { provider: "claude", model: "opus" } }, chat: null }
  if (rest === "/model-context-limits") return { models: [{ provider: "claude", model: "claude-opus-5-5", label: "Opus 5.5", tokens: 200000, source: "Claude", note: null }] }
  if (rest === "/org-skills") return ORG_SKILLS
  if (rest === "/connectors") return CONNECTORS
  if (rest === "/secrets") return { records: [
    rec("s1", "org", "Stripe test", "stripe", [["Secret key", "STRIPE_SECRET_KEY"], ["Publishable key", "STRIPE_PUBLISHABLE_KEY", true], ["Webhook secret", "STRIPE_WEBHOOK_SECRET"]], { locked: true }),
    rec("s2", "org", "Sentry", "sentry", [["Auth token", "SENTRY_AUTH_TOKEN"], ["DSN", "SENTRY_DSN", true]]),
    rec("s3", "org", "Linear", null, [["API key", "LINEAR_API_KEY"]]),
    rec("s4", "org", "Cloudflare", "cloudflare", [["API token", "CLOUDFLARE_API_TOKEN"], ["Account ID", "CLOUDFLARE_ACCOUNT_ID", true]], { projectScope: "picked", pickedProjectIds: ["p_site"] }),
  ] }
  if (rest === "/projects/p_shop/secrets") return { records: [
    rec("s5", "project", "Shop database (staging)", "database", [["Database URL", "DATABASE_URL"]]),
    rec("s6", "project", "Apple Pay merchant", null, [["Merchant ID", "APPLE_MERCHANT_ID", true], ["Merchant certificate", "APPLE_MERCHANT_CERT"]]),
  ] }
  if (rest === "/projects/p_gym/secrets") return { records: [rec("s7", "project", "Door controller", null, [["Controller key", "DOOR_API_KEY"], ["Site ID", "DOOR_SITE_ID", true]])] }
  if (/^\/projects\/[^/]+\/secrets$/.test(rest)) return { records: [] }
  if (rest === "/me/secrets") return { records: [rec("s8", "user", "My GitHub token", null, [["Token", "GH_TOKEN"]])] }
  if (rest === "/secret-templates") return undefined
  if (rest === "/people") return { people: PEOPLE }
  if ((m = rest.match(/^\/projects\/([^/]+)\/conversations$/))) {
    const state = q.get("state") ?? "open"
    const list = CONVERSATIONS.filter((c) => c.projectId === m![1] && (state === "closed" ? c.completed : !c.completed))
    return { conversations: list, counts: null, parents: [] }
  }
  if (rest === "/conversations") return { conversations: CONVERSATIONS, counts: null, parents: [] }
  if ((m = rest.match(/^\/conversations\/([^/]+)$/))) {
    const c = CONVERSATIONS.find((x) => x.id === m![1])
    if (!c) return undefined
    return { conversation: c, messages: MESSAGES[c.id] ?? [], queue: { running: c.state === "working", messages: [] } }
  }
  if ((m = rest.match(/^\/conversations\/([^/]+)\/first-message$/))) return { message: MESSAGES[m[1]]?.[0] ?? null }
  if ((m = rest.match(/^\/conversations\/([^/]+)\/(checkout|changes|pull-request|checks|model)$/))) {
    const c = CONVERSATIONS.find((x) => x.id === m![1])
    if (!c) return undefined
    const branch = `hadji/${(c.issueNumber ?? "chat")}-${(c.title ?? "").replace(/^#\d+ /, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 28).replace(/-$/, "")}`
    const pr = PRS[c.id] ?? null
    switch (m[2]) {
      case "checkout": return { path: "/work/online-shop", location: "worktree", branch, dirty: true, baseBranch: "main", offBaseFiles: 0 }
      case "changes": return { state: "ok", root: "/work/online-shop", branch, head: "4f2a9c1", baseBranch: "main", omitted: 0, files: FILES }
      case "pull-request": return { pullRequest: pr ? { repo: "northwind/online-shop", number: pr, url: `https://github.com/northwind/online-shop/pull/${pr}` } : null }
      case "checks": return { reason: null, progress: { sha: "4f2a9c1", checks: [
        { id: "1", name: "lint", state: "passed", completed: true, startedAt: null, completedAt: null, url: null },
        { id: "2", name: "type-check", state: "passed", completed: true, startedAt: null, completedAt: null, url: null },
        { id: "3", name: "unit tests", state: "passed", completed: true, startedAt: null, completedAt: null, url: null },
        { id: "4", name: "e2e (checkout)", state: "pending", completed: false, startedAt: null, completedAt: null, url: null },
        { id: "5", name: "preview deploy", state: "pending", completed: false, startedAt: null, completedAt: null, url: null },
      ] } }
      case "model": return { model: { provider: "claude", model: "claude-opus-5-5", effort: "medium", effortSource: "tier", pin: null, tier: "large", providerName: "Claude Code", suggestedModels: [], effortLevels: ["low", "medium", "high"], modelFamilies: [OPUS], modelsUpdatedAt: "2026-11-18" } }
    }
  }
  if ((m = rest.match(/^\/projects\/([^/]+)\/issues\/(\d+)$/))) {
    const n = Number(m[2])
    const base = ISSUES.find((i) => i.number === n)
    if (!base) return undefined
    const subs = ISSUES.filter((i) => i.parent?.number === n)
    const chats = CONVERSATIONS.filter((c) => c.issueNumber === n).map((c) => ({ id: c.id, title: c.title, state: c.state === "ready" ? "ready" : "open", createdAt: c.createdAt }))
    const pr = Object.entries(PRS).find(([id]) => CONVERSATIONS.find((c) => c.id === id)?.issueNumber === n)?.[1]
    return {
      repo: "northwind/online-shop", reason: null, chats,
      issue: {
        ...base, author: "maya-okafor", createdAt: ago(60 * 26), moreComments: 0, events: [],
        body: n === 412 ? "People on a phone or a Mac should be able to pay with Apple Pay at checkout.\n\n**Done when**\n- The Apple Pay button shows on the cart page where the browser supports it\n- Apple verifies our domain\n- Receipts name the card brand" : "See the title.",
        comments: [{ id: "k1", author: "tom-brennan", createdAt: ago(60 * 20), body: "Stripe already supports this through the Payment Request Button, so no new provider." }],
        pullRequests: pr ? [{ number: pr, url: `https://github.com/northwind/online-shop/pull/${pr}`, title: base.title, state: "OPEN", draft: false, createdAt: ago(80), mergedAt: null, checks: "PENDING" }] : [],
        subIssueList: subs.map((i) => ({ number: i.number, url: i.url, title: i.title, state: i.state })),
      },
    }
  }
  if ((m = rest.match(/^\/projects\/([^/]+)\/issues$/))) return { repo: "northwind/online-shop", reason: null, issues: ISSUES }
  return undefined
}

const PRS: Record<string, number> = { c_412: 429, c_413: 432, c_414: 430, c_415: 433, c_405: 431, c_421: 436, c_399: 427 }
const FILES = [
  { path: "src/checkout/payment-form.tsx", oldPath: null, status: "modified", additions: 64, deletions: 12 },
  { path: "src/checkout/apple-pay-button.tsx", oldPath: null, status: "added", additions: 88, deletions: 0 },
  { path: "src/checkout/use-payment-request.ts", oldPath: null, status: "added", additions: 41, deletions: 0 },
  { path: "src/checkout/__tests__/apple-pay.test.tsx", oldPath: null, status: "added", additions: 57, deletions: 0 },
  { path: "public/.well-known/apple-developer-merchantid-domain-association", oldPath: null, status: "added", additions: 1, deletions: 0 },
]
const issue = (number: number, title: string, labels: string[], extra: object = {}) => ({
  number, title, state: "OPEN", stateReason: null, url: `https://github.com/northwind/online-shop/issues/${number}`, updatedAt: ago((number % 7) * 45 + 25),
  type: "Feature", labels: labels.map((name) => ({ name, color: "3fb68b" })), assignees: [], openPr: false, parent: null, subIssues: { total: 0, completed: 0 }, ...extra,
})
const ISSUES = [
  issue(412, "Checkout: pay with Apple Pay", ["checkout"], { subIssues: { total: 3, completed: 1 }, openPr: true }),
  issue(413, "Apple Pay button on the cart page", ["checkout"], { parent: { number: 412, url: "", title: "Checkout: pay with Apple Pay", state: "OPEN" }, openPr: true }),
  issue(414, "Domain file for Apple Pay", ["checkout"], { state: "CLOSED", parent: { number: 412, url: "", title: "Checkout: pay with Apple Pay", state: "OPEN" } }),
  issue(415, "Receipts show the card brand", ["emails"], { parent: { number: 412, url: "", title: "Checkout: pay with Apple Pay", state: "OPEN" }, openPr: true }),
  issue(418, "Stripe webhook retries twice", ["payments"], { type: "Bug" }),
  issue(421, "Discount codes at checkout", ["checkout"]),
  issue(405, "Product photos load slowly", ["performance"], { type: "Bug", openPr: true }),
]

const OPUS = { id: "opus", label: "Opus", keyword: "opus", versions: [{ id: "claude-opus-5-5", label: "Opus 5.5" }, { id: "claude-opus-5", label: "Opus 5" }] }
const KEYS = {
  enabled: true, canEdit: true, available: [], subscriptionAvailable: [], hostedLogin: [],
  connections: [{ provider: "anthropic", kind: "api_key", label: "Team key", status: "connected" }],
  agents: [{ id: "claude", displayName: "Claude", catalog: "static", ready: true, credentials: [{ vendor: "anthropic", displayName: "Anthropic", kinds: ["api_key"], connected: "api_key", subscriptionAvailable: false, installEnv: false }] }],
}

const card = (name: string, title: string, summary: string, hosts: string[], keys: string[], on: boolean, extra: object = {}) => ({
  name, title, summary, source: "hadji", hosts, keys, bringsAccess: keys.length > 0, on, locked: false,
  run: { mode: "fits" }, runDecidedBy: null, ownRun: null, claimLostTo: null, ...extra,
})
const ORG_SKILLS = {
  canEdit: true,
  skills: [
    card("visual", "Pictures", "Sessions draw diagrams, comparisons and timelines as pictures and show them in the chat.", ["generativelanguage.googleapis.com"], ["GEMINI_API_KEY"], true, { run: { mode: "always", fileType: "image" }, runDecidedBy: "workspace", ownRun: { mode: "always", fileType: "image" } }),
    card("1password", "1Password", "Sessions read keys from the org's 1Password vault with a read-only service account.", ["*.1password.com"], ["OP_SERVICE_ACCOUNT_TOKEN"], true),
    card("stripe", "Stripe", "Sessions look up payments, coupons and webhooks in Stripe test mode.", ["api.stripe.com"], ["STRIPE_SECRET_KEY"], true),
    card("sentry", "Sentry", "Sessions read the errors a release caused and link them to the pull request.", ["sentry.io"], ["SENTRY_AUTH_TOKEN"], false),
    card("video", "Video", "Sessions watch a screen recording and pull out the steps and stills that matter.", [], [], false, { locked: true }),
  ],
}

const conn = (id: string, name: string, serverName: string, url: string, signIn: object, projectScope: "all" | "picked", picked: string[] = []) => ({
  id, name, serverName, url, signIn, projectScope, pickedProjectIds: picked, createdBy: "u_maya", updatedBy: "u_maya", createdAt: "2026-11-02T10:00:00Z", updatedAt: "2026-11-20T10:00:00Z",
})
const CONNECTORS = {
  canEdit: true,
  keyRecords: [{ id: "rec_linear", name: "Linear", fields: [{ envName: "LINEAR_API_KEY", label: "API key", filled: true }] }],
  connectors: [
    conn("cn1", "Linear", "linear", "https://mcp.linear.app/mcp", { kind: "shared_key", recordId: "rec_linear", envName: "LINEAR_API_KEY", header: "Authorization", prefix: "Bearer ", recordName: "Linear" }, "all"),
    conn("cn2", "Notion", "notion", "https://mcp.notion.com/mcp", { kind: "person" }, "all"),
    conn("cn3", "Shopify docs", "shopify-docs", "https://shopify.dev/mcp", { kind: "none" }, "picked", ["p_shop"]),
  ],
}

const rec = (id: string, layer: string, name: string, template: string | null, fields: (string | boolean)[][], extra: object = {}) => ({
  id, layer, name, template, projectScope: "all", pickedProjectIds: [], locked: false, createdBy: "u_maya", updatedBy: id === "s3" ? "u_tom" : "u_maya",
  createdAt: "2026-10-12T10:00:00Z", updatedAt: "2026-11-28T15:20:00Z",
  fields: fields.map(([label, envName, notSecret]) => ({ label, envName, filled: id !== "s6" || envName === "APPLE_MERCHANT_ID", asFile: envName === "APPLE_MERCHANT_CERT", notSecret: notSecret === true })),
  ...extra,
})
