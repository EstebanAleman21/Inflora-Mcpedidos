# Printing gift cards on card stock

The app asks the browser for a page exactly the size of the card (100 × 160 mm, or
100 × 155 mm for Kokedama / Plantas / NA). A web page **cannot** change printer settings, so
the printer must offer that paper size. Most drivers don't, so Chrome falls back to Letter and
prints the card in the middle of a full page. Word avoids this by sending a custom size through
the macOS print system. Do the same with a one-time setup on the Mac that prints:

## One-time setup (Mac)

1. Click **Imprimir** on any card. In Chrome's print preview press **⌘ + ⌥ + P**
   ("Print using system dialog…") to open the macOS dialog (the one Word uses).
2. Choose the printer → **Paper Size → Manage Custom Sizes… → +**
   - Name: `Tarjeta 10x16`
   - Width **100 mm**, Height **160 mm**
   - Margins **0** (or the printer's minimum)
3. Select that size, scale **100%**, and the tray the card stock goes in (often manual feed).
4. **Presets → Save Current Settings as Preset… → `Tarjetas`.**
5. Optional: a second custom size / preset at **100 × 155 mm** for the 15.5 cm cards
   (Kokedama, Plantas, NA). The 160 mm one also works, it just leaves 5 mm blank at the bottom.

Test once on plain paper cut to 10 × 16 cm to check whether the printer needs a small margin.

## Every time

- **Chrome:** Imprimir → **⌘ + ⌥ + P** → preset **Tarjetas** → Print.
  Turn off **More settings → Headers and footers** once in Chrome's preview, or the date/URL
  get printed on the card (Chrome remembers it).
- **Safari:** opens the macOS dialog directly → preset **Tarjetas**, untick
  **Print headers and footers** → Print. (Safari ignores the CSS page size, but with the
  10 × 16 paper selected the card lines up with the page anyway.)
- **iPhone / iPad (Safari):** iOS ignores the CSS page size and has no custom paper sizes;
  it only works if the printer itself advertises a ~10 × 16 cm media size.
