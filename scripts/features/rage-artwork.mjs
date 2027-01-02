import { MODULE_ID } from "../constants.mjs";
import { liveElements } from "../live-elements.mjs";
import { RAGE, characterArt, tokenArt, imagePath, createRageConfig } from "./rage-config.mjs";

// PF2e's Effect: Rage sets this prepared RollOption in the "all" domain.
// Do not key off a feat, localized effect name, temporary HP or class.
const raging = actor => actor?.type === "character" && actor.rollOptions?.all?.rage === true;

// Private rolls and initiative never get a persistent marker. Initiative can
// still become private in Silent GM Initiative's later pre-create hook.
const localRoll = message => !!(message.blind || message.whisper?.length || message.flags?.core?.initiativeRoll);

function visibleRoll(message, game) {
  if (!message.isRoll || message.visible !== true || message.isContentVisible !== true) return false;
  const user = game.user;
  if (!user?.id) return false;
  const addressed = message.whisper?.includes(user.id);
  if (message.blind) return user.isGM === true && addressed === true;
  return !message.whisper?.length || addressed || message.author?.id === user.id;
}

function visibleCard(message, game) {
  return message.isContentVisible === true && message.visible !== false &&
    (!localRoll(message) || visibleRoll(message, game)) &&
    message.style !== globalThis.CONST?.CHAT_MESSAGE_STYLES?.OOC &&
    !message.flags?.[MODULE_ID]?.silentInitiative;
}

export function chatImage(message, game) {
  if (!visibleCard(message, game)) return "";
  const doc = message.token;
  if ((message.speaker?.token && !doc) || doc?.hidden || doc?.disposition === -2) return "";
  const actor = doc?.actor ?? message.speakerActor;
  const config = characterArt(actor, game);
  if (!config || !["token", "portrait", "custom"].includes(config.chat)) return "";
  return imagePath(config[config.chat]);
}

