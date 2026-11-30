# Portable v1 wire contracts

The `*.schema.json` files are Draft 2020-12 schemas exported from the strict
Zod wire definitions in `packages/core/src/domain/`. Regenerate them with
`npm run contracts:generate`; `npm test -- tests/contracts.test.ts` checks for
drift. `vectors.json` keys match the filenames (before `.schema.json`) and
contain `good` and `bad` JSON instances for independent consumers.

Wire validation checks shape, not cross-references. Intake additionally
uses `validateSourcePack` / `requireSourcePack` to enforce uniqueness,
catalog references and the requested topic; neither validates URL uptime.
`request.schema.json` describes the persisted intake payload: paths and
credentials are not part of it. Mastery excerpts are optional on the wire
but the local inference workflow does not emit them.

`profile.schema.json` is local learner evidence; provider projections must
omit supporting note paths and mastery evidence. `curriculum.schema.json`
uses local IDs and section mastery; chapter mastery is the conservative
roll-up. The curriculum stage checks pack objectives, earlier prerequisites
and module membership separately from wire validation.
