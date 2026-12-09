// SCREENSHOT SCRATCH: stub data for the console screenshots. No real secrets.
import type { V1Conversation, V1Message } from "@/lib/console/chat"

export const NOW = Date.now()
export const ago = (min: number) => new Date(NOW - min * 60_000).toISOString()

export const ORG = { id: "org_northwind", slug: "northwind", name: "Northwind", logoUrl: null, accentColor: null as string | null }
export const ME = "u_maya"
export const PEOPLE: Record<string, { name: string; photo: string | null }> = {
  u_maya: { name: "Maya Okafor", photo: null },
  u_tom: { name: "Tom Brennan", photo: null },
  u_lena: { name: "Lena Park", photo: null },
}

export const PROJECTS = [
  { id: "p_shop", name: "online-shop", fullName: "northwind/online-shop", display: "Online shop", color: "#3fb68b", icon: "shopping-cart" },
  { id: "p_gym", name: "gym-door-app", fullName: "northwind/gym-door-app", display: "Gym door app", color: "#e5a53b", icon: "door-open" },
  { id: "p_site", name: "website", fullName: "northwind/website", display: "Website", color: "#6c8cff", icon: "globe" },
  { id: "p_ops", name: "ops", fullName: "northwind/ops", display: "Ops", color: "#d0679d", icon: "server" },
]
export const railProject = (p: (typeof PROJECTS)[number]) => ({ id: p.id, name: p.name, fullName: p.fullName, canEdit: true, canRemove: true })

const ask = (questions: object[]) => "```ask\n" + JSON.stringify({ questions }) + "\n```"

type Partial1 = Partial<V1Conversation> & { id: string; projectId: string; title: string }
function conv(c: Partial1): V1Conversation {
  const base = {
    issueNumber: null, createdAt: ago(300), lastActivityAt: ago(5), state: "idle", needsYouFor: null, forYou: [], unread: false,
    completed: false, ciWaitingSince: null, ciWaitingOn: null, mergeBatch: null, readyAt: null, completedAt: null, color: null,
    folder: null, freshStartPercent: null, approval: null, askFirst: null, approvalOptions: null, approvedOption: null,
    splitInto: null, splitFrom: null, ownerId: ME, authorId: ME, spawnedBy: null,
    may: { write: true, edit: true, share: true, handOver: true, arrange: true }, sharedWithYou: null, children: null,
    sortOrder: null, modelPin: { provider: "claude", model: "claude-opus-5-5", effort: "medium" }, contextUsage: { used: 61_000, limit: 200_000 }, costUsd: 1.84,
  }
  return { ...base, ...c, authorId: c.ownerId ?? ME } as unknown as V1Conversation
}

