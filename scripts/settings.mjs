import { MODULE_ID } from "./constants.mjs";

export function registerSettings(settings) {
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
  ["HeroPoints", "medal", ["sessionHeroPoints", "sessionHeroPointAutomation", "defaultSessionHeroPoints"]],
  ["Combat", "dice-d20", ["hideGMTargetIndicators", "silentGMInitiative", "tokenMovementReset", "tokenMovementAccess"]],
  ["Appearance", "mask", ["rageArtwork", "aboutFaceAnimationImprovements", "aboutFaceFlipDuration"]],
  ["Audio", "music", ["automaticDayNightPlaylists"]],
  ["Interface", "comments", ["pauseBannerPosition", "chatToolbarLayout", "chatToolbarIconSize", "chatToolbarSpacing"]],
  ["Diagnostics", "wrench", ["debug"]]
];

export function registerSettingsSections(hooks, i18n) {
  const views = new Map();
  function close(app) {
    views.get(app)?.();
    views.delete(app);
  }
  function render(app, html) {
    close(app);
    const target = `[data-tab="${MODULE_ID}"]`;
    const tab = html.querySelector(`[data-application-part="main"] [data-group="categories"]${target}`)
      ?? html.querySelector(`.tab${target}`);
    if (!tab) return;
    const sections = [];
    const doc = tab.ownerDocument;
    for (const [key, icon, fields] of SECTIONS) {
      const rows = fields.map(field => {
        const name = `${MODULE_ID}.${field}`;
        return tab.querySelector(`[name="${name}"], [data-key="${name}"]`)?.closest(".form-group");
      }).filter(row => row && tab.contains(row));
      if (!rows.length) continue;
      const heading = doc.createElement("h3");
      heading.dataset.patchworkSection = key;
      const symbol = doc.createElement("i");
      symbol.className = `fa-solid fa-${icon}`;
      symbol.setAttribute("aria-hidden", "true");
      heading.append(symbol, i18n.localize(`PATCHWORK.Settings.Sections.${key}`));
      sections.push({ heading, rows });
    }
    if (!sections.length) return;

    // Native search can hide rows without re-rendering the settings application.
    // Watch only the visibility attributes of the Patchwork rows in this form.
    function sync() {
      for (const { heading, rows } of sections) {
        const first = rows.find(row => !row.hidden && !row.classList.contains("hidden") &&
          doc.defaultView.getComputedStyle(row).display !== "none");
        if (!first) heading.remove();
        else if (first.previousElementSibling !== heading) first.before(heading);
      }
    }
    const observer = new doc.defaultView.MutationObserver(sync);
    for (const { rows } of sections) {
      for (const row of rows) observer.observe(row, { attributeFilter: ["hidden", "class", "style"] });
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
