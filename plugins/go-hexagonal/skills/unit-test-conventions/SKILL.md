---
name: unit-test-conventions
description: Enforce consistent Go unit test conventions, including when_*_test.go naming, Given/Should nested subtests, BeforeEach suite setup, and go.uber.org/mock/gomock expectations. Use when creating or refactoring tests in tests/*_unit_tests and when generating mocks with deepsearch-mockgen-cli.
---

# Go Unit Test Conventions

Apply this workflow to keep unit tests structurally consistent across a Go codebase.

## Workflow

1. Identify test type and pick a template from `references/unit-test-templates.md`:
   - use case or service behavior test
   - request `Validate()` test
   - settings loader test
2. Keep naming aligned with existing conventions:
   - file: `when_<behavior>_test.go`
   - top test function: `TestWhen<Behavior>`
   - suite type: `When<Behavior>TestingSuite`
   - setup helper: `When<Behavior>BeforeEach`
3. Use `go.uber.org/mock/gomock` for mock creation and expectations in suite-based tests.
4. Structure scenarios as nested `t.Run` blocks with `Given ...` then `Should ...`, and call `t.Parallel()` at each level used in existing tests.
5. Keep setup localized:
   - `BeforeEach` builds SUT and all mocks.
   - scenario-specific expectations stay in `initSuite` closures.
6. Reuse existing test utilities whenever possible (shared helpers are typically grouped under a single package, e.g. `tests/<shared_test_helpers>`):
   - shared helpers package (e.g. `tests/<shared_test_helpers>`)
   - model builders subpackage (e.g. `tests/<shared_test_helpers>/model_builders`)
7. Regenerate mocks when interfaces change:
   - `deepsearch-mockgen-cli -S ./src -O ./tests -A -P`
   - CLI repository: https://github.com/FournyP/deepsearch-mockgen-cli
8. Run targeted unit tests for touched packages before finishing:
   - `go test ./tests/<package>...`
   - Agents must rerun relevant tests after each fix until they pass.

## Required Structure Rules

- Keep package names external (`<pkg>_test`) when that is the local convention.
- Prefer explicit assertions with `testify/assert` (`assert.NoError`, `assert.ErrorIs`, `assert.Equal`, `assert.Len`, `assert.Nil`).
- Use `gomock.Any()` only when argument precision is not the behavior under test.
- Use `DoAndReturn` for argument inspection when behavior requires verification of transformed values.
- Keep one behavioral story per `Given` block; avoid mixing unrelated assertions in one scenario.

## Mocking Rules

- Import `go.uber.org/mock/gomock`.
- Instantiate one controller per test suite invocation: `gomock.NewController(t)`.
- Build mocks through generated constructors: `NewMock<Interface>(mockController)`.
- Define expectations with `.EXPECT()` and explicit `.Times(1)` when exact call count matters.

## Template Reference

Use `references/unit-test-templates.md` as the default source for copy-paste scaffolds.