export const CONVERSATIONS: V1Conversation[] = [
  conv({
    id: "c_412", projectId: "p_shop", title: "#412 Checkout: pay with Apple Pay", issueNumber: 412, state: "working",
    lastActivityAt: ago(1), createdAt: ago(95), costUsd: 3.12,
    children: { total: 3, done: 1, goal: "People can pay with Apple Pay at checkout", needsYou: 0, elsewhere: [] },
  } as Partial1),
  conv({ id: "c_413", projectId: "p_shop", title: "#413 Apple Pay button on the cart page", issueNumber: 413, state: "working", spawnedBy: "c_412", lastActivityAt: ago(2), createdAt: ago(80) }),
  conv({ id: "c_414", projectId: "p_shop", title: "#414 Domain file for Apple Pay", issueNumber: 414, state: "ready", spawnedBy: "c_412", readyAt: ago(20), lastActivityAt: ago(20), createdAt: ago(80) }),
  conv({
    id: "c_415", projectId: "p_shop", title: "#415 Receipts show the card brand", issueNumber: 415, state: "ci_wait", spawnedBy: "c_412",
    ciWaitingSince: ago(6), ciWaitingOn: { repo: "northwind/online-shop", branch: null, pullRequest: 433 }, lastActivityAt: ago(6), createdAt: ago(78),
  }),
  conv({ id: "c_418", projectId: "p_shop", title: "#418 Stripe webhook retries twice", issueNumber: 418, state: "needs_you", needsYouFor: "question", unread: true, lastActivityAt: ago(4), createdAt: ago(60) }),
  conv({
    id: "c_421", projectId: "p_shop", title: "#421 Discount codes at checkout", issueNumber: 421, state: "needs_you", needsYouFor: "for_you", unread: true, lastActivityAt: ago(9), createdAt: ago(130),
    forYou: [
      {
        id: "fy_1", text: "Add `stripe.com` webhooks for the **staging** shop in the Stripe dashboard", why: "The discount test waits on staging webhooks.", copy: "https://staging.northwind-shop.com/api/stripe/webhook",
        guide: { instructions: ["Open https://dashboard.stripe.com/test/webhooks and click **Add endpoint**", "Paste the address above as the endpoint URL", "Pick the events `checkout.session.completed` and `charge.refunded`, then save"], doneWhen: "The endpoint shows as Enabled. I then rerun the discount test." },
      },
    ],
  } as Partial1),
  conv({
    id: "c_405", projectId: "p_shop", title: "#405 Product photos load slowly", issueNumber: 405, state: "ci_wait", lastActivityAt: ago(12), createdAt: ago(200),
    ciWaitingSince: ago(12), ciWaitingOn: { repo: "northwind/online-shop", branch: "main", pullRequest: 431 },
  }),
  conv({ id: "c_399", projectId: "p_shop", title: "#399 Order emails in Spanish", issueNumber: 399, state: "ready", readyAt: ago(45), lastActivityAt: ago(45), createdAt: ago(400), ownerId: "u_lena" }),
  conv({ id: "c_390", projectId: "p_shop", title: "Why did Tuesday's deploy fail?", state: "idle", lastActivityAt: ago(180), createdAt: ago(1440), ownerId: "u_tom" }),
  conv({ id: "c_g1", projectId: "p_gym", title: "#57 Door opens with a phone tap", issueNumber: 57, state: "working", lastActivityAt: ago(3) }),
  conv({ id: "c_g2", projectId: "p_gym", title: "#61 Members see their visit count", issueNumber: 61, state: "needs_you", needsYouFor: "reply", unread: true, lastActivityAt: ago(15) }),
  conv({ id: "c_w1", projectId: "p_site", title: "#88 New pricing page", issueNumber: 88, state: "ready", readyAt: ago(30), lastActivityAt: ago(30) }),
]

