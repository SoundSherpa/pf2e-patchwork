import { MODULE_ID } from "../constants.mjs";

export const RAGE = "rageArtwork";
export const TOKEN_OVERRIDE = "rageTokenImage";
export const CHAT_CHOICES = ["default", "token", "portrait", "custom"];

export function registerRageSetting(settings, onChange) {
  settings.register(MODULE_ID, RAGE, {
    name: "PATCHWORK.Rage.Title", hint: "PATCHWORK.Rage.Hint",
    type: Boolean, default: false, config: true, scope: "world", restricted: true, onChange
  });
}

// Paths can come from another user's token. Load only local image files.
export function imagePath(value) {
  const path = typeof value === "string" ? value.trim() : "";
  if (!path || /^\/\/|[:\\?#\x00-\x1f]/i.test(path) ||
    !/\.(?:avif|gif|jpe?g|png|webp)$/i.test(path)) return "";
  try {
    const decoded = decodeURIComponent(path);
    return /^\/\/|[:\\?#\x00-\x1f]|(?:^|\/)\.\.(?:\/|$)/i.test(decoded) ? "" : path;
  } catch { return ""; }
}

export function characterArt(actor, game) {
  if (actor?.type !== "character") return null;
  // Scene tokens inherit a copy of prototype flags at creation. Look up the
  // current prototype instead so existing tokens also see later edits.
  const base = game.actors?.get(actor.id) ?? actor;
  const config = base.prototypeToken?.flags?.[MODULE_ID]?.[RAGE];
  return config?.enabled === true ? config : null;
}

export function tokenArt(config, doc) {
  if (!config) return "";
  return imagePath(doc?.flags?.[MODULE_ID]?.[TOKEN_OVERRIDE]) || imagePath(config.token);
}

// Plain form fields go through PF2e's native preview, cancel and submit paths.
// Only the prototype owns shared configuration. Placed tokens get a separate key.
export function createRageConfig({ getGame, getPicker = () => globalThis.foundry?.applications?.apps?.FilePicker?.implementation }) {
  const panels = new Map();
  const loc = key => getGame().i18n.localize(`PATCHWORK.Rage.${key}`);
  function remove(app) {
    panels.get(app)?.remove();
    panels.delete(app);
  }

  function render(app, html, prototype) {
    const token = app.token, actor = app.actor ?? token?.actor;
    const target = prototype ? actor : token;
    if (actor?.type !== "character" || app.isEditable === false ||
        target?.canUserModify?.(getGame().user, "update") !== true) { remove(app); return; }
    if (!prototype && !characterArt(actor, getGame())) { remove(app); return; }
    const root = html?.querySelector ? html : html?.[0];
    const tab = '.tab[data-tab="appearance"]';
    const section = root?.matches?.(tab) ? root : root?.querySelector(tab);
    if (!section) return;
    const host = section.querySelector(".token-image-group");
    if (!host) { remove(app); return; }
    const previous = panels.get(app);
    if (previous?.previousElementSibling === host) return;
    // Appearance is a replaceable ApplicationV2 part. Move an edited panel
    // with its unsaved values and picker callbacks until native close/cancel.
    if (previous?.dataset.edited) { host.after(previous); return; }
    const expanded = previous?.open ?? false;
    remove(app);
    const doc = host.ownerDocument;
    function make(parent, tag, text) {
      const element = doc.createElement(tag);
      if (text) element.textContent = text;
      parent?.append(element);
      return element;
    }
    const panel = make(null, "details");
    panel.className = "patchwork-rage";
    panel.open = expanded;
    // Opening and saving unrelated native settings should not create an
    // empty flags object on every character and placed token in the world.
    const pendingNames = new Map();
    const edited = () => {
      panel.dataset.edited = "true";
      for (const [input, name] of pendingNames) input.name = name;
      pendingNames.clear();
    };
    panel.addEventListener("input", edited);
    panel.addEventListener("change", edited);
    panel.addEventListener("invalid", () => { panel.open = true; }, true);
    make(panel, "summary", loc("Title"));
    const flags = token?.flags?.[MODULE_ID] ?? {};
    const config = flags[RAGE] ?? {};
    const prefix = `flags.${MODULE_ID}.`;
    function field(label, key, tag = "input") {
      const group = make(panel, "div");
      group.className = "form-group";
      const caption = make(group, "label", loc(label));
      const fields = make(group, "div");
      fields.className = "form-fields";
      const input = make(fields, tag);
      const name = prefix + (prototype ? RAGE + "." : "") + key;
      if (Object.hasOwn(flags, prototype ? RAGE : TOKEN_OVERRIDE)) input.name = name;
      else pendingNames.set(input, name);
      input.id = (app.id || root.id) + "-patchwork-" + key;
      caption.htmlFor = input.id;
      return { group, fields, input };
    }
    function image(label, key) {
      const { group, fields, input } = field(label, key);
      input.type = "text";
      input.value = (prototype ? config[key] : flags[key]) ?? "";
      const validate = () => input.setCustomValidity(input.value.trim() && !imagePath(input.value) ? loc("Invalid") : "");
      input.addEventListener("input", validate);
      validate();
      const browse = make(fields, "button");
      browse.type = "button";
      browse.title = loc("Browse");
      browse.setAttribute("aria-label", loc("Browse") + " — " + loc(label));
      make(browse, "i").className = "fa-solid fa-folder-open";
      browse.addEventListener("click", async () => {
        try {
          const Picker = getPicker();
          const picker = new Picker({ type: "image", current: input.value, callback: path => {
            if (panels.get(app) !== panel || !panel.isConnected || !target.canUserModify(getGame().user, "update")) return;
            input.value = path;
            for (const type of ["input", "change"]) input.dispatchEvent(new doc.defaultView.Event(type, { bubbles: true }));
          } });
          await picker.render({ force: true });
        } catch { globalThis.ui?.notifications?.warn(loc("PickerUnavailable")); }
      });
      return { group, input };
    }
    if (prototype) {
      const enabled = field("Enable", "enabled").input;
      enabled.type = "checkbox";
      enabled.checked = config.enabled === true;
      image("Token", "token");
      image("Portrait", "portrait");
      const chat = field("Chat", "chat", "select").input;
      for (const choice of CHAT_CHOICES) make(chat, "option", loc(`Choices.${choice}`)).value = choice;
      chat.value = CHAT_CHOICES.includes(config.chat) ? config.chat : "default";
      const custom = image("Custom", "custom");
      const toggle = () => {
        custom.group.hidden = custom.input.disabled = chat.value !== "custom";
      };
      chat.addEventListener("change", toggle);
      toggle();
      make(panel, "p", loc("Help")).className = "hint";
    } else {
      image("Override", TOKEN_OVERRIDE);
      make(panel, "p", loc("Inherit")).className = "hint";
    }
    host.after(panel);
    panels.set(app, panel);
  }
  return { render, remove, clear() { for (const app of panels.keys()) remove(app); } };
}
