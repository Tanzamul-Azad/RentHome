# Skills and agent workflows

Project skills live in `.claude/skills/`. Claude Code loads them automatically; other agents should read the `SKILL.md`
named below before starting that kind of work.

| Skill | Use it for |
|---|---|
| `rent-a-home-design` | **Any UI work:** pages, components, copy, reviews. It holds the brand, trust rules, anti-"AI look" rules and the review checklist (`references/review-checklist.md`). It wins over general design advice. |
| `premium-landing-craft` | Landing and marketing pages: gathering references, cinematic motion, media vetting (`scripts/contact_sheet.py`), layout audit (`scripts/layout-audit.js`). |

## Working rules for agents

1. **Map every screen to its users first.** Before designing a page, write down who arrives and what they look for in each section, in the order they ask (see `docs/design/LANDING_IA.md` for the format).
1b. **Gather inspiration per section, then design like a senior designer.**
   - For each section of the page, look at strong references: Dribbble, Pinterest, Mobbin, and the benchmark sites in `docs/design/INSPIRATION_NOTES.md`.
   - Note the pattern each one uses (layout, hierarchy, density, interaction) and why it works.
   - Then design our own version with our tokens and components.
   - These sites are for ideas only: never copy a shot's layout one-to-one, its images, its icons or its copy, and never ship an image from them.
   - Record the references and the chosen pattern in the page's design note (`docs/design/pages/<page>.md`).
2. **Desktop and phone are separate jobs.** Build and check desktop first. Then hand the phone layout to a phone-only pass (a separate agent where possible): thumb reach, fold framing at 390×844 and 360×780, compact layout, touch targets ≥ 44 px. Two agents never edit the same file at the same time.
3. **Review before "done":** check 390, 768, 1024 and 1440 wide, run the review checklist, and report what passed, what was fixed and what was waived.
4. **Ask on conflicts.** When a request clashes with a house rule (for example a smaller price number, or a bare "Verified" badge), say so and ask; don't silently pick one.
5. **Media:** marketing photos and video may be aesthetic stock (credit them). Listing photos are real only. Vet images on a contact sheet before use. Never ship images you have no licence for: Pinterest and Dribbble are for ideas, not a source of assets.
6. **Third-party code and files:** ask the founder before installing or downloading anything new; record licences in `docs/design/RESOURCES.md` and `THIRD_PARTY_NOTICES.md`.
