# Developer Decisions — 2026-12-09 (Feature 009)

This log records the decisions that define feature 009, the campaign 004 S.H.I.E.L.D. Tech
assistant. They are incorporated into `specs/009-campaign-004-shield-tech/spec.md` and
`plan.md`; they implement the campaign distribution rule and do not change it.

| ID | Decision | Rationale |
|---|---|---|
| D-33 | Replace the free S.H.I.E.L.D. Tech dropdown with an assisted draft that follows the campaign rule (deal 3 random upgrades, choose 1). | The dropdown cannot express the physical distribution and leaves the campaign rule to manual bookkeeping. |
| D-34 | Serve players in ascending order from one shared pool; only chosen cards leave the pool, and unclaimed offers return to it. | Matches the physical deal and keeps the 8-card catalog valid for 1–4 players without duplication. |
| D-35 | Allow each player to choose one card or none; declining returns the 3 offers to the pool. | The campaign text says the player may add one, so a decline must be representable without inventing a rule. |
| D-36 | Allow unlimited rerolls before confirmation and persist only the confirmed card; offers are ephemeral. | The reroll is a randomness aid, and persisting offers would invent data the campaign contract does not define. |
| D-37 | Keep the assistant reopenable while the run is active; changing a choice returns the previous card to the pool, removes the new one and recalculates later offers. | The card can be added later, so a wrong choice must be correctable without hand-editing stored data. |
