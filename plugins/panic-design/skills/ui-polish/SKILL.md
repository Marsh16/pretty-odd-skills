---
name: ui-polish
description: "Polish a UI that already works so it looks and feels finished: spacing, alignment, type, color, states, motion and copy. Works for web, SwiftUI, React Native and other UI code. Use when the user says 'polish this', 'make this look better', 'this looks off', 'clean up this screen', or asks for a final visual pass. Not for designing a new screen from nothing or for a full redesign."
---

# UI polish

Make an existing screen feel finished without changing what it is. The user should think "that's better", not "that's different".

## Ground rules

- Keep the layout idea, the features and the brand. If the real problem is the concept, say so and ask before you redesign.
- Use the project's own tokens, components and icons. Add a new value only when nothing existing fits.
- Don't add dependencies.
- Change only the screen you were asked about. If a fix belongs in a shared component, check where else it is used first.

## 1. Look before you touch

1. Read the screen's code, its shared components, and the theme or token files.
2. See it running: a screenshot, browser, simulator or preview. If you can't, work from the code and say so in your summary.
3. Name the one thing the screen is for. Every choice below serves that.
4. List what is wrong, worst first. Be specific: "card padding is 12 at the top and 20 at the sides", not "spacing feels off".

## 2. Fix in this order

Earlier items matter more. Don't tune shadows while the hierarchy is broken.

**Hierarchy**
- One main action per view. Make the others quieter.
- Squint: the most important thing should still stand out.
- Create emphasis by calming the surroundings before making something bigger or bolder.

**Spacing and alignment**
- Use one spacing scale (4, 8, 12, 16, 24, 32, 48 if the project has none).
- Related things sit close, separate groups sit further apart. The space inside a group is smaller than the space around it.
- Share edges. Fix near misses of 1 to 3 px.
- Align icons by eye with their text, not only by their box.

**Type**
- Few sizes and weights, each with a clear job.
- Body text around 45 to 75 characters per line on wide screens. Tighter line height for headings, looser for body.
- Use tabular numbers where digits line up or change.
- Test long names, long translations and large text settings.

**Color**
- Neutrals do most of the work. Save the accent for actions and state.
- Contrast: at least 4.5:1 for normal text, 3:1 for large text and control outlines.
- Never show meaning by color alone.
- Check dark mode if the app has it.

**Surfaces**
- Remove boxes, borders and dividers that spacing can replace.
- Pick one way to separate a surface: border, shadow or fill.
- Nested corners: inner radius = outer radius minus the padding between them.

**States**
- Controls: hover (pointer devices), pressed, keyboard focus, disabled, loading.
- Content: empty, loading, error, one item, very many items.
- An error says what happened and what to do next. A failed save keeps what the user typed.
- Loading must not make the layout jump.

**Touch and access**
- Touch targets at least 44x44 pt on iOS, 48x48 dp on Android, and about 44x44 px on touch web.
- Icon-only buttons need an accessible label.
- Visible focus, sensible focus order.

**Motion**
- Move things only to explain a change or confirm an action.
- About 100 to 200 ms for small feedback, 200 to 350 ms for larger transitions.
- Respect the reduced motion setting.

**Copy**
- Buttons say what they do: "Save recipe", not "Submit".
- Cut words that repeat what the screen already shows.
- Same thing, same name, everywhere.

## 3. Don't add "AI polish"

These make a screen look generic. Leave them out unless the brand already uses them:

- purple to blue gradients, glass blur, glowing blobs
- a shadow and a big radius on everything
- emoji as interface icons
- every section turned into a card
- a small uppercase label above every heading
- fade-in animation on every element

## 4. Check your work

1. Look at the same screen again at the same size, and compare with the first screenshot.
2. Check a narrow and a wide size, dark mode if supported, and one screen with awkward real content.
3. Run the project's lint, type check, build or tests for what you changed.
4. Remove any change you can't give a reason for.

## 5. Report

Keep it short:

- **Changed:** the few fixes that matter most, each with its reason.
- **Checked:** what you looked at or ran, and what you couldn't.
- **Your call:** anything bigger you noticed but left alone.
