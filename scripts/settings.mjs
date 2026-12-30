import { MODULE_ID } from "./constants.mjs";

export function registerReceiptSetting(settings, onChange) {
  settings.register(MODULE_ID, "showHeroPointReceipts", {
    name: "PATCHWORK.HeroPoints.Receipts",
    hint: "PATCHWORK.HeroPoints.ReceiptsHint",
    scope: "world", restricted: true, config: true, type: Boolean, default: true,
    requiresReload: true, onChange
  });
}

export function registerSettings(settings) {
  settings.register(MODULE_ID, "hideFreeRerolls", {
    name: "PATCHWORK.Chat.HideFreeRerolls.Name",
    hint: "PATCHWORK.Chat.HideFreeRerolls.Hint",
    scope: "client", config: true, type: Boolean, default: false
  });
  settings.register(MODULE_ID, "debug", {
    name: "PATCHWORK.Settings.Debug.Name",
    hint: "PATCHWORK.Settings.Debug.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: false
  });
}

// Foundry renders registered menus first, then settings in registration order.
// Keep the native rows intact so permissions, search and form submission stay native.
const SECTIONS = [
  ["HeroPoints", "medal", ["sessionHeroPoints", "sessionHeroPointAutomation", "defaultSessionHeroPoints", "repeatHeroPointRerolls", "showHeroPointReceipts"]],
  ["Combat", "dice-d20", ["hideGMTargetIndicators", "silentGMInitiative", "tokenMovementReset", "tokenMovementAccess",
    "handManagement", "handManagementDisplay", "alchemistVialReminder", "alchemistVialReminderGM"]],
  ["Appearance", "mask", ["rageArtwork", "aboutFaceAnimationImprovements", "aboutFaceFlipDuration"]],
  ["Audio", "music", ["automaticDayNightPlaylists"]],
  ["Interface", "comments", ["pauseBannerPosition", "chatToolbarLayout", "chatToolbarIconSize", "chatToolbarSpacing", "hideFreeRerolls"]],
  ["Diagnostics", "wrench", ["debug"]]
];
const PREFIX = MODULE_ID + ".";
const KEYS = SECTIONS.flatMap(([, , keys]) => keys);
const KNOWN_KEYS = new Set(KEYS);

// A separate native menu may precede the flat settings list. Only accept
// adjacent containers on our own tab, with just the Configure row in the first.
function hasSeparateMenu(rows) {
  const [menu, first] = rows.values();
  if (!first || menu !== rows.get("sessionHeroPoints")) return false;
  const wrapper = menu.parentElement, list = first.parentElement;
  return wrapper.parentElement?.matches(`.tab[data-tab="${MODULE_ID}"]`) &&
    wrapper.nextElementSibling === list && wrapper.childElementCount === 1 &&
    list.firstElementChild === first && list.childElementCount === rows.size - 1 &&
    !wrapper.matches("fieldset") && !list.matches("fieldset");
}

