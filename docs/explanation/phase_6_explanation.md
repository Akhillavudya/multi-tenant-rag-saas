# Phase 6 — Billing in Stripe TEST MODE

The phase that gives the plan tiers a reason to differ. Phase 3 already enforces
`PLAN_LIMITS` on every message and every upload; nothing about that enforcement
changes here. Phase 6 is entirely about making `organizations.plan` change for
the right reasons — and never for the wrong ones.

**Done when** (PLAN §6): with Stripe test card `4242 4242 4242 4242`, you can
upgrade an org, watch caps rise, cancel, and watch it downgrade — end to end,
$0 spent, zero financial risk.

The shape of the phase in one line: **money is Stripe's problem, entitlement is
ours, and a webhook is the only bridge between them.**

| | Owns | Reads |
|---|---|---|
| Stripe | cards, invoices, retries, proration, the subscription lifecycle | nothing of ours |
| `subscriptions` (ours) | a mirror of Stripe's answer, written only by the webhook | Stripe events |
| `organizations.plan` | entitlement — the single value Phase 3 enforces | written only from the mirror |

---

## File 1 — `app/db/tables.py` (edit): `Subscription` + `WebhookEvent`

### Purpose

Gives billing somewhere to live. `subscriptions` records what Stripe believes
about an org — customer, subscription, plan, status, period end — and
`webhook_events` records which Stripe events we have already applied. Without
the first, `plan` changes with no explanation and no way to answer "who is
paying and until when". Without the second, Stripe's at-least-once delivery
applies the same change twice, and a replayed event can resurrect a cancelled
org's paid plan.

### Analogy

The tenancy agreement in the landlord's filing cabinet, plus the mail log by the
door. The nameplate on the door (`organizations.plan`) is what everyone reads
day to day; the agreement says who is paying, until when, and what happens when
a cheque bounces. The mail log exists because the postal service genuinely
delivers the same letter twice, and acting on it twice would be a real mistake.

### Main pieces

| Piece | What it does | When it runs |
|---|---|---|
| `SubscriptionStatus` | Stripe's lifecycle vocabulary, as a Python enum | comparisons in `core/billing.py` |
| `ACTIVE_SUBSCRIPTION_STATUSES` | which statuses entitle a paid plan | every plan decision |
| `Subscription` | the local mirror, one row per org, forever | written by the webhook only |
| `Organization.subscription` | one-to-one back-reference, often `None` | dashboard billing page |
| `WebhookEvent` | the applied-event ledger, Stripe's `evt_...` as PK | first statement of every webhook |

### The one design decision that shapes everything else

**`organizations.plan` stays the authority on entitlement; `subscriptions` only
explains it.**

The tempting alternative is to delete `plan` and derive entitlement by joining to
`subscriptions` on every request. It is more normalised, and it is wrong twice
over. First, cost: the cap check runs on the hot path of every single chat
message, and it currently reads a column that is already loaded on the org row —
a join to billing would put a second table in the way of every answer the product
gives. Second, and much more important, blast radius: if entitlement is derived,
then any bug in the billing mirror becomes an entitlement bug. A mirror that goes
stale, a webhook that half-applied, a row written by a migration — each of those
would silently grant or revoke a paid plan. With `plan` as a plain column, the
worst a broken mirror can do is fail to *update* it.

This is the general rule and it is worth carrying: **the value a security check
reads should be as close to the check as possible, and should be written by as
few things as possible.** Here exactly one thing writes it — the webhook.

### Why nothing but the webhook writes this table

A request that starts checkout has proven nothing. The browser can be closed on
Stripe's payment page, the card can decline, the session expires after 24 hours.
Writing the subscription optimistically when checkout *starts* and correcting it
later would open a window in which an org holds a plan it never paid for — and
that window is reachable deliberately, by anyone who opens checkout and walks
away. So the request path creates a Stripe Checkout session and writes nothing.
The webhook, which fires only after Stripe has actually taken the money, is the
only writer.

Same principle as Phase 5's `show_branding`: the client is told what to render,
the server decides what it is entitled to.

### Why `status` is a `String` and not a PostgreSQL enum

This is the only column in the file that stores a categorical value without a
database-level enum, and the exception is deliberate.

Every other enum here — `DocumentStatus`, `PlanTier`, `ChatbotStatus` — describes
a vocabulary **we** invented. We know every value because we wrote them all, so
letting Postgres reject anything else turns a typo into an immediate error
instead of a row that no query ever matches.

