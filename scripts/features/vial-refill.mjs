// Only a private reminder received during this session can acquire a button.
// Match the player's own live offer, never a quantity parsed from chat or the DOM.
export function vialMarker(actor, { value, max, rate, offer }) {
  return `data-pw-vials="${encodeURIComponent(actor.id)}:${value}:${max}:${rate}:${offer.count}"`;
}

export function createVialRefills({ getGame, progress, enabled, eligible, vials, refreshPool }) {
  const cards = new Map();
  const busy = new Set();
  const received = new WeakSet();

  // Foundry can render both sidebar and popout before attaching either
  // one. Track both without keeping discarded DOM trees alive.
  function* buttons(card) {
    for (const ref of card.buttons) {
      const button = ref.deref();
      if (button) yield button;
      else card.buttons.delete(ref);
    }
  }

  function retire(actor) {
    const card = cards.get(actor);
    if (!card) return;
    cards.delete(actor);
    for (const button of buttons(card)) {
      button.onclick = null;
      button.remove();
    }
    card.buttons.clear();
  }

  function forget(message) {
    for (const [actor, card] of cards) if (card.message === message) retire(actor);
  }

  function originalWhisper(game, { message, viewer, content, audience }) {
    return game.user.id === viewer && !game.user.isGM && message.author?.id === viewer &&
      game.messages.get(message.id) === message && message.content === content &&
      message.visible && message.isContentVisible && !message.blind && !message.isRoll &&
      message.whisper?.length === audience.length && audience.every(id => message.whisper.includes(id));
  }

  function current(game, card) {
    const { actor, offer } = card;
    if (cards.get(actor) !== card || progress.get(actor)?.offer !== offer ||
        !enabled(game) || game.combat?.started || !originalWhisper(game, card) ||
        game.actors.get(actor.id) !== actor || !eligible(game, actor) ||
        !actor.canUserModify?.(game.user, "update") || typeof actor.updateResource !== "function") return false;
    const pool = vials(actor);
    return pool?.value === card.value && pool.max === card.max && pool.rate === card.rate;
  }

  // Only the initiating player's pending whisper can be bound.
  // Re-rendering history never authorizes a new action.
  function receive(message, creator) {
    const game = getGame(), viewer = game.user.id;
    if (game.user.isGM || viewer !== creator || message.author?.id !== viewer ||
        !message.whisper?.includes(viewer) || !message.visible || !message.isContentVisible ||
        message.blind || message.isRoll || !message.content?.includes("data-pw-vials=") || received.has(message)) return;
    received.add(message);
    for (const [actor, state] of progress) {
      const { offer, value, max, rate } = state;
      if (!offer.count || !offer.pending.has(viewer) ||
          !message.content.includes(vialMarker(actor, state))) continue;
      retire(actor);
      if (!busy.has(actor) && eligible(game, actor)) {
        cards.set(actor, { actor, message, viewer, audience: [...message.whisper], content: message.content,
          offer, value, max, rate, buttons: new Set() });
      }
      return;
    }
  }

  // The item update can retire the button before PF2e resolves. Keep the
  // original document reference and never look up a substitute by actor.
  async function removeUsedWhisper(game, card) {
    const { message } = card;
    if (!game.messages.has(message.id)) return true;
    if (!enabled(game) || !originalWhisper(game, card) ||
        !message.canUserModify?.(game.user, "delete")) return false;
    await message.delete();
    return !game.messages.has(message.id);
  }

  async function refill(card) {
    const { actor, value, max, offer } = card, game = getGame();
    if (busy.has(actor) || cards.get(actor) !== card) return;
    const target = value + offer.count;
    // Consume locally before any asynchronous work. A failed write can have
    // partially completed in PF2e, so never retry it from the same message.
    busy.add(actor);
    for (const button of buttons(card)) button.disabled = true;
    try {
      if (!current(game, card) || target <= value || target > max) {
        globalThis.ui.notifications.warn(game.i18n.localize("PATCHWORK.Vials.Stale"));
        return;
      }
      await actor.updateResource("versatile-vials", target);
      const after = actor.getResource("versatile-vials");
      if (game.actors.get(actor.id) !== actor || after?.value !== target || after.max !== max) {
        throw Error("Unconfirmed vial update");
      }
    } catch {
      globalThis.ui.notifications.warn(game.i18n.localize("PATCHWORK.Vials.Unconfirmed"));
      return;
    } finally {
      busy.delete(actor);
      if (cards.get(actor) === card) retire(actor);
      refreshPool(actor);
    }
    // A cleanup failure cannot undo the verified refill or allow a retry.
    globalThis.ui.notifications.info(game.i18n.format("PATCHWORK.Vials.Refilled", { value: target, max }));
    const removed = await removeUsedWhisper(game, card).catch(() => false);
    if (!removed) globalThis.ui.notifications.warn(game.i18n.localize("PATCHWORK.Vials.CleanupFailed"));
  }

  function render(message, html) {
    if (!cards.size || html.hidden) return;
    const card = [...cards.values()].find(entry => entry.message === message);
    if (!card) return;
    const root = html.querySelector(".message-content .patchwork-vials");
    if (!root) return;
    const game = getGame();
    if (busy.has(card.actor)) return;
    try {
      if (!current(game, card)) return retire(card.actor);
    } catch {
      retire(card.actor);
      globalThis.ui.notifications.warn(game.i18n.localize("PATCHWORK.Vials.Stale"));
      return;
    }
    for (const old of buttons(card)) if (root.contains(old)) return;
    const count = card.offer.count;
    const button = root.ownerDocument.createElement("button");
    button.type = "button";
    button.className = "patchwork-vial-refill";
    button.textContent = count === 1 ? game.i18n.localize("PATCHWORK.Vials.RefillOne")
      : game.i18n.format("PATCHWORK.Vials.RefillMany", { count });
    button.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      return refill(card);
    };
    card.buttons.add(new WeakRef(button));
    root.append(button);
  }

  return { receive, render, retire, forget, clear() { for (const actor of cards.keys()) retire(actor); } };
}
