# Changelog

## v1.2.1

### Performance Improvements

- Reduced unnecessary processing when rendering chat messages, Hero Point receipts, Rage portraits and Alchemist Vial reminders.
- Improved chat sidebar and popout handling.
- Reduced unnecessary interface processing during token refreshes and canvas panning.
- Improved cleanup of chat decorations when visibility changes.

## v1.2.0

### Hand Management

- Added optional **Hand Management**. The GM can enable it to use each character’s PF2e hand count.
- When your hands are full, stow, put away, drop or change your grip on held items to complete a draw automatically. **Ignore once** skips the limit for that action.
- Choose a private **Chat** card (default) or **Dialog**. If chat is hidden, the dialog keeps your selections.
- New items that won’t fit in your hands stay in inventory as worn, with a warning.

### Alchemist Vial Reminder

- Added an optional private reminder that tells alchemists how many Versatile Vials they can replenish. It combines time jumps, skips full characters and avoids repeating an unchanged reminder while it’s last in chat.
- Vial reminders now go only to players by default. Enable **Also Whisper Vial Reminders to the GM** to include the active GM.
- Players can refill the offered Versatile Vials directly from their latest reminder. Each button works once and expires when the vial count changes, including manual refills.
- Refilling Versatile Vials from chat now removes the used reminder and its GM copy after PF2e confirms the refill. Manual refills leave the card in chat with the button removed.

## v1.1.4

### Hero Point rerolls

- Spend another Hero Point on the same eligible check. Right-click the newest chat card and choose **Reroll with Another Hero Point**. Each paid reroll costs one point. PF2e keeps the newest result by default and respects compatible house rules such as PF2e Workbench’s **Use highest roll**.
- Hover over an **H** on the chat card or focus it with Tab to see the previous total, the new roll and the result kept for that point.
- Multiple rerolls and receipts start enabled. The GM can turn either off under **Hero Points**. Existing world settings are preserved.
- To hide PF2e’s three free reroll choices in your own chat menu, enable **Interface & Chat → Hide Free Reroll Options**. This starts off for each user.
- Patchwork warns you if it detects that a repeat reroll left the wrong initiative total in the tracker. Ask the GM to check the tracker against the kept result.

### Settings

Section headings now sit between Foundry’s settings cards. They disappear while you search and return when you clear the search.

### Optional Combat Conductor integration

Combat Conductor is optional. In version 0.18.11, a spell such as Fireball can lose its link to a saving throw after PF2e’s first Hero Point reroll. If you see **Native save unavailable** or a reroll warning, have the GM check the kept result and remaining Hero Points before spending another point or applying damage. Repeat rerolls on managed attacks, saves and bombs still need live verification.

## v1.1.3

This update brings together all changes since v1.0.0. You can update directly from v1.0.0.

### Rage Artwork

- Give a character a different token image, character portrait, or chat avatar during Rage. Each image is optional. You can also override the token image for a single placed token.
- To get started, the GM enables **Rage Artwork** under **Configure Settings → PF2e Patchwork → Token Appearance**. Then open the character’s **Prototype Token → Appearance → Rage Artwork** and choose the images.
- Dynamic rings are supported. The standard PF2e HUD portrait follows the character portrait, and Image Hover follows its selected artwork type. Custom HUD avatars, specific hover images, and existing token transformations take priority. The token and sheet return to their usual artwork when Rage ends.
- New chat cards can show the Rage avatar on public, Self, Private GM, Blind GM, and ordinary initiative rolls. Foundry’s visibility rules and Silent GM Initiative still apply. Private and initiative portraits are remembered for the current session only.

### Settings

- Find related controls in six expanded sections with icons and dividers — **Hero Points**, **Combat & Movement**, **Token Appearance**, **Scene Audio**, **Interface & Chat**, and **Diagnostics**.
- Sections with no visible controls disappear when you search or lack permission to use them. Existing preferences and permissions are preserved.

### Hero Point resets

- Patchwork now checks that each requested Hero Point change took effect. If an update was cancelled or failed, the reset no longer reports success for that character or discards their Hero Action cards.
- Changing the active party or disabling card discards during a reset stops pending discards.
- Fixed an interruption during reset startup that could leave the reset marked as running.

### Performance and compatibility

- Reduced unnecessary spellcasting interface updates, token targeting refreshes, and day/night playlist checks.
- Updated verified compatibility to **Foundry VTT 14.371** and **Pathfinder 2e 8.7.2**. Foundry v14 remains required. No additional modules are required.

## v1.0.0

Initial stable release of PF2e Patchwork for Foundry VTT v14 and Pathfinder 2e.

- Hide GM target indicators from players while preserving native targeting and player indicators.
- Automate scene-assigned day/night playlists using native fades; copy selected playing tracks without interrupting playback.
- Customize client pause-banner position and chat toolbar layout, icon size, and spacing.
- Improve supported About Face horizontal flip animations through its optional integration.
- Control covered GM initiative presentation with four alliance-visibility modes while preserving native initiative calculations and player rolls.
- Show structured spell information on supported native PF2e, Unified Spellbook, and PF2e HUD surfaces, with per-character/client icon preferences.
- Protect supported manual spell edit, delete, and unprepare controls using actor-specific spellcasting locks; preserve casting and legitimate document automation.
- Reset configured party Hero Point amounts after explicit GM preview and confirmation, with optional PF2e Toolbelt batch card discarding. Players draw replacement cards themselves.
- Reset native traveled distance or immediately undo recorded movement from the left combat Token HUD; retain authorized macro access outside combat.
- Include compact accessible controls, six user guides, the playlist screenshot, MIT licensing, and AI-assisted development disclosure.

### Scope and limitations

- Optional provider contracts and spell interface coverage are partial; unsupported interfaces are documented in the guides.
- Hero Point and movement overlap guards are not atomic cross-client locks. Inspect uncertain operations before another attempt.
- Configurable audio crossfades, interactive dice selection, and wall-aware pathfinding are not included.
