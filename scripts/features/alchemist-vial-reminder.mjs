import { MODULE_ID } from "../constants.mjs";
import { isSilentInitiative } from "./silent-gm-initiative.mjs";
import { createVialRefills, vialMarker } from "./vial-refill.mjs";

const SETTING = "alchemistVialReminder";
const COPY_GM = "alchemistVialReminderGM";
const INTERVAL = 10 * 60;

export function registerVialReminderSetting(settings, onChange) {
  settings.register(MODULE_ID, SETTING, {
    name: "PATCHWORK.Vials.Name", hint: "PATCHWORK.Vials.Hint",
    scope: "world", restricted: true, config: true, type: Boolean, default: false,
    requiresReload: false, onChange
  });
  settings.register(MODULE_ID, COPY_GM, {
    name: "PATCHWORK.Vials.CopyGM", hint: "PATCHWORK.Vials.CopyGMHint",
    scope: "world", restricted: true, config: true, type: Boolean, default: false,
    requiresReload: false
  });
}

// A default Owner level can include the entire table. Prefer character
// assignments, then individual grants for party members without an assignment.
function recipients(actor, players) {
  const assigned = players.filter(user => user.character === actor);
  const owner = globalThis.CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
  const candidates = assigned.length ? assigned : players.filter(user => actor.ownership?.[user.id] === owner);
  return candidates.filter(user => user.active && user.id && actor.testUserPermission(user, "OWNER") === true)
    .map(user => user.id);
}

// A missing physical stack can require creation. Give exactly one of the
// eligible players the action, even if they get separate self-whispers.
function eligible(game, actor) {
  if (actor.type !== "character" || (game.user.character !== actor &&
      !game.actors.party?.members?.includes(actor))) return false;
  const players = [...game.users].filter(user => !user.isGM);
  return recipients(actor, players).sort()[0] === game.user.id;
}

function vials(actor) {
  const options = actor.rollOptions?.all;
  if (options?.["feature:versatile-vials"] !== true) return null;
  const { value, max } = actor.getResource("versatile-vials") ?? {};
  if (!Number.isSafeInteger(value) || value < 0 || !Number.isSafeInteger(max) || max <= value) return null;
  return { value, max, rate: options["feature:alchemical-expertise"] === true ? 3 : 2 };
}

function content(i18n, actor, state) {
  const { elapsed, value, max, offer: { name, count } } = state;
  const amount = count === 1 ? i18n.localize("PATCHWORK.Vials.One") : i18n.format("PATCHWORK.Vials.Many", { count });
  const time = i18n.format("PATCHWORK.Vials.Elapsed", { minutes: Math.floor(elapsed / 60) });
  // Chat enrichment can turn player-supplied names into rolls or document links.
  const label = name && !/[<>@\[\]{}]|:\/\/|www\./i.test(name) ? name.replaceAll("&", "&amp;") : "";
  return `<div class="patchwork-vials" ${vialMarker(actor, state)}>
    <div><strong>${i18n.localize("PATCHWORK.Vials.Title")}</strong> <span>${time}</span></div>
    ${label ? `<bdi>${label}</bdi>` : ""}
    <strong>${amount}</strong>
    <div><span>${i18n.localize("PATCHWORK.Vials.Current")} <b>${value} / ${max}</b></span>
      <span>${i18n.localize("PATCHWORK.Vials.Result")} <b>${value + count} / ${max}</b></span></div>
  </div>`;
}

// Keep elapsed time while the pool is unchanged. A new supply or rate
// starts a fresh offer with only the unfinished portion of the interval.
function advanceProgress(previous, resource, diff, name, stackChanged = false) {
  const { value, max, rate } = resource;
  const same = !stackChanged && previous?.value === value && previous.max === max && previous.rate === rate;
  const carry = (previous?.elapsed ?? 0) % INTERVAL;
  const elapsed = (same ? previous.elapsed : carry) + diff;
  const count = Math.min(max - value, Math.floor(elapsed / INTERVAL) * rate);
  // Elapsed time alone doesn't change what the player can do.
  const offer = same && previous.offer.count === count && previous.offer.name === name
    ? previous.offer : { name, count, pending: new Set() };
  return { ...resource, elapsed, offer, due: carry + diff >= INTERVAL };
}

