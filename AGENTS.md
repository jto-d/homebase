# AGENTS.md

Guidance for coding agents (Claude Code, Conductor, Cursor) working in this repository.
`CLAUDE.md` is a pointer to this file. Put all project rules here, not there.

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Git workflow

**Do NOT use git worktrees.** Work directly in this checkout. No `git worktree add`, no
`EnterWorktree`. Work straight on `main`.

**Do NOT create feature branches or PRs.** Commit directly on `main` and push there. The
user has confirmed this explicitly. No `git checkout -b`, no `gh pr create`.

**Small changes go straight to `main`. Database changes and visible redesigns wait for the user's yes**,
with screenshots of anything visible.

**Run `pnpm lint` before every commit**, and don't commit until it passes.

**Pushing to `main` deploys to production automatically. Migrations don't run with it.** Claude runs them from the
user's own checkout, where `.env` points at the live database, and only after the user approves that specific migration:
say what it changes, wait for the yes, check `pnpm exec prisma migrate status` lists only what was approved, then run
`pnpm exec prisma migrate deploy`. Never run `pnpm db:migrate` or `prisma db push` there: they can reset or rewrite live
data. When a change includes a migration, say so before pushing and say which goes first: a new column has to exist
before the code that reads it deploys, and a dropped column has to stay until the code that reads it is gone.

## What Homebase is

