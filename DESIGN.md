# Design

Still in Prep looks like a printed chess opening book: light gray pages, black
ink, ruled sections, tables like a tournament scoresheet, and a plain gray board.
Dark mode is the same book by night, with a darker board. Nothing big is white:
white pages and white bars are tiring to look at.

Check a new screen against this file. When a rule here gets in the way, change
the rule here first, then the screen.

## Stripes

Diagonal stripes, like the dark squares of a printed diagram, are the main element
of the brand. Someone who sees them without the logo should still know which app it
is.

- Use `--stripes`. It takes the color of the text and always runs in the same
  direction, from bottom left to top right. `--hatch-fine` has paper between the
  lines, for draws in a results bar.
- They go where there is nothing to read:
    - in a title bar, from the title to the buttons, and next to the titles of the
      contents page
    - empty rows of the moves table
    - the ground behind a page that is a single sheet, such as logging in
    - draws in a results bar, between White's paper and Black's ink
- A strip of them runs under the header, and above the footer of the landing page,
  without lines around it. It runs off both sides of the screen, so it has no ends
  (`strip` in `src/styles/_mixins.scss`).
- A band without a frame at its ends (`stripe-band`) is
  cut along the stripes, and starts and ends with a whole one. It disappears when
  there is only room for one or two.
- The distance between them is a whole number of pixels across, or some stripes look
  thicker than others.
- Next to a board or behind a sheet they are softer (`--line-soft`).
- Never put them on a board. Next to the pieces they flicker like an optical
  illusion.
- Never put them behind text, on a button, or on something you can pick. Yellow
  marks what is picked.

## Logo

- The knight stands on a striped square, next to the name. The square stays on paper
  (`--paper`) in dark mode.
- The name is always written "Still in Prep", in the font of titles, and its capitals
  are level with the middle of the square.
- Use the `Logo` component. On phones the header of the app shows the square alone.
- The app icon is the same square. At 16px there is no room for stripes, so the
  browser tab shows the knight on plain paper.

## Fonts

| Use                                 | Font                       | Token                          |
| ----------------------------------- | -------------------------- | ------------------------------ |
| Page titles, panel titles, the name | Archivo, 800, narrow (80%) | `title` in `_mixins.scss`      |
| Text, buttons, moves and numbers    | Archivo                    | `--font-ui`, `--font-notation` |

- Text is at least 0.9375rem, and usually 1rem to 1.125rem. Only coordinates and
  the numbers inside a results bar are smaller.
- Numbers that line up in a column use `tabular-nums`.
- No italics.
- Titles are written like sentences, with one capital at the start. No all caps.
- The share image can't load web fonts, so it has its own copies in
  `src/assets/fonts`. Change both together.

## Colors

All colors are tokens in `src/styles/globals.scss`, with a light and a dark value
in `light-dark()`. New colors go there, not into a component.

A color has one meaning, and it's the same on the board and off it:

| Color         | Token                       | Meaning                                           |
| ------------- | --------------------------- | ------------------------------------------------- |
| Blue pen      | `--prep`, `--arrow-prep`    | This move is in your repertoire                   |
| Red pen       | `--gap`, `--arrow-gap`      | A common reply you have no answer to, or an error |
| Yellow marker | `--marker`, `--square-last` | You are here                                      |
| Green pen     | `--arrow-drawn`             | You drew this yourself                            |

There are two exceptions: the red heart (`--heart`) in the footer of the landing
page, and the soft blue under a piece you picked up (`--square-selected`).

Everything else is ink on paper: `--text`, `--text-secondary`, `--text-muted`,
`--line`, `--bg`. Main buttons are solid ink, not a color. Color is never the only
sign: a prepared move also has a check mark, and a gap also says so in words.

Text has a contrast of at least 4.5 to 1 in both themes.

## The board

- Squares are two plain grays (`--square-light`, `--square-dark`), at every size.
  They are darker in dark mode. The pieces don't change.
- It has no line around it.
- Marks are quiet: soft blue under the piece you picked up, a small dot where it can
  go, darker corners where it can capture, soft yellow for the last move.
- It's the biggest thing on its page. On a desktop it's in the center, with panels
  on both sides. On a phone it comes first and the panels follow.
- Gaps are the point of the app, so their panel is above the moves, and right under
  the board on a phone.

## Lines, panels and space

- No rounded corners, shadows or gradients as decoration.
- The striped strip goes under the header. Single lines separate sections of a page.
- Panels, single sheets such as logging in, and dialogs are framed in light mode
  (`--panel-frame`). In dark mode they have no frame and are a little lighter than
  the page (`--panel`).
- Panels next to a board have a solid title bar (`panel`, `panel-header` and
  `panel-title` in `src/components/ui/ui.module.scss`). It's ink by day, and only a
  little lighter than the page at night. Rows are separated by `--line-soft`.
- Moves are a table with three columns: number, White, Black.
- A panel that changes its content keeps its height, so nothing below it jumps and
  there is no empty space under it.

## Phones

- Breakpoints: 1080px, where panels move under the board, and 640px.
- With the text at 200%, nothing overlaps or runs off the screen: rows wrap.
- Anything to tap is at least 44px tall (`--control-height`).
- Show a short list as a list. Don't hide parts of it behind a sideways swipe.
- The main action of a public page stays at the bottom of the screen.

## Motion

- Only pieces, the puzzle streak and the timer of the steps on the landing page
  move.
- With reduced motion turned on, nothing moves by itself.

## Words

- An error says what didn't work and what to do next: "Couldn't create the
  repertoire. Try again in a minute."
- An icon without a word next to it is only for things everyone knows: a trash can,
  arrows for the previous and next move, a gear. Anything else gets a word.
- Short, plain sentences. Buttons say what they do: "Create an account", "Load your
  games".
- Use a player's words: line, reply, gap, prep. Explain "repertoire" once, on the
  landing page.