`SubscriptionStatus` describes a vocabulary **Stripe** invented. Stripe can add a
status in a product update without asking us, and a PG enum would then reject it.
Trace what that failure actually does:

```
Stripe sends status "paused_pending_review"
  -> INSERT fails, transaction rolls back
  -> handler 500s
  -> Stripe retries for 3 days, then gives up
  -> every subscription change silently stops applying
  -> the app looks completely healthy
```

A silent, delayed, total failure of billing. The `String` column instead stores
the unknown value, `ACTIVE_SUBSCRIPTION_STATUSES` does not contain it, the org
falls back to free, and the wrong-but-safe outcome is sitting in the row where
anyone can read it.

**The general rule: validate strictly at boundaries you control, permissively at
boundaries you do not.** Rejecting bad input is right when the sender is your own
code; when the sender is a vendor whose roadmap you do not see, strictness just
means you break first.

### Why `past_due` still counts as active

```python
ACTIVE_SUBSCRIPTION_STATUSES = {ACTIVE, TRIALING, PAST_DUE}
```

`past_due` means the renewal charge failed and Stripe is retrying on its own
dunning schedule — typically several attempts over about two weeks. Cutting
service off at the first failed charge means an expired card, a bank's fraud
hold, or a travelling cardholder instantly loses a product they intend to keep
paying for. Stripe moves the subscription to `unpaid` or `canceled` when it gives
up, and *that* is the moment entitlement genuinely ends. Extending a couple of
weeks of grace to a customer whose payment method needs updating is cheaper than
the churn from getting it wrong, which is why every mature SaaS does it.

### Why `cancel_at_period_end` exists (it is not in PLAN §4)

Cancelling through Stripe's customer portal does **not** set `status` to
`canceled`. It leaves the subscription `active` and sets `cancel_at_period_end =
true`; the status changes only when the paid period actually elapses. This is
correct behaviour — the customer paid through the 30th and should have access
through the 30th.

But without the column, the dashboard cannot tell "active" from "active, ending
on the 30th". A customer who has just cancelled sees a page that says *Pro —
active* and no evidence anything happened, so they cancel again, then email
support. One boolean removes that entire class of ticket, and PLAN's done-when
("cancel, and watch it downgrade") is not observable without it.

### Idempotency, and why a ledger rather than a check

**New term — *idempotency*.** An operation is idempotent when applying it twice
leaves the same result as applying it once. Plain English: "doing it again
changes nothing." It matters here because Stripe guarantees **at-least-once**
delivery, not exactly-once: it retries any non-2xx for up to three days, it
retries on its own timeouts, and a human can press "resend" in the dashboard. The
same event *will* arrive twice. The realistic alternatives are to trust the
network (not on offer) or to inspect whether the change "looks applied already"
(breaks as soon as two events differ only in ordering).

The ledger is the standard implementation, and the ordering inside it is the
whole trick:

```
BEGIN
  INSERT INTO webhook_events (id, ...) VALUES ('evt_123', ...)   <- first
  ... apply the plan change ...
COMMIT
```

Insert **first**, in the **same transaction**. The second delivery loses the
insert on the primary key, the whole transaction rolls back, nothing is applied
twice, and the handler still returns 200 so Stripe stops retrying.

What you must not write is the version that looks equivalent:

```python
if db.get(WebhookEvent, event_id):   # SELECT
    return
apply_change()
db.add(WebhookEvent(id=event_id))    # INSERT, much later
```

There is a gap between the `SELECT` and the `INSERT`, and duplicate webhooks land
in that gap *by construction* — a retry fires precisely because the original was
slow, so the two overlap. Correctness here belongs to the database's unique
constraint, not to a check-then-act in application code.

And note what idempotency does **not** solve: events also arrive **out of
order**. A stale `subscription.updated` applied after `subscription.deleted`
would resurrect a cancelled org's plan, and the ledger does not stop that because
the two events have different ids. Ordering is `core/billing.py`'s problem
(file 7), and it is a separate one.

### Why `stripe_customer_id` lives here and the row is never deleted

One row per org, created by the first successful checkout, updated forever after
— including on cancellation, where `status` becomes `canceled` and the row stays.

