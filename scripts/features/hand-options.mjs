// Use PF2e's prepared capacity. A tail that only permits Interact actions
// does not automatically grant an additional grip.
export function handLimit(actor) {
  const count = actor.system?.hands?.max?.value;
  return Number.isSafeInteger(count) && count >= 0 ? count : 2;
}

// PF2e's handsFree omits all shields. Its handsReallyFree includes gauntlets.
// Count the actual grip of each top-level physical item, never its subitems.
export function grip(item, equipped = item?.system?.equipped) {
  if (equipped?.carryType !== "held" || equipped.handsHeld === 0) return 0;
  if (item.system?.traits?.value?.includes("free-hand")) return 0;
  if (item.type === "shield" && item.system?.baseItem === "buckler") return 0;
  return equipped.handsHeld === 2 ? 2 : 1;
}

export function occupied(actor) {
  let total = 0;
  for (const item of actor.inventory.values()) total += grip(item);
  return total;
}

// Foundry accepts both expanded and dotted changes. Project the entire batch
// against the inventory once, so a swap works in either order.
export function gripChanges(actor, updates) {
  const changes = new Map();
  for (const update of updates) {
    const equipped = update?.system?.equipped ?? update?.["system.equipped"];
    const carryType = update?.["system.equipped.carryType"] ?? update?.system?.["equipped.carryType"] ?? equipped?.carryType;
    const handsHeld = update?.["system.equipped.handsHeld"] ?? update?.system?.["equipped.handsHeld"] ?? equipped?.handsHeld;
    if (carryType === undefined && handsHeld === undefined) continue;
    const item = actor.inventory.get(update._id);
    if (!item?.system?.equipped) continue;
    const next = changes.get(item) ?? { ...item.system.equipped };
    if (carryType !== undefined) next.carryType = carryType;
    if (handsHeld !== undefined) next.handsHeld = handsHeld;
    changes.set(item, next);
  }
  let delta = 0, increasing = false;
  const releases = [];
  for (const [item, next] of changes) {
    const change = grip(item, next) - grip(item);
    if (change > 0) increasing = true;
    if (change < 0) releases.push(item.id);
    delta += change;
  }
  return { delta, increasing, releases, changes };
}

function release(item, carryType, handsHeld = 0, containerId = null) {
  return { _id: item.id, system: { containerId, equipped: { carryType, handsHeld, inSlot: false } } };
}

// Only offer top-level stowing containers that are staying in place. A pouch
// that does not stow items, a nested bag or the requested item is not a destination.
export function handPlan(game, actor, target, handsHeld) {
  const inventory = [...actor.inventory.values()];
  const held = inventory.filter(item => item !== target && grip(item));
  const bags = inventory.filter(item => item !== target && item.type === "backpack" &&
    item.system.stowing === true && !item.system.containerId && !item.isInContainer &&
    item.system.equipped?.carryType === "worn");
  const limit = handLimit(actor), count = occupied(actor);
  const loc = key => game.i18n.localize(`PATCHWORK.Hands.${key}`);
  const items = held.map(item => {
    const hands = grip(item);
    const raised = item.isRaised || item.shield?.isRaised;
    const options = [{ label: loc(raised ? "Raised" : "Keep"), free: 0 }];
    // Let PF2e lower an active shield and clean up any associated cover first.
    if (!raised) {
      if (hands === 2) options.push({ label: loc("OneHand"), free: 1, update: release(item, "held", 1) });
      options.push({ label: loc("Wear"), free: hands, update: release(item, "worn") });
      for (const bag of bags) {
        options.push({ label: game.i18n.format("PATCHWORK.Hands.Stow", { container: bag.name }),
          free: hands, update: release(item, "stowed", 0, bag.id) });
      }
      options.push({ label: loc(item.isInvested || item.system.equipped.invested ? "DropInvested" : "Drop"),
        free: hands, update: release(item, "dropped") });
    }
    return { id: item.id, name: item.name, hands, options };
  });
  return {
    target: target.name, limit, occupied: count, items,
    required: count + handsHeld - grip(target) - limit,
    original: { id: target.id, grip: grip(target), carry: target.system.equipped.carryType,
      container: target.system.containerId, invested: target.system.equipped.invested }
  };
}

// Interpret indices against freshly computed options. A one-time override
// always discards any proposed stows, drops or regrips.
export function selectedReleases(plan, answer) {
  if (answer?.ignore === true) return [];
  if (!Array.isArray(answer?.choices) || answer.choices.length !== plan.items.length) return null;
  const updates = [];
  let free = 0;
  for (const [index, row] of plan.items.entries()) {
    const choice = answer.choices[index];
    if (!Number.isInteger(choice) || !row.options[choice]) return null;
    const { update, free: released } = row.options[choice];
    if (update) updates.push(update);
    free += released;
  }
  return free >= plan.required ? updates : null;
}
