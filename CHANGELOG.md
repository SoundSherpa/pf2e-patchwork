# Changelog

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