// Validate the whole run before touching the DOM. A locked setting may
// identify only its row, while the Configure button uses data-key.
function settingBlocks(html) {
  if (KEYS.length !== KNOWN_KEYS.size) return;
  const candidates = new Set();
  const selector = `.form-group[data-setting-id^="${PREFIX}"], [name^="${PREFIX}"], [data-key^="${PREFIX}"]`;
  for (const field of html.querySelectorAll(selector)) {
    const row = field.closest(".form-group");
    if (!row || !html.contains(row)) continue;
    const tab = row.closest(".tab[data-tab]");
    if (tab && tab.dataset.tab !== MODULE_ID) continue;
    candidates.add(row);
  }
  if (!candidates.size) return;
  const rows = new Map();
  for (const row of candidates) {
    if (row.parentElement.closest(".form-group") || row.querySelector(".form-group")) return;
    // Row, menu and control identifiers may repeat, but must never disagree
    // about the key or namespace of the card we would move.
    const ids = new Set();
    for (const field of [row, ...row.querySelectorAll("[name], [data-key]")]) {
      for (const id of [field.dataset.settingId, field.getAttribute("name"), field.dataset.key]) {
        if (id?.includes(".")) ids.add(id);
      }
    }
    const [id] = ids;
    if (ids.size !== 1 || !id.startsWith(PREFIX)) return;
    const key = id.slice(PREFIX.length);
    if (!KNOWN_KEYS.has(key) || rows.has(key)) return;
    rows.set(key, row);
  }

  // Foundry 14.371 can put each row in its own fieldset. Never pull a
  // control out of that wrapper or move it across an unrelated sibling.
  const blocks = new Map(), separateMenu = hasSeparateMenu(rows);
  let previous;
  for (const [key, row] of rows) {
    const fieldset = row.closest("fieldset");
    if (fieldset && (row.parentElement !== fieldset || fieldset.childElementCount !== 1 ||
        !fieldset.parentElement?.matches("section.tab"))) return;
    const block = fieldset ?? row;
    if (previous && (previous.nextElementSibling !== block || previous.matches("fieldset") !== !!fieldset)) return;
    blocks.set(key, { row, block });
    if (!separateMenu || key !== "sessionHeroPoints") previous = block;
  }
  if (previous.parentElement.querySelector(":scope > .pf2epw-settings-heading")) return;
  return { blocks, separateMenu };
}

export function registerSettingsSections(hooks, i18n) {
  const views = new Map();
  function close(app) {
    views.get(app)?.();
    views.delete(app);
  }
  function render(app, html) {
    close(app);
    const layout = settingBlocks(html);
    if (!layout) return;
    const { blocks, separateMenu } = layout;
    let cursor = blocks.values().next().value.block;
    const doc = html.ownerDocument, focused = doc.activeElement;
    const sections = [];
    for (const [key, icon, fields] of SECTIONS) {
      const rows = fields.map(field => blocks.get(field)).filter(Boolean);
      if (!rows.length) continue;
      // Already ordered in the normal form. When another renderer sorts the
      // cards, move only intact blocks and preserve focus where supported.
      for (const { block } of rows) {
        const parent = block.parentElement;
        if (separateMenu && !cursor) cursor = parent.firstElementChild;
        if (block === cursor) cursor = cursor.nextElementSibling;
        else if (parent.moveBefore) parent.moveBefore(block, cursor);
        else {
          parent.insertBefore(block, cursor);
          if (block.contains(focused)) focused.focus({ preventScroll: true });
        }
      }
      const heading = doc.createElement("h3");
      heading.className = "pf2epw-settings-heading";
      heading.dataset.patchworkSection = key;
      const symbol = doc.createElement("i");
      symbol.className = `fa-solid fa-${icon}`;
      symbol.setAttribute("aria-hidden", "true");
      heading.append(symbol, i18n.localize(`PATCHWORK.Settings.Sections.${key}`));
      sections.push({ heading, rows });
    }
    // Search hides all headings via CSS. Other filters can hide either a
    // fieldset or its row without re-rendering the settings application.
    const visible = node => !node.hidden && !node.classList.contains("hidden") &&
      doc.defaultView.getComputedStyle(node).display !== "none";
    function sync() {
      for (const { heading, rows } of sections) {
        const first = rows.find(({ row, block }) => visible(row) && (row === block || visible(block)))?.block;
        if (!first) heading.remove();
        else if (first.previousElementSibling !== heading) first.before(heading);
      }
    }
    const observer = new doc.defaultView.MutationObserver(sync);
    const options = { attributeFilter: ["hidden", "class", "style"] };
    for (const { row, block } of blocks.values()) {
      observer.observe(row, options);
      if (row !== block) observer.observe(block, options);
    }
    sync();
    views.set(app, () => {
      observer.disconnect();
      for (const { heading } of sections) heading.remove();
    });
  }
  const rendered = hooks.on("renderSettingsConfig", render);
  const closed = hooks.on("closeSettingsConfig", close);
  return () => {
    hooks.off("renderSettingsConfig", rendered);
    hooks.off("closeSettingsConfig", closed);
    for (const app of views.keys()) close(app);
  };
}
