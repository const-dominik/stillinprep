# Design notes

A chess opening book: white pages, black ink, ruled sections, and a board printed with hatched dark squares. Dark mode is the same book by night, with the board on dimmed paper.

- Tokens live in `src/styles/globals.scss`, each with a light and a dark value in `light-dark()`. The page follows the device until someone uses the theme button.
- Blue pen (`--prep`) only means "this move is in your repertoire". Red pen (`--gap`) only means "a common reply you have no answer to", or an error. Yellow marker (`--marker`) only means "you are here". Green arrows are the ones you draw yourself.
- Titles are set in Old Standard TT, everything else in Source Serif 4.
- No rounded corners or shadows. Sections of a page are separated by rules. Panels next to a board are framed, with a solid title bar and rows like a tournament scoresheet.
- Breakpoints: 1080px (panels move under the board) and 640px (phone).
