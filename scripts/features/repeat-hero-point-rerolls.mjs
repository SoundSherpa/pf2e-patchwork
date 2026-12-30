import { MODULE_ID } from "../constants.mjs";
import { hasNativeHeroPoints } from "./session-hero-points.mjs";

const SETTING = "repeatHeroPointRerolls";
const CONDUCTOR = "pf2e-patchwork";
const LABEL = "PATCHWORK.HeroPoints.RerollAgain";
const FREE_ACTIONS = new Map([
  ["PF2E.RerollMenu.KeepNew", "fa-solid fa-dice"],
  ["PF2E.RerollMenu.KeepLower", "fa-solid fa-dice-one"],
  ["PF2E.RerollMenu.KeepHigher", "fa-solid fa-dice-six"]
]);

export function registerRepeatRerollSetting(settings) {
  settings.register(MODULE_ID, SETTING, {
    name: "PATCHWORK.HeroPoints.Repeat", hint: "PATCHWORK.HeroPoints.RepeatHint",
    scope: "world", config: true, restricted: true, type: Boolean, default: true
  });
}

// PF2e posts only the kept CheckRoll and appends both options on each spend.
// Exclude free, mythic, mixed and multi-die fortune/misfortune rolls. A
// keep-higher rule on successive single-d20 Hero Point spends is valid.
function heroPointCheck(message, context) {
  const roll = message.rolls?.[0], die = roll?.dice?.[0], result = die?.results?.[0];
  if (!message.isCheckRoll || message.isRerollable !== false || context?.isReroll !== true ||
      roll?.options?.isReroll !== true || !Array.isArray(context.options) ||
      context.type !== (roll.options.type ?? "check") || message.rolls.length !== 1 || !roll._evaluated ||
      roll.options.dice !== "1d20" || roll.dice?.length !== 1 || die?.faces !== 20 || die.number !== 1 ||
      die.results?.length !== 1 || result?.active !== true || result.discarded || result.result !== die.total ||
      !Number.isInteger(die.total) || die.total < 1 || die.total > 20 ||
      !Number.isFinite(roll.options.totalModifier) || roll.total !== die.total + roll.options.totalModifier ||
      !Array.isArray(die.modifiers) || die.modifiers.length) return false;
  // PF2e keeps the requested rollTwice mode when fortune and misfortune
  // cancel. The produced roll must still pass every single-d20 check above.
  if (context.rollTwice && !(["keep-higher", "keep-lower"].includes(context.rollTwice) &&
      context.options.includes("fortune") && context.options.includes("misfortune"))) return false;
  let rerolls = 0, spends = 0;
  for (const option of context.options) {
    if (typeof option !== "string") return false;
    if (option === "check:reroll") rerolls++;
    else if (option === "check:reroll:hero-points") spends++;
    else if (option.startsWith("check:reroll:")) return false;
  }
  return spends > 0 && spends === rerolls;
}

// The native replacement uses the stored mode, not the old whisper list.
// Check it against today's audience without changing the existing message.
function sameAudience(message, mode) {
  if (!Array.isArray(message.whisper)) return false;
  // Foundry v14 treats in-character rolls as public. An unregistered
  // mode can fall back to a different client preference, so fail closed.
  if (mode === "ic") {
    if (!globalThis.CONFIG?.ChatMessage?.modes?.ic || message.blind || message.whisper.length) return false;
  } else if (!["public", "self", "gm", "blind"].includes(mode)) return false;
  // A nonblind whisper is also visible to its author. Reposting as another
  // author can remove the player's access even if the GM list is identical.
  if (mode === "gm" && !message.isAuthor && !message.whisper.includes(message.author?.id)) return false;
  const next = message.constructor.applyMode({ whisper: [], blind: false }, mode);
  return next.blind === message.blind && next.whisper.length === message.whisper.length &&
    next.whisper.every(id => message.whisper.includes(id));
}

