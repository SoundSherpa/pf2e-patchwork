import { MODULE_ID } from "../constants.mjs";
import { liveElements } from "../live-elements.mjs";

const ICON = "i.reroll-indicator.fa-circle-h";
const MARK = "data-pf2epw-receipt";
const CLASS = "pf2epw-receipt-icon";
const CARD = "data-pf2epw-receipts";
const NATIVE = "data-pf2epw-native-tooltip";
const ATTRS = ["inert", "aria-hidden", "aria-label", "role", "tabindex", "data-tooltip", "data-tooltip-html"];

// Only a chain of paid Hero Point rerolls can be numbered unambiguously.
// Workbench can keep the original CheckRoll, so use the message's history.
function countSpends(message) {
  const context = message?.flags?.pf2e?.context;
  if (!context?.isReroll || !Array.isArray(context.options) || !message.isCheckRoll ||
      message.rolls?.length !== 1 || !Number.isSafeInteger(message.rolls[0]?.total)) return 0;
  let paid = 0, rerolls = 0;
  for (const tag of context.options) {
    if (typeof tag !== "string") return 0;
    if (tag === "check:reroll") rerolls++;
    else if (tag === "check:reroll:hero-points") paid++;
    else if (tag.startsWith("check:reroll:")) return 0;
  }
  return paid === rerolls ? paid : 0;
}

// PF2e 8.7.2 renders the previous winner first, then the new roll. The
// discard class carries the actual decision, even for ties or house rules.
function results(root, total) {
  if (!root) return;
  // Other render hooks can prepend or append targeting and damage controls.
  const rolls = [...root.children].filter(part => part.querySelector(":scope > .dice-roll"));
  if (rolls.length !== 2) return;
  const [old, fresh] = rolls;
  if (old.nextElementSibling !== fresh) return;
  if (old.classList.contains("reroll-second") || !fresh.classList.contains("reroll-second")) return;
  const keepNew = old.classList.contains("reroll-discard");
  if (keepNew === fresh.classList.contains("reroll-discard")) return;
  const values = [old, fresh].map(part => {
    const nodes = part.querySelectorAll(":scope > .dice-roll > .dice-result > .dice-total");
    if (nodes.length !== 1 || nodes[0].closest("[hidden], .hidden, [data-visibility]")) return;
    const text = nodes[0].textContent.trim();
    if (/^-?\d+$/.test(text)) return Number(text);
  });
  if (!values.every(Number.isSafeInteger) || values[Number(keepNew)] !== total) return;
  return { previous: values[0], rolled: values[1], kept: total };
}

function fragment(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template.content;
}

function isPublic(message) {
  return message.blind === false && message.whisper?.length === 0 && !message.flags.core?.initiativeRoll &&
    !message.flags[MODULE_ID]?.silentInitiative && ["public", "ic"].includes(message.flags.pf2e.context.messageMode);
}

function canRead(message, user) {
  if (!user?.id || !message.visible || !message.isContentVisible || !Array.isArray(message.whisper) ||
      (!user.isGM && message.flags[MODULE_ID]?.silentInitiative)) return false;
  const addressed = message.whisper.includes(user.id);
  if (message.blind) return user.isGM && addressed;
  return !message.whisper.length || addressed || message.author?.id === user.id;
}

// PF2e drops third-party flags on replacement, but prepends a new H to the
// previous flavor. Annotate just that opening tag in the original source.
// Never serialize historical private totals or change native tooltip text.
function stamp(message, count) {
  if (typeof message.flavor !== "string" || !/^<i\s/.test(message.flavor)) return;
  const flavor = fragment(message.flavor);
  const first = flavor.firstElementChild;
  if (!first?.matches(ICON) || first.hasAttribute(MARK) ||
      flavor.querySelectorAll(".reroll-indicator").length !== count) return;
  let marker;
  if (isPublic(message)) {
    const row = results(fragment(message.content), message.rolls[0].total);
    if (!row) return;
    marker = [row.previous, row.rolled, row.kept].join(",");
  } else {
    // A later hook can still make initiative private. Use only an opaque
    // reference, scoped to the session of each viewer who saw this pair.
    marker = foundry.utils.randomID(24);
  }
  message.updateSource({ flavor: message.flavor.replace(/^<i/, '<i ' + MARK + '="' + marker + '"') });
}