Deleting it would drop `stripe_customer_id`, and then a customer who cancels and
later re-subscribes gets a **second** Stripe customer: their invoice history
splits across two records, their saved payment method does not carry over, and
the billing portal shows a stranger's empty account. Keeping one immortal row per
org is what makes "cancel then re-subscribe" behave the way a customer expects.

Both Stripe ids are `unique` **and** indexed, because that is how the webhook
finds its way home: an event arrives holding a customer id or a subscription id
and no notion of our org at all. That lookup is the entire join between Stripe's
world and ours.

### Why `org_id` is `unique` and not merely indexed

The one-row-per-org rule is the shape of the table, and a constraint the database
enforces survives two webhooks arriving in parallel — which is exactly what a
retry overlapping a slow original produces. A uniqueness rule kept only in
application code is a rule that holds until two workers run at once.

### Flow of the code

No runtime flow — this is a schema declaration. Its order of events:

1. **Import time.** SQLAlchemy registers both mappers on `Base.metadata`.
2. **Migration** (file 2) emits `CREATE TABLE` for both.
3. **Checkout starts** (file 8). Nothing is written here. A Stripe Checkout
   session is created and the user is redirected.
4. **`checkout.session.completed` arrives.** `WebhookEvent` row inserted, then
   the `Subscription` row created and `organizations.plan` set — one transaction.
5. **`customer.subscription.updated`** — status, period end, plan and
   `cancel_at_period_end` are refreshed; `plan` follows.
6. **`customer.subscription.deleted`** — status becomes `canceled`, the row
   stays, `plan` returns to `FREE`.
7. **Every chat message** reads `organizations.plan`, and never touches either of
   these tables.

### Common gotchas

- **`Organization.subscription` is `None` for most orgs.** Every free-tier org
  that has never opened checkout has no row. Any code that reads
  `org.subscription.plan` without a guard crashes on the majority case, and it
  will pass every test written against a paid fixture.
- **`plan` is stored on the subscription as well, and is not the entitlement.**
  It records which plan this subscription pays for, resolved from the Stripe
  price id at write time. Storing it rather than re-deriving it on read means a
  later edit to the price→plan map cannot silently rewrite billing history.
- **`current_period_end` is nullable, and reading it as a date will `TypeError`.**
  An `incomplete` subscription has no period yet.
- **Timestamps are timezone-aware for a reason.** Stripe sends Unix seconds,
  which are UTC. A naive column is where that fact quietly gets lost and a
  renewal appears to happen five and a half hours early.
- **`webhook_events` grows forever.** It is only ever read by primary key, so a
  periodic `DELETE WHERE received_at < now() - interval '30 days'` is safe once
  Stripe can no longer retry (its window is 3 days). Not scheduled yet — the
  index and this note exist so "why is this table 40GB" has its answer written
  down before anyone asks it.
- **`app/db/models.py` still lists only the Phase 2 models.** It works anyway —
  importing any name from `tables.py` executes the module and registers every
  mapper — so the list is documentation, not wiring. It is updated alongside the
  migration.

### Interview questions

**Q: A webhook provider guarantees at-least-once delivery. How do you make your
handler safe, and where exactly does the naive version break?**

A: Give every event a unique id from the provider and insert it into a ledger
table as the *first* statement of the *same* transaction that applies the effect.
The unique primary key means a duplicate loses the insert, the transaction rolls
back, and you still return 2xx so the provider stops retrying. The naive version
is `SELECT` to check, then apply, then `INSERT` — and it breaks in the gap
between the check and the insert, which duplicate deliveries land in by
construction, because a retry is triggered by the original being slow. So the two
overlap almost by definition. The separate problem the ledger does *not* solve is
out-of-order delivery: different events with different ids, where a stale update
applied after a delete undoes the delete. That needs a monotonic guard — a
version, a timestamp, or a state machine that refuses backwards transitions.

**Q: Why mirror the payment provider's data locally at all, instead of calling
their API when you need it?**

A: Latency and availability, mainly. An entitlement check runs on every request;
a network call to a third party on that path adds tens of milliseconds and makes
your product unavailable whenever they are. The mirror makes it a local column
read. The cost is that mirrors go stale, so three rules keep it honest: exactly
one writer (the webhook), never derive a security decision from the mirror
itself — here `organizations.plan` is the authority and the mirror only explains
it — and keep the provider's ids so you can always re-sync from their API, which
remains the system of record. The anti-pattern is a mirror written by both the
request path and the webhook: they disagree, and the one that wins is whichever
raced last.

