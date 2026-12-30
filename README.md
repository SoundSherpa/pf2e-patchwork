# PF2e Patchwork

PF2e Patchwork adds optional tools for Pathfinder 2e on Foundry VTT.
Choose the features that suit your table.

**New in v1.2.0** · [Hand Management](docs/guides/hand-management.md) lets you
free a hand and finish a draw in one step. [Alchemist Vial Reminder](docs/guides/alchemist-vial-reminder.md)
tracks time outside combat and lets you refill Versatile Vials from a private
whisper. The GM can enable either feature under **Combat & Movement**.

[![Latest Release](https://img.shields.io/github/v/release/SoundSherpa/pf2e-patchwork?style=flat&label=Latest%20Release)](https://github.com/SoundSherpa/pf2e-patchwork/releases/latest)
[![Foundry VTT](https://img.shields.io/badge/Foundry-v14-orange?style=flat)](https://foundryvtt.com/)
[![Pathfinder 2e](https://img.shields.io/badge/System-PF2e-blueviolet?style=flat)](https://foundryvtt.com/packages/pf2e/)
[![MIT License](https://img.shields.io/github/license/SoundSherpa/pf2e-patchwork?style=flat)](https://github.com/SoundSherpa/pf2e-patchwork/blob/main/LICENSE)

[Features](#features) · [Rage token setup](#rage-artwork) ·
[Requirements](#requirements-and-compatibility) ·
[Installation](#installation) · [Configuration](#configuration) ·
[Documentation](#documentation) · [Support](#support-and-issues) ·
[AI Use](#ai-assisted-development) · [License](#license)

## Features

| Feature | What it does |
| --- | --- |
| [Hide GM Target Indicators](docs/guides/interface-and-presentation.md#hide-gm-target-indicators) | Hides the GM's targeting indicators from players while preserving native targeting and player indicators. This is visual suppression, not removal of targeting data. |
| [Automatic Day/Night Playlists](docs/guides/scene-audio.md#automatic-daynight-playlists) | Switches scene-assigned daytime and nighttime music when darkness crosses a configured threshold. Uses native playlist and track fades. |
| [Save Playing Tracks](docs/guides/scene-audio.md#save-playing-tracks) | Copies selected playing playlist tracks into a new or existing playlist without interrupting playback. |
| [Pause Banner Position](docs/guides/interface-and-presentation.md#pause-banner-position) | Lets each client choose Default, Top, Center, or Bottom positioning. |
| [Chat Toolbar Appearance](docs/guides/interface-and-presentation.md#chat-toolbar-appearance) | Offers Default, Compact, or Custom chat toolbar layout, icon size, and spacing. |
| [Hide Free Reroll Options](docs/guides/interface-and-presentation.md#hide-free-reroll-options) | Hide the three free PF2e rerolls in your own chat menu while keeping eligible Hero Point and Mythic Point actions. |
| [Rage Artwork](#rage-artwork) | Automatically swaps a character's token image when Rage starts and restores the usual image when Rage ends. You can also change the character portrait and chat avatar. |
| [About Face Animation Improvements](docs/guides/interface-and-presentation.md#about-face-animation-improvements) | Improves supported horizontal token flips when About Face and libWrapper are installed. |
| [Silent GM Initiative](docs/guides/interface-and-presentation.md#silent-gm-initiative) | Controls covered GM-rolled initiative chat cards, Dice So Nice presentation, and related notifications without changing initiative values or turn order. |
| [Hand Management](docs/guides/hand-management.md) | When your hands are full, choose what to stow, put away, drop or hold in one hand. Patchwork then finishes your draw or grip change. |
| [Alchemist Vial Reminder](docs/guides/alchemist-vial-reminder.md) | Whispers how many Versatile Vials you can replenish outside combat. Click **Refill** on your newest reminder to add exactly that many. |
| [Spellcasting Information Icons](docs/guides/spellcasting.md#spellcasting-information-icons) | Adds spell indicators on supported interfaces, with an independent preference for each character on each client. |
| [Spellcasting Lock](docs/guides/spellcasting.md#spellcasting-lock) | Protects supported manual spell editing, deletion, and unpreparation controls while preserving normal casting and automation. |
| [Session Hero Point Resets](docs/guides/session-hero-points.md#configure-starting-amounts) | Gives included party characters their configured starting points after explicit GM confirmation, with optional Hero Action card discarding. |
| [Multiple Hero Point Rerolls](docs/guides/session-hero-points.md#multiple-hero-point-rerolls) | Spend another Hero Point on the same eligible check. PF2e keeps the newest result by default and honors compatible keep-highest house rules. |
| [Hero Point Reroll Receipts](docs/guides/session-hero-points.md#hero-point-reroll-receipts) | Hover over each H in chat to see the previous total, the new roll and the total kept for that spend. |
| [Token Movement History](docs/guides/token-movement-history.md) | Adds left-side combat Token HUD controls to reset recorded distance or immediately undo the entire recorded movement. |

## Requirements and Compatibility

- **Required:** Foundry VTT generation 14 and the Pathfinder 2e system. No other module
  is required for Patchwork's core features. Patchwork 1.1.4 was tested
  with Foundry VTT **14.371** and Pathfinder 2e **8.7.2**. Initial playtests
  of 1.2.0 covered Hand Management and the Alchemist Vial Reminder,
  including refills from chat.
- **Optional:** About Face with libWrapper for flip improvements; Dice So Nice for
  covered 3D initiative presentation; Unified Spellbook and PF2e HUD for supported
  spell displays, and PF2e Toolbelt for Hero Action discarding. Rage Artwork also
  supports PF2e HUD portraits and Image Hover.
- Integrations use specific provider APIs and interface structures. Spell interface
  coverage is partial. Hero Action discarding currently requires the inspected
  PF2e Toolbelt **3.61.3** API contract and enabled Hero Actions. Unknown or missing
  providers leave unrelated features available.

See [Getting Started](docs/guides/getting-started.md#compatibility) and the feature
guides for provider requirements and limitations. Wall-aware pathfinding is not
part of Patchwork; the maintainer uses Wayfinder separately.

## Installation

Install from an official GitHub Release using Foundry's **Add-on Modules → Install
Module → Manifest URL** field:

```text
https://github.com/SoundSherpa/pf2e-patchwork/releases/latest/download/module.json
```

Enable **PF2e Patchwork** through **Manage Modules** in a PF2e world. If it is
available in Foundry's package browser, you can also search for **PF2e Patchwork**.
See [Getting Started](docs/guides/getting-started.md#installation) for manual ZIP
installation and updates. GitHub source archives are not Foundry module installers.

## Configuration

Open **Game Settings → Configure Settings → PF2e Patchwork**. A GM controls world
features and access policies. Client settings apply to the current browser.
Multiple Hero Point rerolls and receipts start enabled. Saved choices take precedence.

- **Session Hero Points — Configure…** opens saved character settings. The Party
  Sheet button runs a separate, confirmed reset.
- **Hero Points → Allow Multiple Hero Point Rerolls** lets you spend again. After
  the first Hero Point reroll, right-click the newest card and choose the
  action with the **H** icon. The three **Reroll and keep…** choices cost
  no points. Linked checks require compatible Combat Conductor support.
- **Hero Points → Show Hero Point Reroll Receipts** lets you hover over each
  **H** or focus it with Tab to read the previous, rerolled and kept totals.
  The GM can turn either setting off independently.
- **Combat & Movement → Hand Management** lets the GM enable PF2e hand
  limits. It starts off. Under **Hand Management Display**, choose a
  private **Chat** card (default) or **Dialog**. **Ignore once** skips
  the limit for one draw or grip change.
- **Combat & Movement → Alchemist Vial Reminder** starts off. Enable it
  as GM to whisper alchemists how many vials they can add for each
  10 minutes of world time outside combat. Players can click **Refill**
  on the newest reminder for their character or use the character sheet.
  A confirmed button refill removes that whisper from chat for everyone
  who received it.
  To receive a read-only copy as the active GM, enable
  **Also Whisper Vial Reminders to the GM**.
- Configure day/night music under **Scene Configuration → Miscellaneous → Audio**.
- Use the paired **Spellcasting Locked/Unlocked** and **Spellcasting Icons
  Enabled/Disabled** buttons on supported character/preparation interfaces.
- Find **Movement History** in the **left column of a token's right-click HUD**
  during a started encounter in which that token participates.

### Rage Artwork

Give your character a different token image while raging. Patchwork keeps the
original artwork and dynamic ring settings intact.

1. **GM** — Open **Game Settings → Configure Settings → PF2e Patchwork → Token Appearance**.
   Enable **Rage Artwork** and save.
2. **GM or character owner** — Open the character's **Prototype Token → Appearance**.
   Expand **Rage Artwork**, check **Enable Rage Artwork**, choose a local image
   for **Rage Token Image**, and save. To change only the token, leave
   **Rage Character Portrait** blank and **Rage Chat Avatar** set to **Keep Default**.
3. Apply PF2e's **Effect: Rage** to the character. The token on the map switches
   to the chosen image. End Rage to see the original artwork return.

For a different image on one placed token, open that token's **Appearance →
Rage Artwork** and set **Rage Token Override**. Clear it to use the character's
choice again.

See the [Rage Artwork guide](docs/guides/interface-and-presentation.md#rage-artwork)
for dynamic rings, portraits, chat avatars, PF2e HUD, and Image Hover.

## Documentation

Start with the [documentation index](docs/README.md), or go directly to a guide:

- [Getting Started](docs/guides/getting-started.md)
- [Interface and Presentation](docs/guides/interface-and-presentation.md)
- [Scene Audio](docs/guides/scene-audio.md)
- [Spellcasting](docs/guides/spellcasting.md)
- [Hero Points](docs/guides/session-hero-points.md)
- [Hand Management](docs/guides/hand-management.md)
- [Alchemist Vial Reminder](docs/guides/alchemist-vial-reminder.md)
- [Token Movement History](docs/guides/token-movement-history.md)

See the [changelog](CHANGELOG.md) for release notes.

## Support and Issues

Report bugs through [GitHub Issues](https://github.com/SoundSherpa/pf2e-patchwork/issues). Include:

- Foundry, PF2e, and Patchwork versions, plus relevant optional-module versions.
- What you expected, what happened, and clear steps to reproduce it.
- Whether it happens as GM or player, and the affected sheet/interface and settings.
- Relevant errors or a screenshot with private information removed.

Do not post full world exports, credentials, private chat, player names, token
positions, media paths, or card contents. For interrupted resets or uncertain
writes, inspect the result before trying again; Patchwork does not retry them
automatically. See [troubleshooting](docs/guides/getting-started.md#troubleshooting).

## AI-Assisted Development

PF2e Patchwork is developed with assistance from AI tools, including ChatGPT and
OpenAI Codex. These tools help with development planning, code implementation,
debugging, and automated testing.

AI assistance is part of the development process, not a substitute for testing,
review, or accountability. See the official [Foundry AI Content Policy](https://foundryvtt.com/article/ai-policy/).

Patchwork does not use generative AI during gameplay or transmit campaign data to
AI services. AI assistance is used for development, not runtime gameplay. This
statement covers Patchwork's own audited runtime code, not ordinary Foundry
networking or the independent behavior of other installed modules.

## License

PF2e Patchwork is licensed under the [MIT License](LICENSE).