export function createVialReminder({ hooks, getGame }) {
  const listeners = new Map();
  const progress = new Map();
  const latest = new Map();
  let started = false, lastTime;

  const enabled = game => started && game.user?.active && game.user.id &&
    game.settings.get(MODULE_ID, SETTING) === true;
  const refills = createVialRefills({ getGame, progress, enabled, eligible, vials, refreshPool });

  function track(actor, state) {
    if (progress.get(actor)?.offer !== state?.offer) refills.retire(actor);
    if (state) progress.set(actor, state);
    else progress.delete(actor);
  }

  function reset() {
    refills.clear();
    progress.clear();
  }

  // The player owns the actionable whisper so one native deletion also
  // removes the GM copy. Other owners keep independent private reminders.
  function delivery(game, players, ids) {
    const gm = game.settings.get(MODULE_ID, COPY_GM) && game.users.activeGM;
    if (gm) {
      // Preserve delivery for tables that restrict player whispers. Only
      // the GM can remove a GM-authored card, so this fallback is read-only.
      const Chat = globalThis.CONFIG.ChatMessage.documentClass;
      if (players.some(user => ids.includes(user.id) &&
          (!user.can("MESSAGE_WHISPER") || !Chat.canUserCreate(user)))) {
        return game.user.id === gm.id ? { targets: ids, copy: gm.id } : null;
      }
    }
    if (game.user.isGM) return null;
    return { targets: [game.user.id], copy: gm && ids.sort()[0] === game.user.id ? gm.id : null };
  }

  // Track chat by player. A GM copy must never affect duplicate suppression.
  function onChat(message, operation, creator) {
    if (operation?.restForTheNight) track(getGame().actors.get(message.speaker?.actor));
    if (isSilentInitiative(message)) return;
    // Even a hidden roll can leave a placeholder in the chat log.
    if (!message.whisper?.length || message.isRoll) {
      latest.clear();
      return;
    }
    const viewer = getGame().user;
    if (!message.blind && message.author?.id) latest.delete(message.author.id);
    // A self-whisper is both authored and received by the same player.
    for (const id of message.whisper) {
      if (viewer.isGM ? id !== viewer.id : id === viewer.id) latest.set(id, { id: message.id });
    }
    if (!viewer.isGM) refills.receive(message, creator);
  }

  // PF2e backs the pool with inventory. A refill followed by spending can
  // return it to the same number before the next world-clock event.
  function refreshPool(actor, stackChanged = false) {
    const previous = progress.get(actor);
    if (!previous) return;
    try {
      const resource = vials(actor);
      track(actor, resource && advanceProgress(previous, resource, 0, actor.name, stackChanged));
    } catch {
      // A failed read invalidates the previous offer. A persistent failure
      // will be reported by the sender on the next clock advance.
      track(actor);
    }
  }

  async function whisper(game, actor, { targets: ids, copy }, state) {
    const { offer } = state;
    const targets = ids.filter(id => {
      const last = latest.get(id);
      return !offer.pending.has(id) && !(last?.offer === offer && game.messages.has(last.id));
    });
    if (!targets.length) return true;
    const Chat = globalThis.CONFIG.ChatMessage.documentClass;
    if (!game.user.can("MESSAGE_WHISPER") || !Chat.canUserCreate(game.user)) return false;
    for (const id of targets) offer.pending.add(id);
    try {
      const message = await Chat.create({
        author: game.user.id, speaker: { alias: game.user.name },
        whisper: copy ? [...targets, copy] : targets, blind: false,
        style: globalThis.CONST.CHAT_MESSAGE_STYLES.OTHER, content: content(game.i18n, actor, state)
      }, { chatBubble: false });
      if (!message?.id) return false;
      // A later message may already have arrived while the write was pending.
      for (const id of targets) {
        const last = latest.get(id);
        if (last?.id === message.id) last.offer = offer;
      }
      return true;
    } finally {
      for (const id of targets) offer.pending.delete(id);
    }
  }

  async function advance(total, diff, options) {
    const game = getGame();
    if (!enabled(game) || !Number.isFinite(total) || !Number.isFinite(diff)) {
      reset();
      return;
    }
    // Ignore stale notifications. A missing clock update breaks continuity,
    // even if the latest event alone would have earned a reminder.
    if (total === lastTime || total !== game.time.worldTime) return;
    const delta = total - lastTime;
    lastTime = total;
    if (diff <= 0 || Math.abs(delta - diff) > 1e-6 || game.combat?.started ||
        options?.restForTheNight || options?.downtime || options?.clockCorrection) {
      reset();
      return;
    }

    // Keep the clock running across changes to the delivery preference.
    // Players only track characters for whom they can receive reminders.
    const players = [...game.users].filter(user => !user.isGM);
    const actors = new Set(game.actors.party?.members ?? []);
    for (const user of players) {
      if (user.active && (game.user.isGM || user.id === game.user.id) && user.character) actors.add(user.character);
    }
    const pending = [];
    let failed = false;
    for (const actor of progress.keys()) if (!actors.has(actor)) track(actor);
    for (const actor of actors) {
      if (actor?.type !== "character" || game.actors.get(actor.id) !== actor) {
        track(actor);
        continue;
      }
      try {
        const ids = recipients(actor, players);
        const resource = ids.length && (game.user.isGM || ids.includes(game.user.id)) && vials(actor);
        if (!resource) {
          track(actor);
          continue;
        }
        const state = advanceProgress(progress.get(actor), resource, diff, actor.name);
        track(actor, state);
        if (!state.due) continue;
        const route = delivery(game, players, ids);
        if (route) pending.push(whisper(game, actor, route, state));
        // A read-only GM reminder supersedes even an identical player offer.
        else if (!game.user.isGM) refills.retire(actor);
      } catch {
        track(actor);
        failed = true;
      }
    }

    if (!failed && !pending.length) return;
    const results = await Promise.allSettled(pending);
    if ((failed || results.some(result => !result.value)) && enabled(game) &&
        (!game.user.isGM || (game.settings.get(MODULE_ID, COPY_GM) && game.users.activeGM?.id === game.user.id))) {
      globalThis.ui.notifications.warn(game.i18n.localize("PATCHWORK.Vials.Failed"));
    }
  }

  function sync() {
    const game = getGame();
    if (!enabled(game)) {
      for (const [name, id] of listeners) hooks.off(name, id);
      listeners.clear();
      reset();
      latest.clear();
      return;
    }
    if (listeners.size) return;
    lastTime = game.time.worldTime;
    listeners.set("updateWorldTime", hooks.on("updateWorldTime", advance));
    listeners.set("combatStart", hooks.on("combatStart", reset));
    listeners.set("updateActor", hooks.on("updateActor", actor => refreshPool(actor)));
    for (const event of ["createItem", "updateItem", "deleteItem"]) {
      listeners.set(event, hooks.on(event, (item, changes) => {
        const actor = item.actor;
        if (!progress.has(actor)) return;
        // PF2e reads the first matching physical stack. A second stack or
        // a quantity edit can invalidate a card before that total changes.
        const source = actor.synthetics?.resources?.versatileVials?.itemUUID;
        const changed = event !== "updateItem" || changes?.system?.quantity !== undefined ||
          changes?.["system.quantity"] !== undefined;
        refreshPool(actor, !!source && item.sourceId === source && changed);
      }));
    }
    for (const event of ["deleteActor", "pf2e.restForTheNight"]) {
      listeners.set(event, hooks.on(event, actor => track(actor)));
    }
    listeners.set("createChatMessage", hooks.on("createChatMessage", onChat));
    listeners.set("renderChatMessageHTML", hooks.on("renderChatMessageHTML", refills.render));
    listeners.set("deleteChatMessage", hooks.on("deleteChatMessage", refills.forget));
    listeners.set("updateChatMessage", hooks.on("updateChatMessage", (message, changes) => {
      if (!["content", "blind", "whisper", "author"].some(key => key in changes)) return;
      refills.forget(message);
      for (const [id, last] of latest) if (last.id === message.id) latest.delete(id);
    }));
  }

  return {
    sync,
    start() { started = true; sync(); },
    stop() { started = false; sync(); }
  };
}
