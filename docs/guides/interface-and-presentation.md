# Interface and Presentation

[Documentation](../README.md) · [Getting Started](getting-started.md)

Find the settings below in **Game Settings → Configure Settings → PF2e Patchwork**.
Settings are grouped under **Hero Points**, **Combat & Movement**, **Token Appearance**,
**Scene Audio**, **Interface & Chat**, and **Diagnostics**. Each section stays
expanded. A heading appears only when at least one setting in that section is
available to you and matches the current filter.

GM-controlled world features start disabled. Client layout defaults preserve Foundry.

## Hide GM Target Indicators

1. As GM, enable **Hide GM Target Indicators**.
2. Target a token as GM and check its presentation from a player client.

Player indicators and native targeting functionality remain unchanged. This hides
covered GM targeting indicators visually; underlying targeting data remains
available to client code. It is not a security boundary. Custom targeting overlays
may require separate compatibility testing.

## Pause Banner Position

Choose **Default (Foundry)**, **Top**, **Center**, or **Bottom** on each client.
This moves the pause banner without changing the game's paused state. Default
restores native/provider positioning.

If another module controls the position, Patchwork can yield to it. Existing Nore
positioning compatibility is retained; choose Default in that provider if you want
Patchwork to position the banner. Additional theme combinations are not guaranteed.

## Chat Toolbar Appearance

1. Choose **Chat Toolbar Layout**: Default, Compact, or Custom.
2. For Custom, set **Chat Toolbar Icon Size (px)** from 16–28 and **Chat Toolbar
   Spacing (px)** from 0–8.
3. Save to apply your client preference. Return to Default to restore native layout.

Compact uses smaller icons and spacing. Only the native chat toolbar is styled;
message cards, editor formatting, and separate language/dice widgets retain their
behavior. Other modules' control visibility is preserved.

## Rage Artwork

1. As GM, enable **Rage Artwork** under **Token Appearance** in Patchwork settings and save.
2. As the GM or a character owner with edit permission, open the character's
   **Prototype Token → Appearance**. Expand **Rage Artwork** and check
   **Enable Rage Artwork**.
3. Choose a **Rage Token Image** and a **Rage Character Portrait** using the file
   pickers, or paste paths from Foundry's data folder. Leave either field blank
   to keep the usual artwork. Use local WebP, PNG, JPEG, GIF or AVIF files that
   everyone at the table can access. External URLs and video are unsupported.
4. For **Rage Chat Avatar**, keep the default, reuse either character image or
   choose **Use Custom Image** and select a separate file. Save the token form.
5. For a different image on a single placed token, open that token's
   **Appearance → Rage Artwork** and set **Rage Token Override**. Clear the
   override to inherit the current prototype choice. Chat always uses the
   character's choices.

Patchwork follows the PF2e `rage` roll option, including custom effects that grant
it. The canvas and character sheet return to their usual art when Rage ends.
Patchwork leaves saved base images, HP, facing and Rage mechanics alone. A
transformation that already replaces the token image takes priority.

Dynamic rings keep their existing settings. If you use **PF2e HUD**, its standard
persistent portrait follows the Rage Character Portrait. **Image Hover** follows
its own choice of character or token art, including a placed token's Rage override
when displaying token art. A custom HUD avatar or specific Image Hover image
takes priority. Neither module is required.

The chat choice applies to **new** character messages and rolls made during
Rage. It uses PF2e's existing portrait slot. Select **Use Rage Character
Portrait** to match the sheet. A roll made before Rage took effect keeps its
usual image.

- Public chat uses a yes/no marker to remember Rage. Changing the configured
  art can change earlier marked portraits when those cards render again.
- Self, Private GM and Blind GM rolls show the avatar only to viewers who can
  see the roll contents. Private rolls and ordinary initiative rolls remember
  Rage on each receiving client for the current session. Reloading the world or
  switching the feature off clears that memory.
- Plain whispers, out-of-character chat, hidden or secret speakers, concealed
  roll placeholders and Silent GM Initiative keep their native presentation.

Patchwork leaves the user's profile picture and roll recipients unchanged.
It does not add media paths to messages. Treat configured art as visible to
your table.

To turn the feature off, uncheck it on the prototype or disable the world setting.
You can keep the paths for later. Reopen token configuration after changing the
world setting.

## About Face Animation Improvements

1. Install and activate compatible **About Face** and **libWrapper** modules.
2. As GM, enable **About Face Animation Improvements**.
3. Set **Flip Animation Duration (ms)**, 0–2000 in 25 ms steps (default 500).
   Zero gives an instant horizontal flip while native movement keeps its own timing.

Recognized repeated same-direction movement does not restart an owned flip.
About Face still owns facing choices, rotation, vertical flips, and its other modes.
The adapter checks provider queue/update contracts rather than accepting every
version merely because About Face is present. Unknown cases keep native/provider
behavior. See the [provider requirements](getting-started.md#compatibility).

## Silent GM Initiative

As GM, choose which GM-rolled initiative results are shown to players:

| Mode | Visible GM-rolled results |
| --- | --- |
| Disabled | Native Foundry/PF2e presentation. |
| Party Only | Party-alliance actors that are player-owned or in the active party. |
| Party + Friendly | The above, plus other Party-alliance actors. |
| Party + Friendly + Neutral | The above, plus actors with PF2e's neutral alliance. |

Enabled modes hide opposition and unknown-alliance results. Hazards are treated as
opposition. Native hidden/private rolls remain private. A legacy Enabled preference
maps to Party Only; Disabled remains Disabled.

Covered hidden results have their chat cards/placeholders, related notification
presentation and sounds, and Dice So Nice 3D presentation suppressed on player
clients. Player-authored rolls, unrelated dice animations, initiative values, and
Combat Tracker turn order remain native. Custom notification/dice interfaces need
separate verification; this does not remove underlying world data.

## Startup diagnostics

**Log Startup Diagnostics** is a client preference, off by default, at the end of
Patchwork settings. It logs Patchwork/Foundry/PF2e versions and feature status at
startup, without campaign records. It is not telemetry or an automatic bug report.
