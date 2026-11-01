# Frontend Architecture

**System-level PRD/ADRs:** https://github.com/bcd-Aegora/aegora-docs

## Pattern

Feature-oriented Next.js architecture.

The backend OpenAPI contract is the API source of truth. Generate or validate API types instead of manually duplicating DTOs.

Use:
- server/cache state for remote data;
- local component state for local UI;
- URL state for shareable filters;
- global client state only when genuinely cross-cutting.

Do not place all server state in one global store merely for convenience.
