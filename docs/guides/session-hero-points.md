# Hero Points

[Documentation](../README.md) · [Getting Started](getting-started.md)

## Multiple Hero Point rerolls

This house rule and reroll receipts start enabled. Each uses a separate
world setting. An existing world keeps any saved choice, including off.
Neither setting enables session resets or Hero Action cards.

1. As GM, confirm **Configure Settings → PF2e Patchwork → Hero Points → Allow
   Multiple Hero Point Rerolls** is checked.
2. Right-click a check in chat and choose **Reroll using a Hero Point**.
3. PF2e replaces the chat card on each reroll. Right-click the newest card
   and choose **Reroll with Another Hero Point**. If the original wins under
   a keep-highest rule, PF2e may offer **Reroll using a Hero Point** again.
   Both paid actions have an **H** icon. Each costs one point, even when
   the earlier result wins. A familiar uses its master's points.

PF2e's three dice icons offer **Reroll and keep the new result**, **Reroll
and keep the lower result** and **Reroll and keep the higher result**. All
three are free. Choosing one ends eligibility for Patchwork's paid repeat.
To simplify your menu, enable [Hide Free Reroll Options](interface-and-presentation.md#hide-free-reroll-options)
under **Interface & Chat**.

PF2e keeps the newest result by default. To keep the best total instead,
use one of these settings if you have the corresponding module. No extra
Patchwork setting is needed.

- **PF2e Workbench → Manage House Rules Settings → Variant Hero Point house
  rules → Use highest roll**. Reload when prompted.
- **PF2e Reroll Settings → Default Reroll Mode → Keep Higher Result**.
- **Outrider's Hero Points → Reroll Rules → Keep the better total**.

With keep-highest enabled, rolling 12, then 18, then 7 leaves you with 18.
If you started with three points and used the **H** action twice, you
should have one left unless a separate rule refunds a point.

The same steps work for PF2e attacks, skill checks, saving throws,
Perception, flat checks, counteract checks, initiative and other standard
checks. This includes spell attacks and actions such as Demoralize.
Use the check's chat card. A separate module's inline save button may
handle rerolls itself.

The extra action requires a visible single-d20 check, permission to replace
the message and spend the character's points, and at least one point left.
It stays hidden for free or Mythic rerolls, checks that roll two d20s and
keep one, private Treat Wounds macro checks and rolls whose audience would
change. Some saves identified by other modules may also be unavailable.

Combat Conductor is optional. If it only recorded the targets of an
ordinary check, you can reroll as usual. When it manages a spell attack,
save or bomb attack, it must approve the repeat, even if the bomb has
no secondary targets. Finish rerolling before rolling damage.

Use the current encounter's card for initiative. On PF2e 8.7.2, check the
tracker after each reroll. It can show a discarded total even when chat kept
the higher one. Patchwork warns the person rerolling when it detects this
on a repeat. The first native reroll and modules that delay rerolls can
skip the warning. If the totals differ, ask the GM to correct the tracker
before continuing. Patchwork does not change initiative.

Finish rerolling before applying damage or healing. Rerolls do not undo
effects. Coordinate with the GM so only one client acts at a time. If
Patchwork cannot confirm a reroll, check the newest card and your remaining
points. For a managed check, have the GM verify the target and kept result
before anyone spends another point or applies damage.

## Hero Point reroll receipts

**PF2e Patchwork → Hero Points → Show Hero Point Reroll Receipts** starts
enabled. The GM can change it independently of the multiple reroll rule.
Reload when prompted.

Hover over an **H** on the latest chat card or focus it with Tab. Each
receipt shows which point you spent, the previous total, the new roll
and the total PF2e kept. With Workbench's **Use highest roll**, a reroll
of 12 against a previous 23 shows **Kept 23**. The next receipt starts
from 23. You can still read the receipts after spending your last point.

Public receipts stay with the card. For private and initiative rolls,
earlier totals are available only to viewers who saw them during the
current session. After reloading, only the latest pair remains available
on these cards. Older cards may show **Earlier totals unavailable**.
Free and Mythic Point rerolls keep their normal tooltips.

## Configure starting amounts

1. As GM, open **Configure Settings → PF2e Patchwork → Session Hero Points — Configure…**.
2. Review the current active party. Opening or refreshing rereads membership.
3. Choose **Include in Reset** for each eligible character and set **Starting Hero
   Points** to 0–3, or **Use Default (N)**.
4. Optionally select **Discard Hero Action Cards on Reset**, then **Save Settings**.
5. In the main settings, enable **Session Hero Points — Enable Resets** and choose
   **Session Hero Points — Default Amount** (default 1).

Eligible party PCs are included by default. Companions require explicit inclusion
and a supported native Hero Point resource; NPCs/familiars without that resource
are not reset targets. Saved per-character amounts and inclusion use actor UUIDs,
not names. For a two-point override, select that character's row and choose 2.
Party removals do not erase saved preferences; returning characters retain them.

**Included with 0** means reset that character to zero. **Excluded** means leave
both their points and cards unchanged. The default option displays the current
world default; explicit character amounts take priority. Long rosters scroll.

This window contains settings only. Opening, refreshing, saving, or canceling it
never resets points or changes cards. Save drafts before launching a reset: the
reset uses saved configuration. Reloads and reconnects never reset resources.

## Run a confirmed reset

1. Open the active **Party Sheet** and click **Reset Session Hero Points**.
2. Review the included characters and resulting amounts in the confirmation.
   Cancel if anything is wrong; canceling submits no reset.
3. Confirm once, then review the result and any card-operation warnings.

The Party Sheet button opens confirmation directly, not configuration. A later
intentional reset requires fresh confirmation, without a visible session ID.
Already-correct point totals skip unnecessary actor updates but remain eligible
for optional card discarding. Patchwork checks that each update took effect
before discarding cards. A cancelled or ineffective update leaves that hand alone.
Changing the active party or discard setting while points are being saved also
stops the pending discard. Review partial results before trying again.

## Optional PF2e Toolbelt cards

The saved discard checkbox exists only inside Session Hero Points configuration.
With the supported active PF2e Toolbelt Hero Actions contract, each eligible included
character's existing hand is discarded in one awaited provider batch after a
successful or already-correct point reset. Included zero-point characters also
have their existing cards discarded. Disabling the option leaves hands alone.

Patchwork **does not draw replacement cards**. Players draw them through PF2e
Toolbelt's normal controls, using its selected deck and configured card-count mode.
Patchwork neither selects a deck nor assumes a deck name, UUID, or result count.
Discarding does not require deck preflight. Provider messages may appear.

If Toolbelt is absent, disabled, or incompatible, normal Hero Point updates remain
available and hands are skipped. Read [compatibility](getting-started.md#compatibility)
for the supported provider contract. A card failure does not roll back updated
Hero Points. Inspect uncertain hands, including after reload, before retrying.

## Optional macro

Expand **Optional Reset Macro** in configuration and copy the displayed code into
a Script macro on the Macro Hotbar. It calls the same `resetSessionHeroPoints()` API
as the Party Sheet button, with the same GM checks, confirmation and safeguards.
`openSessionHeroPoints()` opens configuration only. Existing user macros are not
edited. Use one reset method per intended operation to avoid resetting twice.

## Interrupted operations

Only the elected active GM executes resets; other GMs can configure settings.
Local duplicate clicks/overlapping requests and stale confirmations are guarded.
These are **not atomic locks across tabs or disconnected clients**. Coordinate
between GMs; do not deliberately run simultaneous resets from multiple clients.

If **Review Interrupted Reset…** becomes available, stop other reset windows and
inspect resources/hands first. The separately confirmed recovery clears the guard
only; it changes no points/cards and does not replay possibly completed operations.
Any subsequent reset needs a new preview and confirmation. Submitted document
requests can finish late; Patchwork never automatically retries uncertain discards.
