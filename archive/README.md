# archive/

Retired code and engineering documents, kept as the paper trail. Nothing in
here is served (`.vercelignore`), linted (`eslint.config.mjs` ignores
`archive/**`) or tested. Git history is the real backup; this directory
exists so the story is readable without archaeology.

| Folder | What | Retired |
|---|---|---|
| `2026-09-01-self-host-pivot/` | The hosted-era control plane: `/app/*` portal, billing, invitations, pricing, the join/open/paid doors, mineral claim. Crads-AI became free, self-hosted and open source that day. | 2026-09-01 |
| `2026-09-01-account-retirement/` | App sign-in handoff (`app-login`, `app-handoff`, JWKS, `app-token`) and the directory client. The desktop app stopped needing a crads-ai.com account. | 2026-09-01 |
| `2026-09-01-open-download/` | The beta password gate that once sat in front of `/download`. | 2026-09-01 |
| `engineering/superpowers/` | Design specs, plans and reviews from the coaching-site era (May to Aug 2026). | 2026-09-09 |
| `engineering/audit/` | The UI-audit loop (rubric, loop prompt, ledger) that hill-climbed the coaching pages. | 2026-09-09 |
| `engineering/prepaid-booking.md` | A prepaid-booking design note that names a real client. | 2026-09-09 |
| `2026-11-12-book-index/` | `book/index.html`, the "All booking options" page. Sam: one pricing page is enough; `/offer` lists every offer with its outcome and button, and `vercel.json` redirects `/book` there. | 2026-11-12 |
| `2026-10-21-roadmap-front-door/` | `door-catalogue.png`, the annotated app screenshot from the software-first homepage. The homepage now sells the AI roadmap to small-business owners (bd session 21 Oct); the old page is in git history. | 2026-10-21 |
| `2026-12-05-pre-rebrand/` | The Crads AI versions of every page the Restless Optimist rebrand replaced (home, About, offer, membership, booking, the Writing page, Referrals, the small pages; the essays, guides, letter issues and certificates are in `_src/`, still in use as sources), as they were on `main` at `ecb0db1`. The business moved to restlessoptimism.com and crads-ai.com became the software's site; the new essay, guide, letter, booking and certificate pages were generated from these word for word. README inside. | 2026-12-05 |
| `2026-12-06-crads-leaf-logo/` | `favicon.png`, `favicon.ico` and the share card `og-card.png` (added 7 Dec) from when Crads-AI used the circuit-leaf. The leaf is Restless Optimist's alone now and Crads-AI's mark is a faceted stone (`lib/img/crads-stone.svg`; Sam, 6 Dec). README inside. | 2026-12-06 |
| `2026-12-08-membership-retired/` | The membership: its page and welcome page (`membership/`), the founding-price checkout (`api/membership.js`, `lib/membership.js`) and its test. Sam took the membership off the site on 8 Dec ("Take it off now"); the weekly members' call ends after 17 Dec. Setups now come with 30 days of Slack support, and `vercel.json` sends `/membership` to `/offer`. No one held an active membership subscription. The webhook's no-op branch for membership checkouts stays. | 2026-12-08 |

Deleted outright on 2026-09-09 rather than archived (git has them): six
publicly served `*.html.bak` files, three one-off KV backfill/seed scripts
(one carried client data and none had their dependency installed), the
`book/ea-basic-build` tombstone and the three meta-refresh stubs
(`onepager`, `build`, `build-onepager`; `vercel.json` already redirects).

Deleted outright on 2026-09-11 (offer v5): `book/working-session.html`, the
90-minute Working session page; `vercel.json` redirects it to
`/book/walkthrough`, the two-session product that took its price.