// Conductor snapshots targets even for standalone attacks and targeted
// actions. Its targetMessage excludes saves, flat checks and initiative.
// Only the plain v1 snapshot is passive. Extra workflow data needs the API.
function plainTargetSnapshot(message, context, flags) {
  const snapshot = flags.targetingRecipients, roll = message.rolls[0].options;
  if (!["attack-roll", "check", "counteract-check", "perception-check", "skill-check"].includes(context.type) ||
      (context.identifier ?? null) !== (roll.identifier ?? null) ||
      (context.identifier != null && typeof context.identifier !== "string") ||
      Object.keys(flags).length !== 1 ||
      snapshot?.version !== 1 || Object.keys(snapshot).length !== 4 ||
      typeof snapshot.scene !== "string" || !snapshot.scene ||
      !Array.isArray(snapshot.targets) || !snapshot.targets.every(id => typeof id === "string" && id) ||
      !Array.isArray(snapshot.splash) || snapshot.splash.length) return false;
  // Conductor tracks bomb attacks even when the origin only contains a
  // UUID and the snapshot has no secondary splash targets.
  if (context.type === "attack-roll" && message.item?.system?.group === "bomb") return false;
  const origin = message.flags.pf2e.origin;
  const options = origin?.rollOptions ?? [];
  if (!Array.isArray(options) || !options.every(option => typeof option === "string") ||
      options.includes("origin:item:group:bomb") || options.includes("origin:item:trait:splash")) return false;
  if (context.action === "strike" || roll.action === "strike") {
    return context.type === "attack-roll" && context.action === "strike" && roll.action === "strike" &&
      !!context.identifier && origin?.type === "weapon" &&
      options.some(option => option.startsWith("origin:item:group:"));
  }
  return context.type === "attack-roll" || !!context.target?.token ||
    ["spell", "action", "feat", "melee", "weapon"].includes(origin?.type);
}

// Invocation options and save identifiers survive even when other flags
// were dropped during replacement or the GM's records are inaccessible.
function needsConductor(message, context) {
  const flags = message.flags[CONDUCTOR];
  return context.options.some(value => value.startsWith("pf2e-patchwork:")) ||
    (context.type === "saving-throw" && !!(context.identifier || message.rolls[0].options.identifier)) ||
    (!!flags && !plainTargetSnapshot(message, context, flags));
}

function candidate(game, element, native) {
  if (game.settings.get(MODULE_ID, SETTING) !== true || !game.user?.active || game.modules.get(MODULE_ID)?.active === false ||
      typeof game.pf2e?.Check?.rerollFromMessage !== "function") return null;
  const message = game.messages.get(element.dataset.messageId);
  if (!message?.visible || !message.isContentVisible || !message.author?.id ||
      !(message.isAuthor || game.user.isGM && message.isOwner) ||
      !message.canUserModify?.(game.user, "delete")) return null;
  const context = message.flags?.pf2e?.context;
  if (!heroPointCheck(message, context) || native.visible(element) || !sameAudience(message, context.messageMode)) return null;
  // The native Treat Wounds macro can post follow-up rolls outside this mode.
  if (message.flags.pf2e.treatWoundsMacroFlag && !["public", "ic"].includes(context.messageMode)) return null;

  const actor = message.actor;
  if (!actor?.isOwner || actor !== message.speakerActor) return null;
  const combatant = message.flags.core?.initiativeRoll ? message.token?.combatant : null;
  if (message.flags.core?.initiativeRoll &&
      (combatant?.actor !== actor || combatant.initiative !== message.rolls[0].total)) return null;
  const payer = actor.isOfType("familiar") ? actor.master : actor;
  if (!payer?.uuid || !payer.isOfType("character") || !payer.isOwner || !hasNativeHeroPoints(payer) ||
      !payer.canUserModify?.(game.user, "update") || typeof payer.updateResource !== "function") return null;
  // With a missing resource PF2e would perform a free reroll.
  const resource = payer.getResource("hero-points");
  if (resource?.slug !== "hero-points" || resource.value !== payer.system.resources.heroPoints.value ||
      resource.value !== payer.heroPoints.value || resource.value < 1) return null;

  let bridge = null;
  if (needsConductor(message, context)) {
    const conductor = game.modules.get(CONDUCTOR);
    bridge = conductor?.active && conductor.api?.heroPointRerolls;
    if (typeof bridge?.canRepeat !== "function" || typeof bridge.withRepeat !== "function") return null;
  }
  return { message, roll: message.rolls[0], total: message.rolls[0].total, actor, payer, points: resource.value,
    user: game.user, bridge, combatant, author: message.author, mode: context.messageMode, identifier: context.identifier };
}

const warn = key => globalThis.ui?.notifications?.warn?.(key, { localize: true });

// PF2e 8.7.2 can write the discarded total to initiative. Its synchronous
// preReroll shares the new die and mutable keep options with pf2e.reroll.
// Observe only this invocation and release the listener before awaiting dice.
function startReroll(game, hooks, { message, combatant, total, roll }) {
  let observed;
  const id = combatant && hooks.on("pf2e.preReroll", (old, next, resource, options) => {
    if (resource?.slug === "hero-points" && old?.total === total && old.options?.type === roll.options.type) {
      observed = { next, options };
    }
  });
  try {
    // Leave keep unset so native hooks apply the same policy as the first spend.
    const pending = game.pf2e.Check.rerollFromMessage(message, { resource: "hero-points" });
    return { pending, observed };
  } finally {
    if (id != null) hooks.off("pf2e.preReroll", id);
  }
}

