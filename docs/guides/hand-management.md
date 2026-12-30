# Hand Management

[Documentation](../README.md) · [Getting Started](getting-started.md)

As GM, open **Game Settings → Configure Settings → PF2e Patchwork → Combat & Movement**
and enable **Hand Management**. This optional rule starts off in v1.2.0.
It applies to both the GM and players controlling characters.

## Where to make your choice

Under **Combat & Movement → Hand Management Display**, each player and GM
can choose how to handle full hands on their own client. You can change this
for your next draw without reloading. Only the GM can enable the rule.

- **Chat** is the default. A temporary card appears just above the chat
  input. Only you see it. It disappears when you finish and leaves your
  draft intact. The card creates no message in chat history. PF2e can
  still announce your completed action as usual.
- **Dialog** opens a separate window with the same choices.

If chat is hidden or unavailable, Patchwork opens the dialog. If you
close chat while deciding, your selections carry over. You can still
cancel without moving any items.

## Drawing an item or changing grip

Try drawing a potion while holding a sword and a steel shield. If your
hands are full, Patchwork asks which item to move. Choose **Stow in Backpack**
for the sword and select **Apply and continue**. Patchwork stows the sword
and draws the potion for you. You still decide when to drink it.

Each row starts at **Keep held**. Choose one or more changes until the
counter shows enough hands for the draw or grip change. For example, a
greatsword might need both hands.

| Choice | What happens |
| --- | --- |
| Hold in one hand | Frees one hand on an item held in two. You might need both hands to wield it again. |
| Put away (worn) | Frees the item's hands without needing a container. |
| Stow in … | Moves the item to the named pack. Only worn, top-level containers that stow items and stay in place are listed. |
| Drop | Marks the item as dropped in PF2e. It remains in the inventory. Dropping an invested item ends its investment. |

Lower a raised shield in PF2e before trying to put it away. You can also
leave it raised and choose another item.

**Ignore once** discards every selection and lets just this draw or grip
change exceed the limit. The item stays held. The next increase is checked
again. **Cancel** or closing the dialog leaves everything as it was. If the
equipment changes while you decide, check the inventory and try again.

## How hands count

Patchwork uses the character's hand count in PF2e, usually two. A character
with four hands in PF2e can hold four one-handed items. If the count is
missing, Patchwork uses two. A Vanara's **Prehensile Tail** allows certain
Interact actions but cannot hold items, so it adds no grip. There is no
permanent exception to configure.

- Each item counts once, using its current grip. A shield boss shares the shield's grip.
- A standard buckler and items with the free-hand trait, such as gauntlets,
  leave the hand available. PF2e still handles the rules for using them.
- Worn, stowed and dropped items leave your hands free.
- If you start over the limit, you can put items away one at a time.
  Patchwork leaves existing equipment alone until you choose what to move.
- NPCs and familiars keep their usual behavior.

## Crafting with full hands

If PF2e creates an item directly in your hands and there isn't room, Patchwork
keeps the new item in your inventory as **Worn** and warns you. Free a hand
and draw the item when you're ready. There's no need to craft it again.
PF2e still determines the quantity, costs and duration of temporary items.

## Coverage

Use the native PF2e inventory and Actions tab. A single draw or grip change
can open the prompt. Bulk changes are checked together. If the batch would
increase the excess, Patchwork warns you to free hands first.

Patchwork checks changes on the initiating client. Coordinate if two people
control the same character. Separate clients can both act before they receive
each other's updates. Third-party actions that delay or bypass the usual
PF2e item methods or post their own chat messages may behave differently.
If Patchwork cannot confirm a change, check what actually moved before
trying again.