**Q: When is a database enum the right choice, and when is a plain string?**

A: Enum when you own the vocabulary — you know every value because you wrote them
all, so having the database reject anything else converts a typo into an
immediate error rather than a row no query ever matches. String when the
vocabulary belongs to someone else, because they can add a value without telling
you and the enum's rejection becomes an outage in their release cycle rather than
yours. The general form is: validate strictly at boundaries you control,
permissively at boundaries you do not. The follow-up worth pre-empting is that
Postgres enums are also awkward to change — adding a value is cheap, but removing
or reordering one needs a type rewrite — which is a second reason not to point
one at data whose shape you do not decide.



---
Step 0 — Install the Stripe CLI

! winget install Stripe.StripeCLI

Then restart your terminal and check stripe --version. (Nothing is installed right now — I checked.)

Step 1 — Account, in Test mode

Sign up at dashboard.stripe.com. You do not need to activate the account or give bank details — test mode works immediately.

Top-right, make sure the Test mode toggle is ON. Every screen below must be in test mode; keys copied from live mode start sk_live_ and our code should never see one.

Step 2 — Create the two products

You need Pro and Business. Free gets no price — it's the absence of a subscription, and price_for_plan(FREE) deliberately returns None.

Dashboard → Product catalogue

┌──────────┬───────────┬──────
│   Name   │   Price   │   Billing period    │
├──────────┼───────────┼──────
│ Pro      │ 29.00 USD │ Monthly (recurring) │
├──────────┼───────────┼──────
│ Business │ 99.00 USD │ Monthly (recurring) │
└──────────┴───────────┴──────

Pick Recurring, not One-off — ubscription and the webhookwill have nothing to read.

After saving each one, open it and copy the price id from the pricing section. It looks
like price_1QxAbC2eZvKYlo2C...

▎ The $29/$99 must match frontards.tsx or your UI will lieabout the price. Those numbers are hardcoded presentation copy there.

Step 3 — Secret key

Dashboard → Developers → API keys → reveal Secret key. Starts sk_test_.

Step 4 — Webhook forwarding

Your machine isn't on the internet, so Stripe can't POST to localhost. The CLI opens a tunnel and replays events loca

! stripe login

(browser confirmation), then ig:

stripe listen --forward-to loc

It prints:

> Ready! Your webhook signing

Copy that whsec_. This is the e an hour here: the Dashboard's webhook endpoints page shows a different whsec_, and using it makes every signature fail while looking exactly like brostripe listen, only the CLI'ssecret works.

Leave this terminal open for the whole test.

Step 5 — Fill .env

Your root .env has STRIPE_SECRET_KEY= and STRIPE_WEBHOOK_SECRET= present but empty (lines
41–42), and is missing four ot

BILLING_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_..n`, not the Dashboard
STRIPE_PRICE_PRO=price_...
STRIPE_PRICE_BUSINESS=price_..
FRONTEND_BASE_URL=http://localhost:3000

.env.example already documents all six (lines 91–123) — copy the key names from there. .env is gitignored; the real v
                                                                                         Step 6 — Run everything
                                                                                         Four terminals:
                                                                                         docker compose up -d          ostgres, redis, qdrant
cd backend && alembic upgrade head && uvicorn app.main:app --reload                      cd frontend && npm run dev
stripe listen --forward-to localhost:8000/billing/webhook                                
Sanity check before touching the UI: curl localhost:8000/health, and confirm the backend booted without a ProviderInvalrequires both the secret keyand the webhook secret, and refuses to start billing without them.                       
Step 7 — The done-when                                                                   
1. Sign in, go to /dashboard/billing. Should show Free.                                  2. Click Upgrade to Pro → redie.
3. Card 4242 4242 4242 4242, any future expiry, any CVC, any postcode.                   4. Watch the stripe listen tereted → 200.
5. Back on the billing page — should now say Pro, active.                                6. Caps rose: GET /billing/subots: 5, messages_per_month:2000, documents: 100. Confirm in the DB too: select plan from organizations; → pro.      7. Click Manage billing → Stri
8. Cancellation is normally at period end, so expect the page to show Pro, cancelling on <date> — not Free. That's cancrrect: they paid for the month.
9. To see the actual downgrade without waiting 30 days, cancel immediately from the Dashboard (Customers → the cus → immediately). Thencustomer.subscription.deleted fires and the org drops to Free, caps back to 1/100/5.