function decode(marker) {
  if (!/^-?\d+,-?\d+,-?\d+$/.test(marker)) return;
  const values = marker.split(",").map(Number);
  const [previous, rolled, kept] = values;
  if (values.every(Number.isSafeInteger) && (previous === kept || rolled === kept)) return { previous, rolled, kept };
}

function tooltip(doc, i18n, number, count, row) {
  const root = doc.createElement("div");
  root.className = "pf2epw-receipt";
  const title = i18n.format("PATCHWORK.HeroPoints.ReceiptTitle", { number, count });
  const heading = doc.createElement("strong");
  heading.textContent = title;
  root.append(heading);
  const description = [title];
  const line = (key, value) => {
    const label = i18n.localize(key);
    const part = doc.createElement("div");
    part.textContent = label;
    if (value !== undefined) {
      const score = doc.createElement("b");
      score.textContent = value;
      part.append(score);
    }
    description.push(value === undefined ? label : label + " " + value);
    root.append(part);
  };
  if (row) {
    line("PATCHWORK.HeroPoints.PreviousTotal", row.previous);
    line("PATCHWORK.HeroPoints.RerolledTotal", row.rolled);
    line("PATCHWORK.HeroPoints.KeptTotal", row.kept);
  } else line("PATCHWORK.HeroPoints.NoReceipt");
  return { html: root.outerHTML, label: description.join(". ") };
}