// Each authorized viewer remembers the state at creation for this session.
// Never infer historical Rage from the character's current state on render.
function createChatPortraits(getGame, images) {
  let remembered = new WeakMap(), decorated = new WeakMap(), early = new WeakMap();
  let waiting = new WeakMap(), painted = new WeakSet();
  const views = new Map(), deleted = new WeakSet(), queued = new WeakMap();
  // A local roll is undecided until its create hook runs. A public marker
  // can never authorize a private or initiative portrait.
  const marked = message => localRoll(message) ? remembered.get(message) :
    message.flags?.[MODULE_ID]?.rageAvatar === true && !deleted.has(message);
  function remember(message) {
    if (!localRoll(message) || remembered.has(message)) return;
    remembered.set(message, false);
    const roots = early.get(message);
    early.delete(message);
    if (!visibleRoll(message, getGame())) return;
    const actor = message.token?.actor ?? message.speakerActor;
    if (!raging(actor) || !message.author?.id) return;
    const authorized = message.author.id === getGame().user.id ? actor.isOwner :
      message.author.isGM || actor.testUserPermission?.(message.author, "OWNER");
    if (!authorized || !chatImage(message, getGame())) return;
    remembered.set(message, true);
    for (const html of roots ?? []) render(message, html);
  }
  function forget(message) {
    if (localRoll(message)) remembered.set(message, false);
    early.delete(message);
    if (message.flags?.[MODULE_ID]?.rageAvatar === true) deleted.add(message);
  }
  // If a private render precedes creation, only creation can authorize it.
  // History never schedules work. Keep neither the card nor its message alive.
  function awaitCreation(message, html) {
    const roots = early.get(message) ?? liveElements();
    roots.add(html);
    early.set(message, roots);
    waiting.set(html, roots);
  }
  function restore(html, message) {
    // Popouts can move a previously painted header without its original root.
    const slots = decorated.get(html) ?? (painted.has(message) &&
      html.querySelectorAll("header.message-header > .portrait > img[data-patchwork-rage]"));
    if (!slots) return;
    decorated.delete(html);
    for (const img of slots) images.restore(img);
  }
  function paint(message, html, path) {
    // A private card can have a hidden PF2e portrait before the visible one.
    // Match native artwork without forcing layout or revealing hidden elements.
    const slots = html.querySelectorAll("header.message-header > .portrait > img");
    if (!slots.length) return restore(html);
    decorated.set(html, slots);
    painted.add(message);
    let native;
    if (slots.length > 1) {
      const actor = message.token?.actor ?? message.speakerActor;
      native = [actor?.img, message.token?.texture?.src, actor?.prototypeToken?.texture?.src]
        .filter(Boolean).map(src => URL.parse(src, html.baseURI)?.href);
    }
    for (const img of slots) {
      if (img.closest(".message-content")) continue;
      if (native && !native.includes(img.src)) images.restore(img);
      else images.show(img, path);
    }
  }
  // PF2e prepends its portrait after awaiting the core render. Share one
  // frame per window, but keep every distinct sidebar and popout element.
  function queueFor(view) {
    const pending = new Map();
    let frame = null;
    function flush() {
      frame = null;
      for (const [html, message] of pending) {
        pending.delete(html);
        queued.delete(html);
        try {
          // A popout can adopt a card before the frame without a second render.
          const current = html.ownerDocument?.defaultView;
          const path = current && !current.closed && !html.hidden && marked(message) && chatImage(message, getGame());
          if (path) paint(message, html, path);
          else restore(html, message);
        } catch {
          // A stale speaker or header must not block other cards in the frame.
          restore(html);
          console.warn("PF2e Patchwork | Could not display a Rage chat portrait.");
        }
      }
    }
    function close() {
      if (frame !== null) view.cancelAnimationFrame?.(frame);
      for (const html of pending.keys()) queued.delete(html);
      pending.clear();
      view.removeEventListener?.("pagehide", onHide);
      views.delete(view);
    }
    function onHide() {
      close();
      images.restoreAll(view);
    }
    function add(html, message) {
      queued.set(html, pending);
      pending.set(html, message);
      if (frame === null) frame = view.requestAnimationFrame(flush);
    }
    const queue = { close, add };
    views.set(view, queue);
    view.addEventListener?.("pagehide", onHide, { once: true });
    return queue;
  }
  function render(message, html) {
    // Reuse can cross windows. Only the latest render owns this root.
    const prior = queued.get(html), roots = waiting.get(html);
    if (prior) { prior.delete(html); queued.delete(html); }
    if (roots) { roots.delete(html); waiting.delete(html); }
    const state = marked(message);
    if (state === false) return restore(html, message);
    const view = html.ownerDocument?.defaultView;
    if (view && !view.closed && !html.hidden && visibleCard(message, getGame())) {
      if (state) return (views.get(view) ?? queueFor(view)).add(html, message);
      awaitCreation(message, html);
    }
    restore(html, message);
  }
  function clear() {
    for (const queue of views.values()) queue.close();
    images.restoreAll();
    remembered = new WeakMap();
    early = new WeakMap();
    waiting = new WeakMap();
    decorated = new WeakMap();
    painted = new WeakSet();
  }
  return { remember, forget, render, clear };
}

// A dynamic ring may display a distinct PIXI texture view over the native
// subject. A shared atlas alone does not establish that the frames match.
function sameView(a, b) {
  if (a === b) return true;
  if (!a?.baseTexture || a.baseTexture !== b?.baseTexture || a.destroyed || b.destroyed ||
      a.rotate !== b.rotate) return false;
  return ["frame", "orig", "trim"].every(key => {
    const left = a[key], right = b[key];
    return left === right || (left && right &&
      ["x", "y", "width", "height"].every(axis => left[axis] === right[axis]));
  });
}