A **two-person** personal finance app. Homebase is a ground-up rebuild of Anchor (the previous
single-user app, still at `../anchor` on the user's Mac for reference) around a shared `Household` rather than a
flat per-user scope.

The repo contains the **foundation** (auth, households, the invite/pairing flow, the ownership
convention below) plus these features so far: Briefing, Budget, Transactions,
Accounts, Subscriptions, Split and the MCP server for agents.

## Ask before acting

**Before starting any non-trivial task, ask to clarify intent** (`AskUserQuestion` in Claude Code;
a plain question elsewhere). Do not assume.
A quick question costs less than a wrong implementation. Use it when a
request could be read more than one way, when two approaches have real tradeoffs, when adding UI
(placement, which view), when touching the DB schema (is a migration expected?), and when a task
spans both frontend and backend. Present 2–4 concrete options.

## The ownership convention

**Every domain model is scoped to a household, never to a user.**

```prisma
householdId String    // FK → Household, required. All queries scope through
                      // viewer.householdId, not viewer.userId.
ownerId     String?   // FK → User, nullable. null = shared/joint; set = attributed
                      // to that person. Editable after creation.
```

Both relations use `onDelete: Cascade`. `ownerId` is *attribution*, not permission: either member
can read and edit everything in the household. There are no per-member permissions in v1.

Two rules that follow from this, and are easy to get wrong:

1. **`viewer.userId` is almost never the right scope.** The only legitimate uses are saying who "me"
   is and stamping `createdByUserId` / `ownerId`. Anything else scoped by `userId` is a bug: it hides
   one member's data from the other, which is the whole point of the app.
2. **Adding a household-scoped model means adding a line to `migrateHouseholdRecords()`** in
   `src/lib/household.ts`. When a solo user pairs up, their old household is deleted; anything that
   function does not move is stranded and cascade-deleted with it.

## Stack

Next.js 16 (App Router, Turbopack, React 19) · MUI 9 (Material UI + Emotion) · Prisma 7 +
`@prisma/adapter-neon` over Neon · zod 4 · pnpm. Server components read, server actions write.
There is no API layer in between.

## Commands

```
pnpm dev               # Next dev server (Turbopack is default in Next 16, no flag needed)
pnpm build             # Production build, with a full tsc type-check
pnpm lint              # Oxlint, config in .oxlintrc.json
pnpm db:migrate        # prisma migrate dev (uses DIRECT_URL)
pnpm db:studio         # prisma studio
pnpm ds:theme          # regenerate src/lib/tokens.ts from DESIGN.md
pnpm ds:validate       # check UI code against DESIGN.md and the component metadata
```

**There are no tests and no test runner in this project. This is deliberate.** Do not add vitest,
jest, testing-library, or test files, and do not propose "let me add a test for that" as a next
step. `pnpm build` (full `tsc` type-check) is the verification signal for code changes; exercise
behavior by running the app. `postinstall` runs `prisma generate`.

**Run `pnpm lint` after editing code and fix what it reports.** It is Oxlint, not ESLint. Claude Code
runs it by itself after every edit. `pnpm ds:validate` covers design system rules only.

**No comments in TypeScript or JavaScript**, including `ponytail:` markers and JSDoc. `pnpm lint` fails on
any, and on `oxlint-disable`: change the code, or change the rule in `.oxlintrc.json`. If a reason can't be
shown in code, add it to "Rules the code can't show" below.

**Date logic goes in `src/lib/date.ts` and display formatting in `src/lib/format.ts`.** Lint enforces both.

## File naming

React component files are PascalCase, named after the component they export:
`BudgetList.tsx`, not `budget-list.tsx`. Non-component modules (`src/lib/*`, `src/server/*`,
`auth.ts`, `actions.ts`) and Next.js special files (`page.tsx`, `layout.tsx`, `route.ts`) keep their
current names.

## Data flow

Each page under `src/app/(app)/` is three files:

- `page.tsx`: a server component. Reads the URL, calls a `get*` function, passes the result down.
- `<Name>View.tsx`: the client component that renders it.
- `actions.ts`: that page's writes.

The work itself lives in `src/server/<domain>.ts`, in functions taking a `householdId` (or a `Viewer`
when they need `userId` for attribution). Those do no auth of their own, so the caller gates first:

- **Reads** go through `get*` functions that call `requireHousehold()` (`src/server/session.ts`)
  themselves. Never rely on the layout's redirect: layouts don't re-run on navigation and don't guard
  server actions.
- **Writes** are server actions built with `action(schema, run)` (`src/server/action.ts`), which
  gates, validates with zod, refreshes the page's data and returns `{ data }` or `{ error }`. Never
  export a bare `'use server'` write: it is a public POST endpoint. Pass `{ refreshPage: false }` only when
  it changes nothing any page shows.
- **Route handlers** use `viewerFrom(request)`, not `requireHousehold()`: `auth()` calls `headers()`,
  which throws in a route handler under `next dev`.

On the client:

- The browser keeps every page it has opened until something changes (`staleTimes` in `next.config.ts`), so going back to one is
  instant. `static` has to be as long as `dynamic`, or links expire after 5 minutes and wait for the server again.
  Any refresh, from an action or a bank sync, clears every kept page. That is why a failed action refreshes too: the page may
  be old. Never refresh on every navigation, or no page is ever kept. What the other person or an agent changes shows after
  the next refresh or a reload, which is accepted.
- The Briefing count in the nav is read in `(app)/layout.tsx`. It must use the same filter as `getDigest`.
  The layout doesn't re-run on navigation, so Briefing refreshes when it loads a different number.
- Wrap action calls in `attempt()` (`src/lib/attempt.ts`), so a dropped connection becomes an
  `{ error }` instead of a crash.
- Month and person live in the URL through `useUrlState`, except on Accounts, which has every account loaded
  and keeps the person in local state. Briefing already has both people's charges, so it
  sets `ownerId` with `history.pushState` and skips the reload. Accounts sets its tab (`view`) the same way. Wrap what they select in `LoadingArea`,
  which blocks edits to the old month while the next one loads.
- Never call `history.pushState` in the same moment as an action, before or after: Next drops the refreshed data.
  Subscriptions waits until its dialog has closed.
- Every page shares one `loading.tsx`. It draws the page's real header and picks grey shapes from `PageSkeleton` by path, so a new
  page needs an entry there. On a full load, `ShellSkeleton` stands in for the whole app until the browser takes over.
- `(app)/layout.tsx` checks the login before it sends `ShellSkeleton`, because once a response has started it can't redirect properly.
- `useStored` keeps a choice on one device, such as the gradient or the hidden sidebar. It isn't in the database, so the other person never sees it.
- Edits that must not flicker back (amounts) use `useOptimistic`.
- Errors go to `showError` and undo to `showDone` (`src/lib/notify.ts`). A dialog shows its own error and submits
  through `useSubmit`, which also blocks a second click.
- Keep a dialog mounted until it has closed: hold what it shows with `useHeld` and clear that in `onExited`.
- Judge motion in a production build. Under `next dev`, rendering is slow enough to swallow a 200ms animation.
- Next runs a client's actions one at a time. Anything slow has to be a route instead, or every edit
  waits for it; bank sync (`src/app/api/plaid/sync/route.ts`) is the one case.

Convert at the edge of `src/server/`: `Decimal` with `.toNumber()`, `DateTime` with `.toISOString()`.
Client components can't receive a `Decimal`.

**Errors: `throw new UserFacingError('…')`** (`src/lib/errors.ts`) for anything a person is meant to
read; a plain `Error` for everything else. `publicMessage()` lets the first through and masks the rest,
since a raw Prisma error would leak table names.

After changing `prisma/schema.prisma`, run `pnpm exec prisma generate`. `datasource db` has no `url`;
Prisma 7 reads it from `prisma.config.ts`.

## Auth / household context

Auth.js v5 (`next-auth@5.0.0-beta.31`), Google OAuth only, JWT session strategy. `src/auth.ts`
exports `{ handlers, auth, signIn, signOut }`.

- **First sign-in** upserts a `User` by email via `upsertUserForSignIn()` in `src/lib/household.ts`.
  A user with no invite gets their own solo `Household`. `User.householdId` is non-null, so
  everyone is in a household from the first request and nothing is gated on pairing.
- **Page-level gate**: `src/app/(app)/layout.tsx` (server component) calls `getHousehold()`,
  which redirects to `/login` when signed out. There is no `middleware.ts`: everything requiring a session lives inside the `(app)`
  route group, everything public (`/login`, `/join/[code]`) lives outside it.
- **`householdId` is read from the DB, not the token** (`src/server/session.ts`). Accepting an invite
  moves a user to a different household and deletes the old one, so a token minted at sign-in would
  scope every query to a household that no longer exists.
- **The one ungated read** is `invitePreview()` in `src/server/household.ts`, because `/join/[code]`
  renders before the partner has signed in; it exposes just the inviter's display name and whether the
  household is full.
- **Env vars**: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`,
  `AUTH_GOOGLE_SECRET`, `NEXT_PUBLIC_APP_URL`, `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ENV`,
  `PLAID_REDIRECT_URI`, `MCP_TOKENS`. See `.env.example`.

## Pairing flow

1. Settings → `createInviteLink` → a shareable `url` with a single-use code
   (`{NEXT_PUBLIC_APP_URL}/join/{code}`). Codes never expire. Refused once the household has 2 members.
2. The partner opens `/join/{code}`, which renders from `invitePreview()` (`src/server/household.ts`)
   while signed out.
3. On acceptance:
   - **New account**: `/join/[code]` stashes the code in a short-lived httpOnly cookie
     (`homebase.invite`, `sameSite: 'lax'` so it survives the OAuth redirect back), and the `jwt`
     callback creates the user directly into the inviter's household. They never hold a solo household.
   - **Existing solo account**: `acceptInvite()` migrates their records, moves their
     `User.householdId`, and deletes the empty solo household.
   - **Already paired**: rejected. The cap is 2 and pairing is permanent in v1 (no leave/unpair).
4. Filling a household deletes every other outstanding `PENDING` invite for it.

**Single-use is enforced by a conditional write**, not a read-then-write:
`updateMany({ where: { code, status: 'PENDING' }, data: { status: 'ACCEPTED', … } })`. A count of
zero means someone else redeemed it first. Don't "simplify" this into a find-then-update.

## Member colors

`src/lib/members.ts` holds two colors: the strong and the soft shade of the gradient this device shows. The DB stores a slug
(`"teal"` / `"amber"`, from when they were fixed hues) on `User.color`. The household creator always gets the strong one, the
partner the soft one, so each avatar matches that person's part of a bar. `Backdrop` sets the shades as CSS variables, so a page
without it shows Dusk's. `MemberAvatar`
(`src/components/MemberAvatar.tsx`) shows whose something is. Use it for budget attribution and
split rows instead of building another badge.

## Rules the code can't show

**Dates and money**

- `Transaction.date` is a `@db.Date`, so month ranges are built in UTC. Local getters put the first and
  last day in the wrong month. The exception is "today" (`currentMonth()` and the spend pace), which is
  local on purpose. Months are 1-based everywhere.
- Pages render in the browser only (`AppShell`), because the server's clock may be on another day and
  break hydration.
- For the same reason the server loads last month when the month asked for is current a day either side of now
  (`maybeCurrentMonth`), and the browser decides whether to show it.
- Sum and compare money in integer cents (`toCents`, `sumMoney`), never as floats.

**Budgets and splits**

- Both people have the same budget lines: same names, same nesting. Amounts, limits and income are
  per person. A split finds the other person's line by its path, so adding, renaming or deleting a line has to
  change both budgets. `matchBudgetLines` adds whatever either person is missing.
- A line's first child takes over the line's amounts, moved savings and yearly limit, in both budgets
  (`moveToFirstChild`), because nobody can edit them on a parent. Deleting a category's last line gives them back
  (`returnToParent`). Charges stay filed on the parent, and a parent with its own charges counts as one line.
- A budget never stores what was spent. Spend is always summed from `TransactionSplit`.
- A transaction's splits sum to its full amount, or it has none (no category yet). With two people, a charge
  is filed only once it has splits and `shared` is decided. `replaceSplits` replaces them
  all at once and must run inside the caller's `$transaction`, after `lockCharges` and before reading the charge. Without
  the lock, two people saving at once leave two sets of splits.
- `shared: null` means the split is undecided, `false` means all on the payer. Undecided is not zero.
- `buildBudgetTree` is the only roll-up. A parent's budget is the sum of its children, but its spent is its
  own splits plus theirs, so charges filed before it had children still count.
- Renaming a line to a name only the other person has pairs the two up. Changes to lines run under `lockLines`, so two
  people can't add the same line twice.
- File only into leaves outside a savings subtree. Changing the split of a charge filed on a parent keeps it there. A savings row holds a typed transfer for that month.
- `getBudgetMonth` and `getDigest` seed a default tree for someone who has none, since a new person lands on Briefing. A read that must not write checks first.
- Lines cover each other. Over is red only when the whole month is over, and nothing carries into the next month.
- A month's over is covered by unbudgeted income, then savings not moved yet from the bottom of the list, then
  existing money. What is left over goes to Emergency Fund, else the last savings line without a yearly limit.
  This rule lives in `src/lib/closing.ts`.
- Income is before the 401k, because the 401k is also a budgeted savings line.
- When deleting budget nodes, delete splits by transaction, not by node: removing one person's half leaves
  the rest summing to less than the charge.
- Order transactions with `id` last. A bank sync gives a whole batch the same `createdAt`, and ties reorder
  after an update.

**Briefing**

- While Briefing asks which charge a note is for, those charges are held out of "Approve all". Otherwise one
  could be filed without the split its note asked for. `approveCharges` checks this again, and that the note and amount are
  what the page showed, because the page may be old.
- Undo skips a charge whose category, split or amount is no longer what was approved: the other person changed it.
- A joint charge has no payer, so a suggested split is saved as if the household's first member paid and turned around
  for the other (`convertPercent`).
- Buttons that file a charge skip clicks with `e.detail` of 2 or more. The filed group collapses, so the
  second half of a double-click would land on the next group's button.
- `src/lib/updates.ts` decides which financial updates show, and holds every threshold. An update is a sentence, a
  reason, a picture and at most one button, built on `UpdateShell`. The first three show; the rest are behind a button.
- A card credit in its last 7 days comes first, but only if its owner paid for that kind of thing in the past 3 months.
  `kindsOfLine` (`src/lib/lineKinds.ts`) reads the kind from the budget line's own name, never its parent's. Lyft Bikes are not rides.
  It must be on the Perks tab and confirmed as turned on.
- A charge that comes once a month, like rent, is not still to come once this month's has posted, even if it posted early.
- The server works updates out for every day it could be for the reader (`possibleToday`), and the browser picks its own.
- `getDigest` seeds a budget for both people, so a charge can always be split.
- Last week shows until Wednesday because weekend charges post late.
- `/kitchen-sink` shows every Briefing component in development and is a 404 in production. Add new ones there, and new pictures to
  its Pictures section.
- Every update and group has a picture beside it (`Beside`), from `briefing/pictures`. The picture never holds a fact the sentence or reason
  leaves out, because `Picture` hides it from screen readers and gives them one line instead.
- The month line adds up each day's charges (`daily`), without savings, so it ends on the same number as the budget. It stops at the
  reader's today.
- The circles beside a split question show how often each split was used, not in what order, so never call them "the last 5".

**Refunds**

- `Transaction.amount` is what counts: the bill less `refund`. A refund counts in the month of the purchase, so it can change a
  past month. Use `amount + refund` when you need the price, as subscriptions do.
- Marking a refund as expected takes the money out at once. `refundSince` says it is still coming, and what is awaited is
  `refund` less the refunds applied. Briefing asks after 30 days.
- A fully refunded charge has an `amount` of 0 and counts as filed even with no splits. Its splits stay at 0, with the shares in
  `refunded`, so that a refund that never comes can be put back exactly. Skip splits of 0 when counting charges.
- A bank refund changes nothing until a person applies it on Briefing. `matchesFor` only offers charges by the same payer, and
  a refund that fits no charge, such as a card's statement credit, is saved but never shown.
- Banks linked before refunds were kept have a cursor past them. `readRefunds` reads the last 60 days once, and takes
  only refunds, because reading charges again would bring back deleted ones.

**Transactions**

- The page is for reading. Approving a charge happens on Briefing or through an agent, never here; the details
  panel edits charges that are already filed.
- Search ignores the month and stops at 200 rows. The count and total beside it cover every match.

**Accounts page**

- Everything about an account opens in one place: the side panel, or a bottom sheet on a phone. Nothing opens inside the list.
- The panel shows net worth over time until an account is picked, then only that account. It leaves out whose accounts they are,
  because the person switch shows that, and when each bank last synced, because a bank that fails says so above the list.
- On a phone net worth leaves out what it's made of, because the list right below has the same totals.
- The list shows whole dollars and says when a balance was updated only if it is old. The details show cents.

**Accounts entered by hand**

- `ManualAccount` is for accounts Plaid can't reach. `getAccounts` returns them with the linked ones; `typedAt` is
  set only on these, and is what makes a balance editable.
- Balances are typed as positive amounts. `signedBalance` makes a credit card negative, as Plaid balances are.
- "Balance hasn't changed" saves the same balance again, to move the date it was last checked.

**Balance history**

- `saveBalances` (`src/server/balances.ts`) saves the whole household's balances for the day, replacing any saved
  earlier that day. It runs after a sync and after any edit to an account entered by hand, so the last one of the day wins.
- Days are UTC, because the server doesn't know the reader's time zone. An evening in the US counts as the next day.
- `AccountBalance` rows outlive their account, so the days it was counted on stay known. Net worth over time
  must leave out the same types `getAccounts` does: loans are saved but not counted.
- Adding or deleting an account isn't a gain or a loss, so `src/lib/netWorth.ts` shifts the earlier days by its balance and the page
  says so. The saved rows don't change. Deleting an account entered by hand after linking the same one therefore counts it once.
- The last day on the chart is always the balances on the page, not the saved row, and a saved day after the reader's today is left out.
- A day nobody opens the app has no rows. Don't sync from a timer inside the server: Cloud Run can stop its CPU between
  requests, which leaves a bank claimed but not synced. A scheduled sync has to arrive as a request.

**Subscriptions**

- The page lists what someone could cancel, not rent or utilities. It is in the sidebar, and on phones it opens from Budget and Briefing.
- `src/lib/subscriptions.ts` works out the next date, price and last charge from the charges each time. The saved row is only
  the starting point, so a new charge needs no write. It depends on today, so it runs in the browser.
- A charge belongs to a subscription when the payer and a statement name match, it came 4 days early to 10 days late, and
  its price is within half. Each charge counts once, so two subscriptions from one company stay apart.
- Past 10 days late the charge is missing, and the row says so. "Still paying" sets `unseen`: dates then move on by themselves.
  It keeps the statement names, in case charges show up again. Changing the names or the date clears it.
- `billDay` keeps the 31st through short months. Editing keeps it unless the date changed.
- A subscription counts only from its first charge on. A price nobody knows is left out of totals, and the page says so.
- Groups are ordered by yearly cost, counting what was cancelled today, so marking one cancelled doesn't reorder the list under the reader.
- A price typed by hand is not a price change. Only two different charges are.
- Marking one cancelled changes nothing at the company. The app never claims it does.
- Briefing warns 5 days before a yearly renewal, to the payer and to whoever shares it. "Show more" never hides these.
- A budget line whose name has the word "Subscriptions" follows them (`subscriptionsLine`): its budget is that person's share of
  what is due that month. A typed amount replaces it for one month, and clearing it (`budget: null`) goes back.
- `inBudget: false` keeps a subscription out of that line because another line covers it. Budget's side panel still counts it.
- `saveExpected` saves the current month's amount after a sync and after any edit to a subscription, so past months don't change
  with later prices. "Current" is UTC, as for balances.
- Copying another month's or person's amounts skips that line. A month where nothing else is planned still counts as `empty`.
- `since` is when a subscription first charged. Without it, one with no statement name would leave the current month once its date passes.

**Plaid**

- A positive amount is money out. Money in is kept as a `Refund` unless Plaid files it under pay, transfers or loan payments
  (`NOT_REFUNDS`).
- Pending charges are skipped: their amount and id change before they post.
- Save a sync cursor only after its writes commit, or a failed sync loses charges.
- No page calls Plaid. Accounts reads the balances and holdings the last sync saved, so nothing else needs caching
  or invalidating. Use `accountsGet`: `accountsBalanceGet` is billed per call and limited to 5 a minute per bank.
- `useBankSync` syncs in the background when a bank's `nextSyncAt` has passed: an hour after a sync, 10 minutes after a
  failure, 2 minutes while Plaid is still loading a new bank. The server checks it again, and moving it forward is the
  claim that stops two tabs syncing one bank together.
- Banks sync independently. A failure is saved in `PlaidItem.syncError`, never thrown, so it can't stop the others.
- Never log or rethrow an error from the Plaid client. It holds the request, with the secret and the bank token. Call
  Plaid through `plaid()`, which logs only the safe fields.
- A credit card's `current` is what is owed, so negate it. Its `available` is the remaining limit, not a balance.
- `investmentsOnly` decides whether to fetch holdings, since Plaid mislabels some brokerage accounts. That
  call may fail for an account with none, which is fine.
- "Sign in again" opens Plaid's update mode, which keeps the bank's id, token and cursor, so nothing comes in twice. Never
  fix an expired login by linking the bank again: that makes a second copy with new charge ids.
- Update mode leaves the redirect URI out, because no page here can finish a redirect. Banks open in a pop-up instead.
- `linkPlaidItem` refuses an account that is already connected, by bank, type and mask, before it trades in the public token.
- Leave the redirect URI unset locally. Plaid rejects any that isn't https and registered.

**Auth**

- The `homebase.invite` cookie must stay `sameSite: 'lax'`; `'strict'` drops it on the way back from Google.
- `AuthSessionProvider` looks unused but renews the login. Pages can't set cookies, so without it everyone is signed
  out 30 days after signing in, however often they use the app.
- Move a user off their household before deleting it. The delete cascades to its members.
- In `action()`, `requireHousehold()` stays outside the `try`: `redirect()` works by throwing.

**Known shortcuts**

- Two simultaneous first loads can seed a budget twice.
- Income has no month, so changing it changes past months' results.
- A joint charge files to whoever clicked.
- A synced charge that later goes pending or drops to zero is left as it was, not removed.

## Cards and Points

Cards, perks and points are the Perks, Best card and Points tabs on Accounts, the expiring credits on Briefing, and the card and points
tools for agents. This is the second version. The first was deleted; its code is in git history before the commit "Remove Cards and Points".
Both use the same tables (`CreditCard`, `Perk`, `PerkCredit`, `PointsProgram`, `PointsRedemption`), which still hold real
data from the first, so never delete or rewrite old rows. Deleting a model makes the next
`prisma migrate dev` drop its table: only do that when asked to.

- A perk's terms live in code, in `src/lib/cardCatalog.ts`. When a row has a `catalogKey`, read its terms
  from the catalog, never from the row. Old rows have no `catalogKey`.
- Every perk needs a `source` and the `checkedOn` date someone last read it. Prefer the issuer's page. When terms change,
  edit the perk and its date, but never its `key` or the card's `slug`: saved rows point at them.
- `brief` is what Briefing says about a credit: its short name, and how to use it in a few words.
- `amount` is for the whole period. `uses` splits it evenly, and what one use leaves of its share is lost. Without
  `uses`, it can be spent over any number of purchases.
- `setUpBetween` picks between perks that replace each other, by when the person turned the membership on: DoorDash is
  monthly or quarterly on United and Aeroplan cards, never both. `yearlyOptIn` means last year's opt-in no longer counts.
- `sharedLimit` marks perks that don't add up across one person's cards: one DoorDash account uses one card's credits at a time.
- A credit that needs a membership names it in `setUpWith`, so its set-up date is the `enrolledAt` on the membership's row.
  Find that row with `setUpKey`, never the credit's own key.
- Using a perk nobody said was set up is allowed: the use proves it was, so it saves the date. Undoing the use keeps that date.
  A perk with `setUpBetween` is the exception: a use doesn't prove which version the card has, so the use is refused
  until the date is saved, unless only one version is possible.
  Both versions share their uses, so correcting the date doesn't bring a used credit back.
- Changing or clearing which card an account is only unlinks the old `CreditCard` row, and choosing that card again brings
  its uses back. Unlinked cards are not listed: old rows may be cards nobody has anymore.
- Leave out perks that must be earned by spending or by a number of rides. Nothing records when they were earned.
- `LAST_USE` counts four years from the last credit. `ONCE` is a membership to turn on by `endsOn`, not a credit.
- The Perks tab lists what is left, by the day it ends (`src/lib/perkList.ts`). A credit whose membership isn't on is hidden,
  and the membership stands in for it.
- DoorDash is listed on one card per person and Instacart on one per household: the card whose membership was turned on last, else
  the one worth most. For DoorDash, a card whose credit was used this period comes first.
- The Global Entry fee is one row per person, whichever of their cards has it. "Use" on the Perks tab saves it on the first of them, in
  a card's details on that card, and one use on any card hides it everywhere.
- A card's details list the same perks as the Perks tab, but only for that card (`perksOf`). They also list what was used and which
  memberships are on, even when DoorDash or Instacart now counts on another card, because nowhere else can undo or correct those.
- What a card gave back (`cardFee`) is every dollar recorded since its last yearly fee, old rows included, or over the past 12 months when
  nobody saved its opening date. A Global Entry use counts for the card it was saved on, which may not be the one that paid.
- Cards are named on the Perks tab from a guess (`guessProduct`). Nothing is saved until the person confirms it.
- `CreditCard.plaidAccountId` is `PlaidAccount.id`, not Plaid's own `account_id` that `PlaidAccount.plaidAccountId` holds.
- What a card earns is `earning` in the catalog, read from the issuer's page like the perks. Every card earns 1 on the rest, so that isn't written there.
  When a rate changes, end the old one with `endsOn` and give the new one a `startsOn`.
- A kind of purchase earns the best rate for itself or a broader kind (`BROADER` in `src/lib/earning.ts`): a Lyft ride is also a rideshare
  and travel. A rate for a narrower kind never counts for the broader one, so look up `lyft`, not `rideshare`, once the store is known.
- `POINT_CENTS` only ranks cards. Never show it as what someone earned or what their points are worth to them. Ink Business Cash is
  ranked at the Chase rate because its points can move to a Sapphire card.
- A spending `limit` is text to show. Nothing counts what was spent toward it, so a card can rank first after its limit is reached.
- The 3% category on Customized Cash is a choice the person made at the bank. The catalog has online shopping, which also covers internet, phone
  and streaming; if they change it, edit the catalog. The first-year 6% is left out, because nothing says whether it applies.
- `src/lib/lineKinds.ts` reads a budget line's name two ways: `perks` decides which credits Briefing shows, `earning` which cards to compare.
  A change to one must not change the other.
- A budget line can't tell Amazon from other online shopping. `rankKinds` lists Amazon apart only when the best card or its rate differs there, and never
  lists shopping in a store, where no card earns more than usual.
- The Best card tab (`src/lib/bestCards.ts`) covers one person, the viewer when Everyone is selected. A budget line whose cards all earn the usual
  rate falls under "Everything else", and a line under another is listed only if it adds a kind. It reads lines without seeding a budget.
- Cards that tie stay in catalog order (`ownedProducts`), so the page and agents name the same one.
- A points balance is the saved number less the redemptions dated on or after `balanceAt` (`balanceNow` in `src/lib/points.ts`), so a change to
  a redemption never touches the program's row. `balanceAt` holds the reader's day at midnight UTC.
- Typing a balance adds back what is already logged from that day on, because the bank's number has it off already. So the saved number can be
  higher than the typed one.
- An old program has no `balanceAt`. Its balance shows as "date unknown" and no redemption comes off until someone types it again: the first
  version already took its redemptions off. With a `catalogKey`, no `balanceAt` means no balance was typed yet.
- Points programs come from the cards someone has. The row is saved on first use with the id the page already gave it,
  `<ownerId>:<catalogKey>`, so nothing on screen loses its program. An old row counts as a known program only if its name is exactly one of
  that program's names (`programKey`), and it keeps its own name.
- Editing a redemption leaves its `cashPrice` and `ownerId` alone, and Undo after a delete brings them back. The page shows neither.

## MCP server

`/api/mcp` lets an outside AI agent check card perks before buying something, clear the transaction inbox, answer
spending questions, set budgets and keep points up to date. **Homebase itself never calls an LLM.**

- `src/app/api/mcp/route.ts` holds tool definitions only. The work happens in `src/server/`
  (`inbox.ts`, `agentCards.ts` and `agentPoints.ts` for reads; `briefing.ts`, `agentWrites.ts`, `bills.ts`, `notes.ts`, `subscriptions.ts`,
  `fileTransactions` in `transactions.ts`, and the writes in `agentCards.ts` and `agentPoints.ts`).
- People say only "order more Celsius", so the server instructions and the `check_purchase` description are what make an
  agent look for perks at all. Keep both saying to call it before any order, and to wait for the person's choice.
- `check_purchase` returns perks at stores nobody named, because that is its point. For perks, `stores` only breaks ties.
- It returns one perk per person for DoorDash or the same membership on several cards, and none once any of those
  cards has used it in the credit's current period. Instacart is one card per household: the card whose membership was turned on last, else the best one.
- A membership can end after its on-date was saved, so its credits still come back with `needs` and `setUpOn`.
- Keep the server instructions and each tool description under 2,000 characters: some clients cut them off at 2,048.
- `bestCards` in its answer names each person's best card at the stores given, else for the kinds. It assumes an online order unless `inStore`,
  because cards earn differently in a shop. A perks token gets it too, so it holds only card names and rates.
- `use_perk` is only for an order that was placed, never one that is staged. Agents retry after a timeout, so a use with
  the same perk, day and amount is refused unless `another` is true. Two lounge passes in one day are real, so it can't be a flat no.
- `log_redemption` is only for points really used, never ones being considered. A retry is refused as for `use_perk`: same program, day and
  points, unless `another` is true. The page has no such check, because a person sees the list.
- After a redemption, agents log it first and then save the balance. The other way round, one dated that day comes off twice.
- `delete_redemption` has no undo, and logging it again would lose an old row's `cashPrice` and `ownerId`. So agents send people to the page
  to correct one.
- Agents must confirm a discount at checkout, except a `statement` credit, which never shows there.
- `propose_transactions` saves suggestions without asking; a person approves them on Briefing. It must
  never file a charge. `file_transactions`, `set_budget` and `save_subscriptions` are only for
  what the person approved in chat.
- `get_subscriptions` gives each share for whoever does not pay, which is also how `save_subscriptions` takes it.
- `add_transaction` is only for charges no bank reports. It leaves the charge waiting on Briefing.
- `save_bill` is for a utility bill no bank reports, such as one from a building. The agent reads the bill; Homebase gets the numbers, never the
  image. Each line is its own charge, because approving and editing assume a charge has one category.
- `save_bill` saves all lines or none. It refuses a second bill for the same budget lines in one month, unless `another` is true, and any
  company whose charges a bank reported in the past 6 months.
- `save_note` keeps what someone said about a purchase until the bank reports it (`src/server/notes.ts`). The
  agent does the matching; Homebase has no matching rules. A matched note moves to `Transaction.note` and its
  `PurchaseNote` row is deleted.
- Only filed charges count in budgets (`filedWhere` in `budget.ts`). Any new spending query needs that filter.
- Every tool gets its `Viewer` from the bearer token (`src/server/mcpAuth.ts`), never from an
  argument. `requireHousehold()` reads the browser session and doesn't work here.
- `MCP_TOKENS` holds `<token>=<email>` entries separated by commas, each with full access. `<token>=<email>:perks` limits
  one to card perks, for a shopping agent run by someone else. Any other ending rejects that token. Empty rejects everything.
- A tool is in `registerPerkTools` only if a perks token may call it; put every other tool in `fullHandler`. A perks
  token must never get back an email, a charge, points, or the description of a recorded use.
- Tool inputs are `z.strictObject`: a misspelled `partnerPercent` must fail, not be ignored.
- Never return `PlaidItem` fields; the row holds the bank access token.

## Styling

Material UI v9 on Emotion. No Tailwind. **Read `DESIGN.md` before writing UI**: it holds every color,
type style, radius, spacing step, shadow and duration, and says when to use each. To add or change
one, edit `DESIGN.md` and run `pnpm ds:theme`, which regenerates `src/lib/tokens.ts`. Never edit
`tokens.ts` by hand; `src/lib/theme.ts` only wires the tokens into MUI.

Before using or building a component, read the `<Name>.meta.ts` files next to the ones in
`src/components`. **After editing UI code, run `pnpm ds:validate` and fix what it reports.** Claude Code
runs it by itself after every edit; other agents have to run it. `ds-baseline.json` is empty: every
error is a new one, so fix it rather than adding it there.

`AppRouterCacheProvider` must stay above `ThemeProvider` in `src/app/layout.tsx` or you get hydration
class mismatches.

## When something looks off

- **`pnpm install` fails on `DIRECT_URL`, or `pnpm build` reports implicit `any` errors on a fresh clone** →
  `prisma generate` needs `DIRECT_URL` set, and the build needs `DATABASE_URL`. With no `.env`, set both to
  the placeholder in `Dockerfile`; nothing connects at build time.
- **Type errors after editing a Prisma model** → run `pnpm exec prisma generate`.
- **Prisma CLI error about `url`/`directUrl`** → removed from `datasource` in Prisma 7; they belong
  in `prisma.config.ts`.
- **MUI styles flash unstyled / hydration class mismatch** → `AppRouterCacheProvider` must wrap the
  app above `ThemeProvider`.
- **A signed-in user sees an empty app right after pairing** → something is reading `householdId`
  off the JWT instead of the database.
