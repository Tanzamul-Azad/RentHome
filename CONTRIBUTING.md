# Contributing

1. **Read first:** [CLAUDE.md](CLAUDE.md) covers the rules, the workflow and git authorship. They apply to people and AI agents alike.
2. **Branch** from `main`: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`.
3. **Commit** with Conventional Commits, for example `feat(web): add listing card`.
4. **Check before a PR:**
   - `pnpm lint`, `pnpm typecheck` and `pnpm test` pass.
   - UI changes are checked at 390, 768, 1024 and 1440 wide, in bn and en.
5. **Open a PR** using the template. One topic per PR; keep it small enough to review in one sitting.
6. **Docs:** update `docs/STATUS.md`. Add an ADR for any hard-to-reverse decision.

Security issues: report privately to the maintainer, not in a public issue.