export function createHeroPointReceipts({ hooks, getGame }) {
  const local = new Map(), cards = new WeakMap(), owners = new WeakMap();
  const views = liveElements();
  let registrations = [];
  const enabled = () => getGame().settings.get(MODULE_ID, "showHeroPointReceipts") === true;
  function focus({ currentTarget }) {
    getGame().tooltip?.activate(currentTarget, { html: currentTarget.dataset.tooltipHtml });
  }
  function blur({ currentTarget }) {
    const manager = getGame()?.tooltip;
    if (manager?.element === currentTarget) manager.deactivate();
  }
  function restore(entry) {
    const { icon, saved } = entry;
    if (owners.get(icon) !== entry) return;
    owners.delete(icon);
    blur({ currentTarget: icon });
    icon.removeEventListener("focus", focus);
    icon.removeEventListener("blur", blur);
    icon.classList.remove(CLASS);
    for (const [key, value] of saved) {
      if (value === null) icon.removeAttribute(key);
      else icon.setAttribute(key, value);
    }
    icon.removeAttribute(NATIVE);
  }
  // A cloned H has the tooltip HTML but no JS state or listeners. Restore
  // PF2e's inert icon with its native label, never the copied roll totals.
  function restoreMovedOrCopied(icon) {
    const entry = owners.get(icon);
    if (entry) return restore(entry);
    blur({ currentTarget: icon });
    const native = icon.getAttribute(NATIVE);
    for (const name of ATTRS) icon.removeAttribute(name);
    icon.removeAttribute(NATIVE);
    icon.classList.remove(CLASS);
    icon.inert = true;
    if (native !== null) icon.setAttribute("data-tooltip", native);
  }
  function clear(html, rejected = false) {
    const entries = cards.get(html);
    if (!entries && !rejected && !html?.hasAttribute?.(CARD)) return;
    if (entries) {
      cards.delete(html);
      views.delete(html);
      entries.forEach(restore);
    }
    // A popout may adopt only the children, without the original root marker.
    html.querySelectorAll("i." + CLASS).forEach(restoreMovedOrCopied);
    html.removeAttribute(CARD);
  }
  function track(html, icons) {
    const prior = cards.get(html);
    if (prior?.length === icons.length &&
        prior.every((entry, i) => entry.icon === icons[i] && owners.get(entry.icon) === entry)) return prior;
    clear(html);
    const entries = Array.from(icons, icon => {
      if (owners.has(icon) || icon.classList.contains(CLASS)) restoreMovedOrCopied(icon);
      const entry = { icon, saved: ATTRS.map(key => [key, icon.getAttribute(key)]) };
      owners.set(icon, entry);
      return entry;
    });
    cards.set(html, entries);
    views.add(html);
    html.setAttribute(CARD, "");
    return entries;
  }
  function decorate(entry, i18n, number, count, row) {
    const { icon, prior } = entry;
    if (prior && prior.row?.previous === row?.previous && prior.row?.rolled === row?.rolled &&
        prior.row?.kept === row?.kept && icon.dataset.tooltipHtml === prior.tip.html &&
        icon.getAttribute("aria-label") === prior.tip.label && icon.classList.contains(CLASS) &&
        !icon.inert && icon.tabIndex === 0 && icon.getAttribute("role") === "img" &&
        !icon.hasAttribute("aria-hidden") && !icon.hasAttribute("data-tooltip")) return;
    const tip = tooltip(icon.ownerDocument, i18n, number, count, row);
    if (prior) blur({ currentTarget: icon });
    else {
      if (icon.hasAttribute("data-tooltip")) icon.setAttribute(NATIVE, icon.dataset.tooltip);
      icon.addEventListener("focus", focus);
      icon.addEventListener("blur", blur);
    }
    entry.prior = { row, tip };
    icon.classList.add(CLASS);
    icon.removeAttribute("inert");
    icon.removeAttribute("aria-hidden");
    icon.removeAttribute("data-tooltip");
    icon.dataset.tooltipHtml = tip.html;
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", tip.label);
    icon.tabIndex = 0;
  }
  function update(message, html, count) {
    if (html.hidden || !enabled()) return;
    const game = getGame();
    if (!canRead(message, game.user)) return;
    const icons = html.querySelectorAll(".flavor-text .reroll-indicator");
    if (icons.length !== count || ![...icons].every(icon => icon.matches(ICON))) return;
    let row = results(html.querySelector(".message-content"), message.rolls[0].total);
    if (!row) return;
    const publicRoll = isPublic(message);
    const entries = track(html, icons);
    const keys = entries.map(({ icon }) => icon.getAttribute(MARK));
    // Keep private history only for the viewer and audience who saw it.
    // Distinct keys can still refer to identical totals on concurrent rolls.
    const audience = publicRoll ? null : JSON.stringify([game.user.id, message.author?.id, message.blind,
      [...message.whisper].sort()]);
    const present = keys.filter(Boolean);
    const unique = new Set(present).size === present.length;
    if (!publicRoll && unique && /^[a-zA-Z0-9]{24}$/.test(keys[0])) {
      local.set(keys[0], { audience, row });
      if (local.size > 256) local.delete(local.keys().next().value);
    }
    // Newest first. Stop at any gap rather than invent a history or pick a
    // similar roll by actor, timestamp, or total.
    for (const [i, entry] of entries.entries()) {
      if (i && row) {
        const saved = unique && local.get(keys[i]);
        const earlier = publicRoll ? decode(keys[i]) : saved?.audience === audience ? saved.row : undefined;
        row = earlier?.kept === row.previous ? earlier : undefined;
      }
      decorate(entry, game.i18n, count - i, count, row);
    }
    return true;
  }
  function render(message, html) {
    try {
      const count = countSpends(message);
      if (!count) return clear(html);
      if (update(message, html, count)) return;
    } catch {
      console.warn("PF2e Patchwork | Hero Point receipt could not be displayed.");
    }
    clear(html, true);
  }
  function prepare(message, _data, _options, userId) {
    try {
      if (getGame().user.id !== userId) return;
      const count = countSpends(message);
      if (!count || !enabled()) return;
      stamp(message, count);
    } catch {
      // A cosmetic annotation must never cancel a replacement after a spend.
      console.warn("PF2e Patchwork | Hero Point receipt could not be attached.");
    }
  }
  let active = false;
  function sync(value) {
    if (!active || value !== true) {
      if (!registrations.length) return;
      for (const [name, id] of registrations) hooks.off(name, id);
      registrations = [];
      local.clear();
      for (const html of views) clear(html);
    } else if (!registrations.length) {
      registrations = [["preCreateChatMessage", hooks.on("preCreateChatMessage", prepare)],
        ["renderChatMessageHTML", hooks.on("renderChatMessageHTML", render)]];
    }
  }
  return {
    start() { active = true; sync(enabled()); },
    sync,
    stop() { active = false; sync(false); }
  };
}
