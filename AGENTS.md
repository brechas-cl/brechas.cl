# Working on brechas.cl

Read README.md and docs/fundamentos.md before editing. Keep public text in Chilean Spanish, code and technical ADRs in English. Use Conventional Commits.

- Prefer static Astro, semantic HTML, minimal JavaScript and WCAG 2.2 AA. Record major architectural changes in docs/architecture/decisions.
- Keep the mission, vision and values consistent across the site and documentation.
- Keep source code, tests and configuration free of comments. Document rationale in the project guides or ADRs. Describe available actions and empty states in the UI without development notices.
- Use synthetic fixtures only. Keep private evidence, identifiers, credentials and leaked data out of Git, logs, issues and builds. Avoid tracking. Document privacy implications before adding data flows.
- Never invent sources, incidents or statistics. Distinguish verified facts, estimates, official actions and editorial assessments. Verify effective dates before describing Chilean law. Do not infer liability or publish cases autonomously.
- Run pnpm install --frozen-lockfile, pnpm check and pnpm build. Update tests and documentation with behavior changes.