// Change only the rendered mesh, leaving TokenDocument, Token.texture and
// prototype artwork native. Core handles sizing, mirroring and ring visuals.
export function createRageTokens(getGame, loadTexture) {
  const active = new Map();
  function release(token) {
    const record = active.get(token);
    if (!record) return;
    active.delete(token);
    if (!token.destroyed && record.texture && token.mesh === record.mesh &&
        !record.mesh.destroyed && record.mesh.texture === record.texture) {
      record.mesh.texture = token.texture === record.base && !record.original.destroyed
        ? record.original : token.texture ?? record.original;
      token.renderFlags?.set({ refreshSize: true });
    }
  }
  function wanted(token) {
    const doc = token.document, actor = doc?.actor;
    if (!raging(actor) || token.destroyed || token.isPreview || !token.mesh || token.mesh.destroyed ||
        !token.texture || doc.hidden && !getGame().user.isGM) return "";
    // Yield to native transformations and other prepared texture overrides.
    if (doc._source?.texture?.src && doc.texture?.src !== doc._source.texture.src) return "";
    const subject = doc._source?.ring?.subject?.texture;
    if (doc.ring?.enabled && doc._source?.ring?.subject && doc.ring.subject?.texture !== subject) return "";
    return tokenArt(characterArt(actor, getGame()), doc);
  }
  function nativeView(token) {
    return token.mesh.texture === token.texture ||
      (token.document.ring?.enabled && sameView(token.mesh.texture, token.texture));
  }
  function apply(record, texture) {
    const mesh = record.mesh;
    record.original = mesh.texture;
    mesh.texture = texture;
    // Some PIXI meshes retain their own view when assigned a texture.
    if (sameView(mesh.texture, texture)) record.texture = mesh.texture;
  }
  function sync(token) {
    const path = wanted(token), mesh = token.mesh, previous = active.get(token);
    if (previous && path === previous.path && previous.mesh === mesh && token.texture === previous.base) {
      // A redraw may create a fresh native view. Restore that exact view on exit.
      if (previous.texture && mesh.texture !== previous.texture && nativeView(token)) {
        apply(previous, previous.texture);
      }
      return;
    }
    release(token);
    if (!path || !nativeView(token)) return;
    const record = { path, mesh, base: token.texture, original: mesh.texture, actorId: token.document.actor.id };
    active.set(token, record);
    return (async () => {
      let texture;
      try { texture = await loadTexture(path); }
      catch { return; } // An unavailable image keeps the native texture.
      if (active.get(token) !== record || wanted(token) !== path || token.mesh !== mesh ||
          token.texture !== record.base || !nativeView(token) || !texture?.valid || texture.destroyed) return;
      apply(record, texture);
      token.renderFlags?.set({ refreshSize: true });
    })();
  }
  return {
    sync, release,
    refresh(token, flags) {
      // Position-only updates are frequent during movement. Recheck effects
      // and native redraws, including a mesh replaced by Foundry.
      const record = active.get(token);
      if (flags?.refreshEffects || (record && (token.mesh !== record.mesh ||
          token.mesh?.texture !== (record.texture ?? record.original) || token.texture !== record.base))) sync(token);
    },
    removeActor(id) {
      for (const [token, record] of active) if (record.actorId === id) release(token);
    },
    checkActive() { for (const token of active.keys()) sync(token); },
    clear() { for (const token of active.keys()) release(token); }
  };
}

function createImages() {
  const originals = new WeakMap();
  const active = liveElements();
  function restore(img) {
    const record = originals.get(img);
    if (!record) return;
    originals.delete(img);
    active.delete(img);
    img.removeEventListener("error", record.failed);
    img.removeAttribute("data-patchwork-rage");
    if (img.getAttribute("srcset") === record.candidate) img.removeAttribute("srcset");
  }
  function show(img, path) {
    if (!img) return;
    // PF2e marks the portrait data-edit="img". Keep src available to the
    // native editor at all times, even while another image is displayed.
    const candidate = path.replaceAll(" ", "%20").replaceAll(",", "%2C");
    const previous = originals.get(img);
    if (previous && previous.candidate === candidate && img.getAttribute("srcset") === candidate) return;
    restore(img);
    const original = img.getAttribute("src");
    if (!path || !original || original === path || img.hasAttribute("srcset")) return;
    const failed = () => restore(img);
    originals.set(img, { candidate, failed });
    active.add(img);
    img.addEventListener("error", failed, { once: true });
    img.setAttribute("data-patchwork-rage", "");
    img.setAttribute("srcset", candidate);
  }
  function restoreAll(view) {
    for (const img of active) if (!view || img.ownerDocument.defaultView === view) restore(img);
  }
  return { show, restore, restoreAll };
}

