# Design

Still in Prep looks like a printed chess opening book: white pages, black ink,
ruled sections, tables like a tournament scoresheet, and a board with hatched
dark squares. Dark mode is the same book by night, with the board on dimmed
paper.

Check a new screen against this file. When a rule here gets in the way, change
the rule here first, then the screen.

## Logo

- The name is always written "Still in Prep".
- The knight stands on the baseline of the name. Both have the same color.
- Use the `Logo` component. Don't set the name in type next to a picture of the
  knight.
- The app icon is the knight in ink on a white square with an ink frame. The frame
  keeps it visible on light and dark browser tabs. The iPhone icon has no frame,
  because the phone cuts off its corners.
- On narrow phones the header of the app shows the knight alone.

## Fonts

| Use                                 | Font                    | Token                          |
| ----------------------------------- | ----------------------- | ------------------------------ |
| Page titles, panel titles, the name | Old Standard TT, bold   | `--font-title`                 |
| Name of the open repertoire         | Old Standard TT, italic | `--font-title`                 |
| Text, buttons, moves and numbers    | Source Serif 4          | `--font-ui`, `--font-notation` |

- Text is at least 0.9375rem, and usually 1rem to 1.125rem. Only coordinates and
  the numbers inside a results bar are smaller.
- Numbers that line up in a column use `tabular-nums`.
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

Everything else is ink on paper: `--text`, `--text-secondary`, `--text-muted`,
`--line`, `--bg`. Main buttons are solid ink, not a color. Color is never the only
sign: a prepared move also has a check mark, and a gap also says so in words.

Text has a contrast of at least 4.5 to 1 in both themes.

## The board

- Light squares are paper and dark squares are hatched. Small boards use the finer
  hatching, and thumbnails use flat gray.
- The board stays on paper in dark mode, only dimmer. Its pieces don't change.
- It has a thin and a thick line around it (`--board-frame`).
- It's the biggest thing on its page. On a desktop it's in the center, with panels
  on both sides. On a phone it comes first and the panels follow.

## Lines, panels and space

- No rounded corners, shadows or gradients as decoration.
- A double line goes under the header. Single lines separate sections of a page.
- Panels next to a board are framed, with a solid title bar (`panel`,
  `panel-header` and `panel-title` in `src/components/ui/ui.module.scss`). Rows are
  separated by `--line-soft`.
- Moves are a table with three columns: number, White, Black.
- A panel that changes its content keeps its height, so nothing below it jumps and
  there is no empty space under it.

## Phones

- Breakpoints: 1080px, where panels move under the board, and 640px.
- Anything to tap is at least 44px tall (`--control-height`).
- Show a short list as a list. Don't hide parts of it behind a sideways swipe.
- The main action of a public page stays at the bottom of the screen.

## Motion

- Only pieces, the puzzle streak and the timer of the steps on the landing page
  move.
- With reduced motion turned on, nothing moves by itself.

## Words

- Short, plain sentences. Buttons say what they do: "Create an account", "Load your
  games".
- Use a player's words: line, reply, gap, prep. Explain "repertoire" once, on the
  landing page.
