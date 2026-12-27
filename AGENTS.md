# AGENTS.md

This repo is grok-god-mode itself. `godmode.py` is one standard-library Python file; the
folders next to it (`agents/`, `workflows/`, `skills/`, `rules/`, `hooks/`, `orders/`,
`memory/`) are what `godmode.py init` copies into a project's `.grok/`.

- Workflows are ES modules with the Grok Build front matter comment first. Only `name`,
  `description`, `when_to_use` and `phase` keys are allowed. The first three are required, and
  each phase is written `phase: Title -- description`. The block between
  `// god-mode:config:begin` and `// god-mode:config:end` is rewritten by `godmode.py models sync`.
- Agent files keep a `model:` line; `sync` writes the tier's model id there.
- Tests: `python3 -m unittest discover -s tests -v` and `node --test tests/workflows.test.mjs`.
  They run the workflows against a fake `host` and never call a model.