// Decorate only an existing portrait that belongs to the current actor. Both
// providers keep control of permissions, placement, custom art and visibility.
function providerImage(app, game, canvas) {
  if (!app?.rendered) return null;
  if (app.id === "pf2e-hud-persistent" && game.modules.get("pf2e-hud")?.active &&
      app.key === "persistent" && app.actor?.type === "character" && app.worldActor) {
    const img = app.element?.querySelector('[data-panel="portrait"] > .avatar[data-action="open-sheet"] > img.image:not(.custom)');
    if (img && img.getAttribute("src") === app.worldActor.img) return { actor: app.actor, img };
  }
  if (app !== canvas?.hud?.imageHover || !game.modules.get("image-hover")?.active) return null;
  const token = app.object, actor = token?.actor, doc = token?.document;
  if (actor?.type !== "character" || !doc || doc.hidden || doc.disposition === -2) return null;
  const specific = doc.flags?.["image-hover"]?.specificArt;
  if (specific && specific !== "path/image.png") return null;
  const img = app.element?.querySelector('[data-application-part="body"] > img:only-child, :scope > img:only-child');
  const src = img?.getAttribute("src");
  if (!src) return null;
  // When the normal token and portrait share a file, the URL alone
  // cannot distinguish Image Hover's character and token modes.
  if (src === actor.img && src === doc.texture?.src) {
    if (!game.settings.settings?.has("image-hover.artType")) return null;
    const mode = game.settings.get("image-hover", "artType");
    if (!["character", "token", "wildcard", "linked"].includes(mode)) return null;
    if (mode === "token" || (mode === "wildcard" && actor.prototypeToken?.randomImg) ||
        (mode === "linked" && !doc.actorLink)) return { actor, img, doc };
  }
  if (src === actor.img) return { actor, img };
  if (src === doc.texture?.src) return { actor, img, doc };
  return null;
}