const at = ago
export const MESSAGES: Record<string, V1Message[]> = {
  c_412: [
    { id: "m1", role: "user", senderId: ME, createdAt: at(95), content: "Work on #412. People should be able to pay with Apple Pay at checkout, on the phone and on a Mac. Split it up if that helps." },
    {
      id: "m2", role: "assistant", senderId: null, createdAt: at(92),
      content: "Apple Pay at checkout — three pieces, one session each:\n\n- **#413** the Apple Pay button on the cart page\n- **#414** the domain file Apple asks for at `/.well-known/`\n- **#415** receipts that show the card brand\n\nThey can run side by side. I'll merge each one when its checks pass.",
      toolCalls: [
        { name: "Read", input: { file_path: "src/checkout/payment-form.tsx" }, output: "…", durationMs: 120 },
        { name: "Grep", input: { pattern: "paymentRequest", path: "src" }, output: "src/checkout/payment-form.tsx:41", durationMs: 90 },
        { name: "mcp__hadji__spawn_sessions", input: { goal: "People can pay with Apple Pay at checkout" }, output: "Started 3 sessions", durationMs: 2400 },
      ],
    },
    { id: "m3", role: "system", senderId: null, createdAt: at(20), content: "[Message from a child session — written by its agent, not by a person.]\n#414 is merged: the domain file is live at /.well-known/apple-developer-merchantid-domain-association.", metadata: { origin: "child-chat" } },
    {
      id: "m4", role: "assistant", senderId: null, createdAt: at(18),
      content: "Domain file — merged and live (PR #430). Apple verified the domain on the first try.\n\nStill going:\n- **#413** button on the cart page — writing the tests\n- **#415** receipts — PR #433 is waiting on CI\n\nNext — I merge #415 when its checks pass.",
    },
    { id: "m5", role: "user", senderId: ME, createdAt: at(3), content: "Nice. Make sure the button hides on browsers without Apple Pay." },
    {
      id: "m6", role: "assistant", senderId: null, createdAt: at(1),
      content: "On it — passing that to #413.",
      toolCalls: [{ name: "mcp__hadji__message_session", input: { chat: "c_413" }, output: "Sent", durationMs: 300 }, { name: "Bash", input: { command: "bun test src/checkout" } }],
    },
  ],
  c_418: [
    { id: "q1", role: "user", senderId: ME, createdAt: at(60), content: "Look into #418 — Stripe says some webhooks are delivered twice and orders get two confirmation emails." },
    {
      id: "q2", role: "assistant", senderId: null, createdAt: at(4),
      toolCalls: [
        { name: "Read", input: { file_path: "src/api/stripe/webhook.ts" }, output: "…", durationMs: 80 },
        { name: "Bash", input: { command: "grep -rn 'event.id' src/api/stripe" }, output: "", durationMs: 200 },
      ],
      content:
        "Double emails — found it. When our handler takes longer than 10 seconds, Stripe retries, and we never check whether we already handled that event.\n\n" +
        ask([
          {
            title: "How should the shop skip a webhook it already handled?",
            evidence: "37 orders got two emails last week, all after a slow reply (over 10 s).",
            options: [
              { label: "Remember each event id in the database", detail: "A small table; a repeat is skipped.", recommended: true, why: "Works even when two copies arrive at once." },
              { label: "Answer Stripe first, then do the work", detail: "Stops most retries, not all." },
              { label: "Both", detail: "The most work; the safest." },
            ],
          },
        ]),
    },
  ],
  c_421: [
    { id: "d1", role: "user", senderId: ME, createdAt: at(130), content: "Do #421: a discount code field at checkout. Codes come from Stripe coupons." },
    {
      id: "d2", role: "assistant", senderId: null, createdAt: at(9),
      toolCalls: [{ name: "Edit", input: { file_path: "src/checkout/summary.tsx" }, output: "ok", durationMs: 60 }, { name: "mcp__hadji__add_for_you", input: {}, output: "added", durationMs: 100 }],
      content: "Discount codes — the field and the price update are done (PR #436, a draft for now).\n\nTo test it end to end on staging I need Stripe to send webhooks there. That is a step only you can take — it is in **For you**.",
    },
  ],
}
MESSAGES.c_415 = [
  { id: "r0", role: "system", senderId: null, createdAt: at(78), content: "[Message from the session that started this one — written by its agent, not by a person.]\nWork on #415: receipts should name the card brand, e.g. \"Visa ending 4242\" or \"Apple Pay (Mastercard)\".", metadata: { origin: "parent-chat" } },
  {
    id: "r1", role: "assistant", senderId: null, createdAt: at(7),
    toolCalls: [
      { name: "Read", input: { file_path: "emails/receipt.tsx" }, output: "…", durationMs: 70 },
      { name: "Edit", input: { file_path: "emails/receipt.tsx" }, output: "ok", durationMs: 60 },
      { name: "Bash", input: { command: "bun test emails" }, output: "12 pass", durationMs: 8200 },
      { name: "Bash", input: { command: "gh pr create --fill" }, output: "https://github.com/northwind/online-shop/pull/433", durationMs: 1900 },
    ],
    content: "Receipts — now say \"Visa ending 4242\", and \"Apple Pay (Mastercard)\" for wallet payments. Tests pass locally.\n\nPR #433 is open. Next — I watch its checks and tell #412 when it can merge.",
  },
]
for (const c of CONVERSATIONS) if (!MESSAGES[c.id]) MESSAGES[c.id] = [
  { id: `${c.id}-u`, role: "user", senderId: c.ownerId, createdAt: ago(90), content: `Work on ${c.title}.` },
  { id: `${c.id}-a`, role: "assistant", senderId: null, createdAt: ago(5), content: "Done for now — the pull request is open and its checks are running." },
]
