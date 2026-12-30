# Getting Started

[Documentation](../README.md) · [Project README](../../README.md)

## Installation

Install using the manifest URL in the [project README](../../README.md#installation),
then enable **PF2e Patchwork** through **Manage Modules** in a PF2e world.

### Manual ZIP installation and updates

1. Back up the world and existing installation; stop the world before replacing files.
2. Download `pf2e-patchwork-qol-vVERSION.zip` and its `.sha256` file from the same
   [official release](https://github.com/SoundSherpa/pf2e-patchwork/releases).
3. Verify the ZIP's SHA-256 against that checksum. Do not install a GitHub source archive.
4. Extract it into Foundry's `Data/modules` directory. The final path must be
   `Data/modules/pf2e-patchwork-qol/module.json`, without an extra nested module folder.
5. Restart Foundry and hard-refresh connected browsers after updating. Confirm
   installed and runtime versions agree using the read-only checks below.

The module ID is `pf2e-patchwork-qol`. Preserve that folder name and its settings namespace.

## Compatibility

Patchwork requires **Foundry VTT generation 14** and **Pathfinder 2e**. Version
1.1.4 was tested with Foundry VTT **14.371** and Pathfinder 2e **8.7.2**.

| Optional module | Integration boundary |
| --- | --- |
| About Face + libWrapper | Only recognized horizontal-flip policies, animation/update markers, and delayed-flip queue APIs. Unknown contracts retain native/provider behavior; rotation and unsupported modes remain provider-owned. |
| Dice So Nice | Covered GM initiative presentation uses skip flags and the message-preprocessing hook. Other animations are unaffected; custom overlays need separate verification. |
| Unified Spellbook | Matching native character-sheet Unified View rows. Source inspection used 1.0.0; it is not a guarantee for every interface or later version. |
| PF2e HUD | Matching spell sidebar rows and resolver API. Source inspection used 2.57.0; shortcuts, radial menus, and arbitrary popups are not covered. The standard persistent portrait follows the Rage portrait. Custom avatars take priority. |
| Image Hover | Follows the selected portrait or token art during Rage. Specific hover images take priority. |
| PF2e Toolbelt | Optional discard-only Hero Actions integration checks the inspected 3.61.3 API, enabled Hero Actions, and readable hands. Other versions/contracts skip discarding while normal Hero Point resets remain usable. |

The provider inspection versions above identify evidence, not recommended latest
versions. Patchwork has no mandatory third-party module dependency. Missing optional
modules do not disable unrelated features. Theme/provider updates can change UI
structures; use the matching feature guide before relying on coverage.

## Finding settings

1. Open **Game Settings → Configure Settings → PF2e Patchwork**.
   The sections stay expanded. You see only groups with settings available
   to you. Search hides the headings until you clear the search box.
2. As GM, open **Hero Points → Session Hero Points — Configure…** to save
   character preferences. Run confirmed resets from the Party Sheet.
3. For [Rage Artwork](interface-and-presentation.md#rage-artwork), the GM enables
   the world setting under **Token Appearance** and saves. Then open the
   character's **Prototype Token → Appearance → Rage Artwork**, check
   **Enable Rage Artwork**, choose a **Rage Token Image**, and save.
4. For [Hand Management](hand-management.md), the GM turns on the rule
   under **Combat & Movement**. In the same section, each player and GM
   can set **Hand Management Display** to **Chat** or **Dialog**.
5. For [Alchemist Vial Reminder](alchemist-vial-reminder.md), the GM
   turns it on under **Combat & Movement**. It starts off. After each
   complete 10 minutes of world time outside combat, check your newest
   whisper. Click **Refill** to add the number shown or use your character
   sheet. Enable **Also Whisper Vial Reminders to the GM** to send the
   active GM a read-only copy. A successful button refill removes the
   whisper from both chats.
6. Client preferences under **Interface & Chat** apply independently on each
   browser. Find **Log Startup Diagnostics** under **Diagnostics**.
7. Save settings, then use the feature's normal interface. Special locations are
   linked from the [documentation index](../README.md).

Spell icons use a character/client button rather than a visible module-setting
checkbox. Spellcasting locks belong to the actor. Playlist curation is a GM action
in the Playlists sidebar. None of these requires a new global setting.

## Troubleshooting

- **Updated files, old behavior:** restart Foundry and hard-refresh each browser.
  Compare `game.modules.get("pf2e-patchwork-qol")?.version` with
  `game.modules.get("pf2e-patchwork-qol")?.api?.version` in the Console. These reads
  change nothing.
- **Missing controls:** confirm the feature is enabled, the user has native
  permission, and the interface matches a documented supported surface. Movement
  History also requires a participating token in a started encounter.
- **Hands full:** look above the chat input for your private card. If chat
  is hidden, use the dialog. Items created directly into full hands stay
  in your inventory as **Worn**. Free a hand and draw the same item.
- **Missing vial reminder.** Check that the player is online, owns the
  character and can send whispers. To see a copy as the active GM, check
  both vial settings. A full pool, combat or an unchanged reminder still
  last in chat can explain the silence. See
  [who gets a whisper](alchemist-vial-reminder.md#who-gets-a-whisper).
- **Missing Refill button.** Check the [newest reminder for your character](alchemist-vial-reminder.md#refill-from-chat)
  in this session. A reload, combat or a change to the vial supply ends
  the offer. Only one player gets the button for a shared character.
  A reminder sent by the GM because of restricted player whisper
  permissions is read-only.
- **Missing optional integration:** check its module is active and its version/API
  matches the documented contract. Normal Hero Point updates do not require Toolbelt.
- **Unexpected playlist playback:** check native Scene Playlist assignments and
  the [audio conflict guidance](scene-audio.md#automatic-daynight-playlists).
- **Interrupted or uncertain reset:** inspect Hero Points and Toolbelt hands before
  another attempt. Recovery clears a guard, not resources; it never replays work.
- **Reporting a bug:** follow the [support instructions](../../README.md#support-and-issues).
  Startup diagnostics are optional and report versions/feature status; inspect any
  other console output before sharing it. Do not publish campaign data.

For safe compatibility testing, use a backed-up test world and change one relevant
setting/module at a time. Existing multi-GM and cross-client limits are described
in the [Hero Points](session-hero-points.md#interrupted-operations) and
[movement](token-movement-history.md#permissions-and-limits) guides.
