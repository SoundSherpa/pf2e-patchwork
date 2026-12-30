# Alchemist Vial Reminder

[Documentation](../README.md) · [Getting Started](getting-started.md)

As GM, open **Game Settings → Configure Settings → PF2e Patchwork →
Combat & Movement** and enable **Alchemist Vial Reminder**. It starts off
and takes effect when you save. If another module also reminds alchemists,
use one reminder at a time to avoid duplicate whispers.

**Also Whisper Vial Reminders to the GM** appears directly below the
main setting. It starts off. Turn it on to include Foundry's active GM
in new whispers. It has no effect while reminders are disabled. Changing
it leaves existing chat cards and accumulated time alone.

## Refill from chat

When the world clock advances outside combat, the alchemist receives a
private chat card showing the time counted, current supply, amount available
and projected total. **Click the green Refill button on your newest reminder**
to add exactly the amount shown. At 1 of 6, **Refill 2 vials** brings you
to 3 of 6. At 5 of 6, **Refill 1 vial** brings you to 6 of 6. Advancing
time alone never adds vials. The button needs no extra setting.

**Each refill is single-use.** Clicking the button disables it immediately,
including in a chat popout. Once PF2e confirms the new total, Patchwork
removes that whisper from your chat and the active GM's chat if copied.
If you add a vial manually, the offer expires but the card stays in chat.
Spending that vial later cannot reactivate it.

Only the newest reminder for that character in your current session can
refill vials. A newer reminder replaces the previous offer. Changing your
vial supply, starting combat or reloading Foundry also ends the offer.
Older cards stay in chat for reference. If Patchwork cannot confirm the
refill, check your sheet before adding any vials yourself. If the refill
succeeds but the message cannot be removed, the button stays unavailable
and the vials are yours.

If several players share a character, only one eligible player gets the
button to prevent a double refill. GM copies are read-only. You can still
use the character sheet. Check the current supply first, especially if
someone else may have added vials.

## How the amount is calculated

Each full 10 minutes allows 2 Versatile Vials, or 3 with **Alchemical
Expertise**, up to the character's current maximum. Two 5-minute advances
count as 10 minutes. A longer jump sends each eligible player at most
one reminder per character.

For example, start at **1 of 6** without Alchemical Expertise and leave
the supply unchanged.

| Advance | Total time | What you see |
| --- | --- | --- |
| 10 minutes | 10 minutes | Add 2 to reach 3 of 6. |
| 10 more minutes | 20 minutes | Add 4 to reach 5 of 6. |
| 10 more minutes | 30 minutes | Add 5 to reach 6 of 6. |
| 10 more minutes | 40 minutes | No new whisper if that same offer is last in your chat. |

One 40-minute jump would offer 5 in a single whisper. If you start at
**5 of 6**, the first 10 minutes offer 1. Further advances stay quiet
while that reminder is last. Once another message reaches your chat,
the next complete interval can remind you again. A changed amount
gets a fresh whisper even if the previous reminder is still last.

## Who gets a whisper

The player must be online. Patchwork checks assigned player
characters and members of the active PF2e party. You need the **Versatile
Vials** class feature and room in the pool. A daily-only pool does not qualify.

Assigned players with Owner permission receive the reminder. For an
unassigned party member, Patchwork uses individual player Owner grants.
Default ownership for the whole table is insufficient on its own.

- **Player only (default).** Each eligible player receives a self-whisper.
  The player needs permission to send whispers. No GM receives a copy.
- **GM copies enabled.** The player with the button includes the active GM
  on the same whisper. Other owners keep their own read-only reminders.
  If an eligible owner lacks permission to send whispers, the active GM
  sends a read-only reminder for that character instead. Use the sheet
  in that case. Other GMs are excluded. If no GM is active, eligible
  players still receive self-whispers. An offline player never generates
  a GM-only reminder.

Patchwork checks the latest card for each player separately. With GM
copies enabled, if two different players each need 1 vial, their GM sees
two whispers after the first 10 minutes. The next 10 minutes stay quiet
for both. A private message to one player can restart that player's
reminder. Chat between GMs won't. There is no public fallback.

If one player receives reminders for two alchemists, both cards appear
in that player's chat. Each can push the other out of last place, so
unchanged reminders can repeat on later advances.

## When time counts

The minutes on each card show time counted when that reminder was sent.
Deleting a card leaves that time intact. Rewinding the world clock clears
it. For example, rewinding to 3:01 and then advancing to 3:11 gives a
fresh 10-minute total. Earlier cards retain their original labels.

- Replenishing or spending vials, changing the maximum or changing the
  recovery rate starts a new calculation. Only the unfinished part of a
  10-minute interval carries over. A full pool clears progress.
- Starting combat clears progress. Combat time never counts. Rewinding,
  resting through PF2e's **Rest for the Night**, disabling the setting
  or reloading also resets progress. A change of sender can allow one
  fresh reminder.
- The world clock treats an ordinary jump to morning like any other
  forward advance. To exclude downtime or a manual clock correction,
  turn the reminder off before the jump and back on afterward.
