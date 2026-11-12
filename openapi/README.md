# OpenAPI contract (frontend copy)

Source of truth: `aegora-backend` (`npm run openapi:export` → `openapi/openapi.json`).

```bash
# From a sibling checkout of aegora-backend:
npm run openapi:sync

# Or after manually updating openapi/openapi.json:
npm run openapi:generate
```

Generated types: `src/lib/api/generated/schema.ts`. Stable aliases: `src/lib/api/types.ts`.
