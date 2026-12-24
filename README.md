# Still in Prep

A chess opening repertoire builder with Stockfish analysis, Lichess statistics
and spaced repetition puzzles.

## Prerequisites
Node 22 or newer, and a Neo4j 5 database.

## Running

1. `git clone https://github.com/const-dominik/stillinprep.git`
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill it in
4. `npm run db:setup` creates the database constraints and indexes. Safe to run again.
5. `npm run dev`

App should be launched at [http://localhost:3000](http://localhost:3000).

## Testing

- `npm run unit`: unit tests. Add `-- --coverage` for coverage.
- `npm run e2e`: browser tests. Run `npx playwright install` once first.
- `npm test`: both of the above.
- `npm run test:db`: server actions against a real database. It wipes the
  database at `localhost:7687`, so start a disposable one:
  `docker run --rm -p 7687:7687 -e NEO4J_AUTH=neo4j/testpassword neo4j:5-community`
- `npm run lint` and `npm run typecheck`

GitHub runs all of these, and a build, on every push
([tests.yml](.github/workflows/tests.yml)). Before each commit, only the changed
files are linted and formatted, and the unit tests run.

## Design

Fonts, colors and layout rules are in [DESIGN.md](DESIGN.md).

## Docs on hand
[Next.js Docs](https://nextjs.org/docs)

[CSS Modules Docs](https://github.com/css-modules/css-modules)

[Jest Docs](https://jestjs.io/docs/)

[Testing Library](https://testing-library.com/docs/)

[React Testing Library](https://testing-library.com/docs/react-testing-library/intro)

[Playwright](https://playwright.dev/docs/intro)