async function reroll(game, hooks, check) {
  const { message, payer, points, combatant, total } = check;
  try {
    const { pending, observed } = startReroll(game, hooks, check);
    await pending;
    if (game.messages.has(message.id) || payer.heroPoints.value !== points - 1) return false;
    const keep = observed?.options?.keep, rolled = observed?.next?.total;
    if (Number.isFinite(rolled) && combatant?.initiative === rolled &&
        ((keep === "higher" && total > rolled) || (keep === "lower" && total < rolled))) {
      warn("PATCHWORK.HeroPoints.InitiativeMismatch");
    }
    return true;
  } catch {
    // A point may already have been spent. Never retry or refund automatically.
    return false;
  }
}

async function dispatch({ bridge, message }, tryReroll) {
  let attempt, closed = false, failed = false;
  // Only the owning workflow can reserve a linked check. The continuation
  // is one-use, local to this click and expires when withRepeat settles.
  function run() {
    if (closed) return false;
    closed = true;
    attempt = tryReroll();
    return attempt ?? false;
  }
  try {
    if (bridge) {
      // A replacement and spend can succeed before the GM's update fails.
      // A denial before the native attempt still gets the stale warning.
      const confirmed = await bridge.withRepeat(message, run);
      failed = confirmed === false && !!attempt;
    } else run();
  } catch {
    failed = true;
  }
  closed = true;
  // A provider could fail after calling run(). Retain the payer lock until
  // the native attempt settles even when the provider did not await it.
  const spent = await attempt;
  if (failed || spent === false) warn("PATCHWORK.HeroPoints.RerollUncertain");
  else if (!attempt) warn("PATCHWORK.HeroPoints.RerollStale");
}

export function registerRepeatRerolls(hooks, getGame) {
  let active = true;
  const pending = new Set();
  const filtered = new WeakSet();
  function hideFreeRerolls() {
    if (!active) return false;
    try {
      const game = getGame();
      return game.modules.get(MODULE_ID)?.active !== false && game.settings.get(MODULE_ID, "hideFreeRerolls") === true;
    } catch {
      // Mixed client assets can leave a new setting unregistered. Preserve PF2e's menu.
      return false;
    }
  }
  const hook = hooks.on("getChatMessageContextOptions", (_app, entries) => {
    // ChatLog can reuse the menu for the whole session. Check the preference
    // at display time and preserve PF2e's callbacks and visibility conditions.
    for (const [i, entry] of entries.entries()) {
      const icon = FREE_ACTIONS.get(entry.label);
      if (!icon || icon !== entry.icon || filtered.has(entry) ||
          typeof entry.visible !== "function" || typeof entry.onClick !== "function") continue;
      entries[i] = {
        ...entry,
        visible(element) {
          return !hideFreeRerolls() && entry.visible.call(this, element);
        }
      };
      filtered.add(entries[i]);
    }
    const index = entries.findIndex(item => item.label === "PF2E.RerollMenu.HeroPoint");
    const native = entries[index];
    if (index < 0 || typeof native.visible !== "function" || entries.some(item => item.label === LABEL)) return;
    const shown = new WeakMap();

    function eligible(element, reserved = false) {
      if (!active) return null;
      try {
        const check = candidate(getGame(), element, native);
        if (!check || reserved) return check;
        if (pending.has(check.payer.uuid) || (check.bridge && check.bridge.canRepeat(check.message) !== true)) return null;
        return check;
      } catch {
        // Unsupported document or provider contracts leave the native menu alone.
        return null;
      }
    }

    entries.splice(index + 1, 0, {
      label: LABEL, icon: "fa-solid fa-circle-h",
      visible(element) {
        const check = eligible(element);
        if (check) shown.set(element, check);
        else shown.delete(element);
        return !!check;
      },
      async onClick(_event, element) {
        const prior = shown.get(element);
        shown.delete(element);
        if (!prior || !active) return;
        const matches = check => check && Object.keys(prior).every(key => prior[key] === check[key]);
        if (!matches(eligible(element))) return warn("PATCHWORK.HeroPoints.RerollStale");

        const key = prior.payer.uuid;
        pending.add(key);
        try {
          await dispatch(prior, () => {
            if (matches(eligible(element, true))) return reroll(getGame(), hooks, prior);
          });
        } finally {
          pending.delete(key);
        }
      }
    });
  });
  return () => {
    active = false;
    hooks.off("getChatMessageContextOptions", hook);
  };
}
