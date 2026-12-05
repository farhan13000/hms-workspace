# Module specs

Each file M01.md … M12.md holds the spec text of one module as markdown: Overview, Data model, Rules,
Edge cases, APIs & events, Roles, NFR, Test cases. The agent reads these; they are the source of truth for behaviour.
The spec pages (links below) are the human version with wireframes and diagrams.

Fill a module's file before its first step. `node scripts/plan.mjs check` warns about empty files for the
current and the next phase. When code and spec disagree, the agent writes it under "Open questions" in PROGRESS.md.

| File | Module | Steps | First needed by | Spec page |
|---|---|---|---|---|
| M01 | Patient Registration | A05, W04, A25, W23 | A05 (Phase 1) | https://claude.ai/artifact/7k6iRysCJFpSp2QJwRUB99 |
| M02 | OPD & Appointments | A06, W05 | A06 (Phase 1) | https://claude.ai/artifact/ARUCfFoMbAL3y8EQQHTHFL |
| M03 | IPD & Bed Management | A11, W10 | A11 (Phase 3) | https://claude.ai/artifact/M8jYvVG8ZwuZJ4JurBHVjE |
| M04 | EMR / EHR | A09, W08, A12, W11 | A09 (Phase 2) | https://claude.ai/artifact/X9svHcSuq5zr7NGACZWdVB |
| M05 | Pharmacy (medical store) | A08, W07, A13, W12 | A08 (Phase 2) | https://claude.ai/artifact/WQr6k3mvpdenrLkKm7GtrP |
| M06 | Laboratory (LIS) | A16, W15, A17 | A16 (Phase 4) | https://claude.ai/artifact/QYLd54XVST7TK8jnznLkHg |
| M07 | Radiology (RIS + PACS) | A18, W16 | A18 (Phase 4) | https://claude.ai/artifact/753LVduVNVXn6KuC4rXFYL |
| M08 | Billing & RCM (incl. insurance) | A07, W06, A14, W13, A15, W14 | A07 (Phase 2) | https://claude.ai/artifact/H5B1bUjCzs4pU8eh67fw6C |
| M09 | ICU, OT & Emergency | A19, W17, A20, W18, A21, W19 | A19 (Phase 5) | https://claude.ai/artifact/J6YcGHe3DLQTZ7TwXL2cTB |
| M10 | HR & Payroll | A23, W21, A24, W22 | A23 (Phase 6) | https://claude.ai/artifact/4TtfAn7EvSLa3MyP6t21tG |
| M11 | Inventory, Procurement & Assets | A22, W20 | A22 (Phase 6) | https://claude.ai/artifact/U3ozJywHN4LyfDpePoZ8jx |
| M12 | Enterprise Analytics | A10, W09 | A10 (Phase 7) | https://claude.ai/artifact/LnqZZVmp7eUUu8LiBCNtqc |
