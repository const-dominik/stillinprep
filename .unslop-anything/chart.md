# Design notes

Dark, quiet and flat, in the spirit of Linear and Vercel. The board is the only large, bright thing on a screen.

- Tokens live in `src/styles/globals.scss`. Teal (`--prep`) only means "this move is in your repertoire". Amber (`--gap`) only means "a common reply you have no answer to". Neither is decoration.
- Moves and evaluations are set in Geist Mono, everything else in Geist.
- Breakpoints: 1080px (panels move under the board) and 640px (phone).

## Kept on purpose

- Geist: it was already the project's font, and the brief asked for a Vercel look.