export function createRageArtwork({ hooks, getGame, getCanvas, getPicker,
  loadTexture = path => globalThis.foundry.canvas.loadTexture(path) }) {
  const config = createRageConfig({ getGame, getPicker });
  const tokens = createRageTokens(getGame, loadTexture);
  const images = createImages(), sheets = new Map(), listeners = [];
  const portraits = createChatPortraits(getGame, images);
  let running = false;
  function updatePortrait(app, img) {
    const actor = app.actor;
    const art = raging(actor) && characterArt(actor, getGame());
    images.show(img, imagePath(art?.portrait));
  }
  const providers = new Map();
  function closeProvider(app) {
    images.restore(providers.get(app)?.img);
    providers.delete(app);
  }
  function provider(app) {
    const view = providerImage(app, getGame(), getCanvas());
    if (providers.get(app)?.img !== view?.img) closeProvider(app);
    if (!view) return;
    providers.set(app, view);
    const art = raging(view.actor) && characterArt(view.actor, getGame());
    images.show(view.img, view.doc ? tokenArt(art, view.doc) : imagePath(art?.portrait));
  }
  function closeSheet(app) {
    images.restore(sheets.get(app));
    sheets.delete(app);
  }
  function sheet(app, html) {
    const root = html?.querySelector ? html : html?.[0];
    const img = root?.querySelector(".tab.character .image-container > img.actor-image");
    if (!img || app.actor?.type !== "character") { closeSheet(app); return; }
    if (sheets.get(app) !== img) closeSheet(app);
    sheets.set(app, img);
    updatePortrait(app, img);
  }
  function updateActor(actor) {
    if (actor?.type !== "character") return;
    if (characterArt(actor, getGame())) {
      for (const token of actor.getActiveTokens?.() ?? []) tokens.sync(token);
    } else tokens.removeActor(actor.id);
    for (const [app, view] of [...providers]) if (view.actor.id === actor.id) provider(app);
    for (const [app, img] of sheets) {
      if (!img.isConnected) closeSheet(app);
      else if (app.actor?.id === actor.id) updatePortrait(app, img);
    }
  }
  const effect = item => { if (item.type === "effect") updateActor(item.actor); };
  const canvasReady = () => {
    const hud = globalThis.foundry?.applications?.instances?.get?.("pf2e-hud-persistent");
    if (hud) provider(hud);
    const canvas = getCanvas();
    if (canvas?.hud?.imageHover?.rendered) provider(canvas.hud.imageHover);
    for (const token of canvas?.tokens?.placeables ?? []) tokens.sync(token);
  };
  const expiry = () => {
    tokens.checkActive();
    for (const app of [...providers.keys()]) provider(app);
    for (const [app, img] of sheets) updatePortrait(app, img);
  };

  function stamp(message, _data, _options, userId) {
    if (localRoll(message) || userId !== getGame().user?.id || message.author?.id !== userId) return;
    const actor = message.token?.actor ?? message.speakerActor;
    if (!actor?.isOwner || !raging(actor) || !chatImage(message, getGame())) return;
    // Only a Boolean on new eligible messages. No paths or chat history writes.
    message.updateSource({ [`flags.${MODULE_ID}.rageAvatar`]: true });
  }
  function disable() {
    if (!listeners.length) return;
    portraits.clear();
    for (const [name, id] of listeners.splice(0)) hooks.off(name, id);
    config.clear();
    for (const app of providers.keys()) closeProvider(app);
    tokens.clear();
    for (const app of sheets.keys()) closeSheet(app);
  }
  function sync() {
    if (!running) return;
    if (getGame().settings.get(MODULE_ID, RAGE) !== true) { disable(); return; }
    if (listeners.length) return;
    const on = (name, fn) => listeners.push([name, hooks.on(name, fn)]);
    for (const prototype of [true, false]) {
      const name = prototype ? "PrototypeTokenConfigPF2e" : "TokenConfigPF2e";
      on("render" + name, (app, html) => config.render(app, html, prototype));
      on("close" + name, config.remove);
    }
    for (const name of ["PersistentPF2eHUD", "ImageHoverHUD"]) {
      on("render" + name, provider);
      on("close" + name, closeProvider);
    }
    on("renderActorSheetPF2e", sheet);
    on("closeActorSheetPF2e", closeSheet);
    on("drawToken", tokens.sync);
    on("refreshToken", tokens.refresh);
    on("destroyToken", tokens.release);
    on("updateToken", doc => {
      if (doc.object) tokens.sync(doc.object);
      const hover = getCanvas()?.hud?.imageHover;
      if (hover?.rendered && hover.object?.document === doc) provider(hover);
    });
    on("canvasReady", canvasReady);
    on("canvasTearDown", () => {
      tokens.clear();
      for (const app of providers.keys()) closeProvider(app);
    });
    on("updateActor", updateActor);
    on("deleteActor", actor => {
      tokens.removeActor(actor.id);
      for (const [app, view] of providers) if (view.actor.id === actor.id) closeProvider(app);
      for (const app of sheets.keys()) if (app.actor?.id === actor.id) closeSheet(app);
    });
    for (const name of ["createItem", "updateItem", "deleteItem"]) on(name, effect);
    on("updateWorldTime", expiry);
    on("updateCombat", expiry);
    on("preCreateChatMessage", stamp);
    on("createChatMessage", portraits.remember);
    on("deleteChatMessage", portraits.forget);
    on("renderChatMessageHTML", portraits.render);
    canvasReady();
    for (const app of Object.values(globalThis.ui?.windows ?? {})) {
      if (app.actor?.type === "character") sheet(app, app.element);
    }
  }
  return { start() { running = true; sync(); }, sync, stop() { running = false; disable(); } };
}
