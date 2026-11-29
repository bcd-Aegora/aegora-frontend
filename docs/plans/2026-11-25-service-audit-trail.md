# Service Audit Trail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record who registered, edited, paused or resumed a service, and show that history in the service drawer.

**Architecture:** An append-only `service_audit_events` table is written in the same Prisma `$transaction` as each service change, inside `PrismaProviderRepository` (the in-memory repository mirrors it). A pure function decides which fields really changed, so both repositories share one rule. A new read route `GET /v1/services/{serviceId}/history` feeds a self-fetching `ServiceHistory` component in the drawer.

**Tech Stack:** Backend NestJS 12, Prisma 7 (adapter-pg), class-validator, Jest + supertest. Frontend Next.js (read `node_modules/next/dist/docs/` before touching Next APIs), React 19, `node:test` via tsx.

**Spec:** `docs/specs/2026-11-25-service-audit-trail-design.md` (frontend repo).

## Global Constraints

- Repos: backend `C:\Users\User\aegora-backend`, frontend `C:\Users\User\aegora-frontend`. Both new branches are `feat/service-audit-trail`, created from `feat/edit-service-details` (the edit feature is unmerged and this work builds on it). Do not push.
- **Commits have NO `Co-Authored-By` trailer and no "Generated with Claude" footer.** Commit messages use a short subject plus a body listing what changed.
- Backend working tree has unrelated uncommitted files that must stay untouched and must never be staged: `.env.example`, `README.md`, `docs/DEMO.md`, `package.json`, `scripts/demo-smoke.mjs`, `tsconfig.build.tsbuildinfo`, `docs/HARDHAT_EVIDENCE.md`, `scripts/apply-hardhat-env.mjs`, `scripts/demo-smoke-chain.mjs`. Always `git add` explicit paths, never `git add -A` or `.`.
- Frontend: building or type-checking rewrites tracked `tsconfig.tsbuildinfo` and `next-env.d.ts`; restore them with `git checkout -- tsconfig.tsbuildinfo next-env.d.ts` before committing.
- Event actions: `REGISTERED`, `UPDATED`, `PAUSED`, `RESUMED`. `changes`: `REGISTERED` stores `{ name, category }`; `UPDATED` stores `{ name?: {from, to}, category?: {from, to} }` with only the fields that changed; `PAUSED` and `RESUMED` store null. `payTo`, `network`, `externalKey` are never stored in `changes`.
- No-op changes write no event: an edit whose values equal the stored ones, pausing an already paused service, resuming an active one. The request still succeeds and returns the unchanged service.
- History route: `GET /v1/services/{serviceId}/history`, guard `PROVIDERS_READ`, newest first, at most 100 events, 404 `SERVICE_NOT_FOUND` for a service outside the caller's workspace.
- The table is append-only: write no update or delete path for it. No backfill.
- Actor is the raw `userSubject`.
- Empty-history copy: "No history recorded yet. Changes made from now on will appear here."
- Demo mode (no live API) shows no History section.
- Never `git add` the backend files listed above; never push.

---

## Setup (controller does this before Task 1)

- [ ] Backend: `cd C:\Users\User\aegora-backend; git checkout feat/edit-service-details; git checkout -b feat/service-audit-trail`
- [ ] Frontend: `cd C:\Users\User\aegora-frontend; git checkout feat/edit-service-details; git checkout -b feat/service-audit-trail`
- [ ] Frontend: commit the three untracked docs (edit spec, edit plan, this spec, this plan):

```bash
git add docs/specs/2026-11-23-edit-service-details-design.md docs/plans/2026-11-23-edit-service-details.md docs/specs/2026-11-25-service-audit-trail-design.md docs/plans/2026-11-25-service-audit-trail.md
git commit -m "docs: add specs and plans for edit-service-details and service audit trail" -m "Adds the design and implementation plan for editing a service's name and category, and for recording and showing a per-service history."
```

---

## Task 1: Backend domain, port and in-memory repository

**Files:**
- Create: `C:\Users\User\aegora-backend\src\modules\providers\domain\service-audit.ts`
- Create: `C:\Users\User\aegora-backend\src\modules\providers\domain\service-audit.spec.ts`
- Modify: `C:\Users\User\aegora-backend\src\modules\providers\ports\provider.repository.ts`
- Modify: `C:\Users\User\aegora-backend\src\modules\providers\infrastructure\in-memory-provider.repository.ts`
- Modify: `C:\Users\User\aegora-backend\src\modules\providers\providers.service.ts`
- Modify: `C:\Users\User\aegora-backend\src\modules\providers\providers.service.spec.ts`
- Modify (only if they call the changed methods): any other file that calls `createService`, `setServiceStatus` or `updateServiceDetails` on the repository. Find them with `grep -rn "createService\|setServiceStatus\|updateServiceDetails" src test`.

**Interfaces:**
- Produces (used by Tasks 2 and 3):
  - `ServiceAuditActions`, `ServiceAuditAction`, `ServiceAuditChanges`, `ServiceAuditEventRecord`, `diffServiceDetails(existing, patch)` exported from `domain/service-audit.ts`.
  - Port: `CreatePaidServiceInput` gains `actorSubject: string`. `setServiceStatus(workspaceId, serviceId, status, actorSubject)`. `updateServiceDetails(workspaceId, serviceId, patch, actorSubject)`. New `listServiceEvents(workspaceId, serviceId): Promise<ServiceAuditEventRecord[] | null>` (null = service not found in that workspace; newest first; max 100).
  - `ProvidersService.getServiceHistory(command: { workspaceId; userSubject; serviceId }): Promise<ServiceAuditEventRecord[]>`.

- [ ] **Step 1: Write the failing domain test**

Create `src/modules/providers/domain/service-audit.spec.ts`:

```ts
import { diffServiceDetails } from './service-audit';

describe('diffServiceDetails', () => {
  const existing = { name: 'Feed', category: 'data' as string | null };

  it('returns null when nothing is given', () => {
    expect(diffServiceDetails(existing, {})).toBeNull();
  });

  it('returns null when the values equal the stored ones', () => {
    expect(
      diffServiceDetails(existing, { name: 'Feed', category: 'data' }),
    ).toBeNull();
  });

  it('reports only the changed name', () => {
    expect(
      diffServiceDetails(existing, { name: 'Research feed', category: 'data' }),
    ).toEqual({ name: { from: 'Feed', to: 'Research feed' } });
  });

  it('reports a cleared category', () => {
    expect(diffServiceDetails(existing, { category: null })).toEqual({
      category: { from: 'data', to: null },
    });
  });

  it('reports both fields when both change', () => {
    expect(
      diffServiceDetails(existing, { name: 'X', category: 'research' }),
    ).toEqual({
      name: { from: 'Feed', to: 'X' },
      category: { from: 'data', to: 'research' },
    });
  });

  it('treats an unset category (undefined) as unchanged', () => {
    expect(diffServiceDetails({ name: 'Feed', category: null }, {})).toBeNull();
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `cd C:\Users\User\aegora-backend; npm test -- src/modules/providers/domain/service-audit.spec.ts`
Expected: FAIL ("Cannot find module './service-audit'").

- [ ] **Step 3: Create the domain file**

Create `src/modules/providers/domain/service-audit.ts`:

```ts
export const ServiceAuditActions = {
  REGISTERED: 'REGISTERED',
  UPDATED: 'UPDATED',
  PAUSED: 'PAUSED',
  RESUMED: 'RESUMED',
} as const;

export type ServiceAuditAction =
  (typeof ServiceAuditActions)[keyof typeof ServiceAuditActions];

/** `REGISTERED`: the initial values. `UPDATED`: `{from, to}` per changed field. */
export type ServiceAuditChanges = {
  name?: string | { from: string; to: string };
  category?: string | null | { from: string | null; to: string | null };
};

export type ServiceAuditEventRecord = {
  id: string;
  workspaceId: string;
  serviceId: string;
  action: ServiceAuditAction;
  actorSubject: string;
  changes: ServiceAuditChanges | null;
  createdAt: Date;
};

export type ServiceDetailsPatch = {
  name?: string;
  /** `null` clears the category; `undefined` leaves it unchanged. */
  category?: string | null;
};

/**
 * The fields of `patch` whose value really differs from `existing`, as
 * `{from, to}` pairs. `null` means nothing changed, so no event is written.
 */
export function diffServiceDetails(
  existing: { name: string; category: string | null },
  patch: ServiceDetailsPatch,
): {
  name?: { from: string; to: string };
  category?: { from: string | null; to: string | null };
} | null {
  const changes: {
    name?: { from: string; to: string };
    category?: { from: string | null; to: string | null };
  } = {};
  if (patch.name !== undefined && patch.name !== existing.name) {
    changes.name = { from: existing.name, to: patch.name };
  }
  if (patch.category !== undefined && patch.category !== existing.category) {
    changes.category = { from: existing.category, to: patch.category };
  }
  return Object.keys(changes).length > 0 ? changes : null;
}
```

- [ ] **Step 4: Run the domain test and confirm it passes**

Run: `npm test -- src/modules/providers/domain/service-audit.spec.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Write the failing service tests**

Append this block inside the top-level `describe('ProvidersService', ...)` in `providers.service.spec.ts`, before its closing `});`. Reuse `repo`, `service`, `workspaceId`, `userSubject` from the file. (`AppError` and `ErrorCodes` are already imported.)

```ts
  describe('service audit trail', () => {
    async function registerService(actor = userSubject) {
      const provider = await service.createProvider({
        workspaceId,
        userSubject: actor,
        name: 'Acme',
      });
      return service.createService({
        workspaceId,
        userSubject: actor,
        providerId: provider.id,
        externalKey: 'prov_demo',
        name: 'Feed',
        payTo: '0x00000000000000000000000000000000000000b2',
        network: 'eip155:84532',
        category: 'data',
      });
    }

    const history = (serviceId: string) =>
      service.getServiceHistory({ workspaceId, userSubject, serviceId });

    it('records REGISTERED with the actor and the initial values', async () => {
      const paid = await registerService();
      const events = await history(paid.id);
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        action: 'REGISTERED',
        actorSubject: userSubject,
        serviceId: paid.id,
        changes: { name: 'Feed', category: 'data' },
      });
    });

    it('records UPDATED with only the changed fields', async () => {
      const paid = await registerService();
      await service.updateService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
        name: 'Research feed',
        category: 'data',
      });
      const [latest] = await history(paid.id);
      expect(latest).toMatchObject({
        action: 'UPDATED',
        changes: { name: { from: 'Feed', to: 'Research feed' } },
      });
      expect(latest.changes).not.toHaveProperty('category');
    });

    it('writes no event for an edit that changes nothing', async () => {
      const paid = await registerService();
      const result = await service.updateService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
        name: 'Feed',
        category: 'data',
      });
      expect(result.name).toBe('Feed');
      expect(await history(paid.id)).toHaveLength(1);
    });

    it('records PAUSED then RESUMED and ignores a repeated pause', async () => {
      const paid = await registerService();
      await service.pauseService({ workspaceId, userSubject, serviceId: paid.id });
      await service.pauseService({ workspaceId, userSubject, serviceId: paid.id });
      await service.resumeService({ workspaceId, userSubject, serviceId: paid.id });
      await service.resumeService({ workspaceId, userSubject, serviceId: paid.id });
      const events = await history(paid.id);
      expect(events.map((e) => e.action)).toEqual([
        'RESUMED',
        'PAUSED',
        'REGISTERED',
      ]);
      expect(events[0].changes).toBeNull();
    });

    it('lists the newest event first', async () => {
      const paid = await registerService();
      await service.updateService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
        category: 'research',
      });
      const events = await history(paid.id);
      expect(events.map((e) => e.action)).toEqual(['UPDATED', 'REGISTERED']);
    });

    it('returns SERVICE_NOT_FOUND for a service in another workspace', async () => {
      const paid = await registerService();
      workspaceAccess.seed({
        workspaceId: 'ws_other',
        userSubject,
        role: 'OWNER',
      });
      await expect(
        service.getServiceHistory({
          workspaceId: 'ws_other',
          userSubject,
          serviceId: paid.id,
        }),
      ).rejects.toMatchObject({ code: ErrorCodes.SERVICE_NOT_FOUND });
    });

    it('does not touch the stored service on a no-op pause', async () => {
      const paid = await registerService();
      const first = await service.pauseService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
      });
      const second = await service.pauseService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
      });
      expect(second.updatedAt).toEqual(first.updatedAt);
    });
  });
```

- [ ] **Step 6: Run the service tests and confirm they fail**

Run: `npm test -- src/modules/providers/providers.service.spec.ts`
Expected: FAIL (TypeScript error: `getServiceHistory` does not exist, and `actorSubject` missing).

- [ ] **Step 7: Change the port**

In `ports/provider.repository.ts`:
- add `import type { ServiceAuditEventRecord, ServiceDetailsPatch } from '../domain/service-audit';`
- add `actorSubject: string;` to `CreatePaidServiceInput`.
- replace `UpdateServiceDetailsInput` with `export type UpdateServiceDetailsInput = ServiceDetailsPatch;` (keeps existing imports working).
- change the three signatures and add the new method:

```ts
  setServiceStatus(
    workspaceId: string,
    serviceId: string,
    status: ServiceStatus,
    actorSubject: string,
  ): Promise<PaidServiceRecord | null>;
  updateServiceDetails(
    workspaceId: string,
    serviceId: string,
    patch: UpdateServiceDetailsInput,
    actorSubject: string,
  ): Promise<PaidServiceRecord | null>;
  /** Newest first, at most 100. `null` when the service is not in the workspace. */
  listServiceEvents(
    workspaceId: string,
    serviceId: string,
  ): Promise<ServiceAuditEventRecord[] | null>;
```

- [ ] **Step 8: Implement in the in-memory repository**

In `in-memory-provider.repository.ts`:
- imports: `import { ServiceAuditActions, diffServiceDetails, type ServiceAuditAction, type ServiceAuditChanges, type ServiceAuditEventRecord } from '../domain/service-audit';`
- add field `private readonly events: ServiceAuditEventRecord[] = [];` and `this.events.length = 0;` in `clear()`.
- add private helper:

```ts
  private record(
    row: PaidServiceRecord,
    action: ServiceAuditAction,
    actorSubject: string,
    changes: ServiceAuditChanges | null,
  ): void {
    this.events.push({
      id: randomUUID(),
      workspaceId: row.workspaceId,
      serviceId: row.id,
      action,
      actorSubject,
      changes,
      createdAt: new Date(),
    });
  }
```

- in `createService`, after `this.services.set(row.id, row);` add `this.record(row, ServiceAuditActions.REGISTERED, input.actorSubject, { name: row.name, category: row.category });`
- replace `setServiceStatus` and `updateServiceDetails` bodies:

```ts
  async setServiceStatus(
    workspaceId: string,
    serviceId: string,
    status: ServiceStatus,
    actorSubject: string,
  ): Promise<PaidServiceRecord | null> {
    const row = await this.findServiceById(workspaceId, serviceId);
    if (!row) {
      return null;
    }
    if (row.status === status) {
      return row;
    }
    row.status = status;
    row.updatedAt = new Date();
    this.record(
      row,
      status === ServiceStatuses.PAUSED
        ? ServiceAuditActions.PAUSED
        : ServiceAuditActions.RESUMED,
      actorSubject,
      null,
    );
    return row;
  }

  async updateServiceDetails(
    workspaceId: string,
    serviceId: string,
    patch: UpdateServiceDetailsInput,
    actorSubject: string,
  ): Promise<PaidServiceRecord | null> {
    const row = await this.findServiceById(workspaceId, serviceId);
    if (!row) {
      return null;
    }
    const changes = diffServiceDetails(row, patch);
    if (!changes) {
      return row;
    }
    if (changes.name) {
      row.name = changes.name.to;
    }
    if (changes.category) {
      row.category = changes.category.to;
    }
    row.updatedAt = new Date();
    this.record(row, ServiceAuditActions.UPDATED, actorSubject, changes);
    return row;
  }

  async listServiceEvents(
    workspaceId: string,
    serviceId: string,
  ): Promise<ServiceAuditEventRecord[] | null> {
    const row = await this.findServiceById(workspaceId, serviceId);
    if (!row) {
      return null;
    }
    return this.events
      .filter((e) => e.workspaceId === workspaceId && e.serviceId === serviceId)
      .reverse()
      .slice(0, 100);
  }
```

- [ ] **Step 9: Wire `ProvidersService`**

In `providers.service.ts`:
- add `import type { ServiceAuditEventRecord } from './domain/service-audit';`
- in `createService` add `actorSubject: command.userSubject,` to the object passed to `this.providers.createService`.
- in `updateService` pass `command.userSubject` as the 4th argument to `updateServiceDetails`.
- in `setServiceStatus` pass `command.userSubject` as the 4th argument to `this.providers.setServiceStatus`.
- add:

```ts
  async getServiceHistory(command: {
    workspaceId: string;
    userSubject: string;
    serviceId: string;
  }): Promise<ServiceAuditEventRecord[]> {
    await this.workspaceAccess.assertCan(
      command.userSubject,
      command.workspaceId,
      WorkspacePermissions.PROVIDERS_READ,
    );
    const events = await this.providers.listServiceEvents(
      command.workspaceId,
      command.serviceId,
    );
    if (!events) {
      throw new AppError(
        ErrorCodes.SERVICE_NOT_FOUND,
        'Service not found',
        404,
      );
    }
    return events;
  }
```

- [ ] **Step 10: Fix other callers, run everything**

Run `grep -rn "createService\|setServiceStatus\|updateServiceDetails" src test` and add `actorSubject` to any other repository call (tests that call the repo directly, bootstrap/demo seeding). Then:

Run: `npm test -- src/modules/providers` then `npm run typecheck`
Expected: provider unit tests PASS. `npm run typecheck` will still fail on `PrismaProviderRepository` (it does not implement the new port yet). That is expected: **Tasks 1 and 2 are dispatched to the same implementer in one session.** Finish Task 2 next, run the typecheck, then make the two commits in order (Task 1 files first, Task 2 files second). Do not add stubs or placeholder implementations to the Prisma repository.

- [ ] **Step 11: Commit (after Task 2 typechecks)**

```bash
git add src/modules/providers/domain/service-audit.ts src/modules/providers/domain/service-audit.spec.ts src/modules/providers/ports/provider.repository.ts src/modules/providers/infrastructure/in-memory-provider.repository.ts src/modules/providers/providers.service.ts src/modules/providers/providers.service.spec.ts
git commit -m "feat(providers): record service audit events in the domain, port and in-memory repository" -m "- add ServiceAuditAction, ServiceAuditEventRecord and diffServiceDetails (pure: which fields really changed)
- repository port: actorSubject on createService, setServiceStatus, updateServiceDetails; new listServiceEvents
- in-memory repository writes REGISTERED, UPDATED, PAUSED, RESUMED events; no event for no-op edits or repeated pause/resume
- ProvidersService.getServiceHistory (providers:read, 404 for another workspace)"
```

(Add any other caller files you had to touch to the `git add` list.)

---

## Task 2: Prisma model, migration and Prisma repository

**Files:**
- Modify: `C:\Users\User\aegora-backend\prisma\schema.prisma`
- Create: `C:\Users\User\aegora-backend\prisma\migrations\<timestamp>_add_service_audit_events\migration.sql` (generated)
- Modify: `C:\Users\User\aegora-backend\src\modules\providers\infrastructure\prisma-provider.repository.ts`

**Interfaces:**
- Consumes: everything Task 1 produced (port signatures, `diffServiceDetails`, `ServiceAuditActions`).
- Produces: a working `PrismaProviderRepository` implementing the new port; table `service_audit_events`.

- [ ] **Step 1: Add the schema**

In `prisma/schema.prisma`, add the enum and model after `PaidService`, and add `auditEvents ServiceAuditEvent[]` to `PaidService`:

```prisma
enum ServiceAuditAction {
  REGISTERED
  UPDATED
  PAUSED
  RESUMED
}

/// Append-only history of changes to a paid service. Never updated or deleted by the app.
model ServiceAuditEvent {
  id           String             @id @default(cuid())
  workspaceId  String             @map("workspace_id")
  serviceId    String             @map("service_id")
  action       ServiceAuditAction
  actorSubject String             @map("actor_subject")
  changes      Json?
  createdAt    DateTime           @default(now()) @map("created_at")
  service      PaidService        @relation(fields: [serviceId], references: [id], onDelete: Cascade)

  @@index([workspaceId, serviceId, createdAt])
  @@map("service_audit_events")
}
```

- [ ] **Step 2: Create the migration**

Run: `npx prisma migrate dev --name add_service_audit_events --create-only`
Open the generated `migration.sql`. It must create the enum type, the `service_audit_events` table (columns `id`, `workspace_id`, `service_id`, `action`, `actor_subject`, `changes JSONB`, `created_at`), the index on `(workspace_id, service_id, created_at)` and a foreign key to `paid_services(id)` with `ON DELETE CASCADE`. It must not touch any other table. If it does, stop and report. Then apply: `npx prisma migrate deploy` and `npx prisma generate`.

- [ ] **Step 3: Implement the Prisma repository**

In `prisma-provider.repository.ts` add imports:

```ts
import {
  ServiceAuditActions,
  diffServiceDetails,
  type ServiceAuditAction,
  type ServiceAuditChanges,
  type ServiceAuditEventRecord,
} from '../domain/service-audit';
import { ServiceStatuses } from '../domain/provider-status';
```

(merge with the existing `provider-status` import.) Replace `createService`, `setServiceStatus`, `updateServiceDetails` and add `listServiceEvents`:

```ts
  async createService(
    input: CreatePaidServiceInput,
  ): Promise<PaidServiceRecord> {
    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.paidService.create({
        data: {
          workspaceId: input.workspaceId,
          providerId: input.providerId,
          externalKey: input.externalKey,
          name: input.name,
          payTo: input.payTo.toLowerCase(),
          network: input.network,
          category: input.category ?? null,
        },
      });
      await tx.serviceAuditEvent.create({
        data: {
          workspaceId: created.workspaceId,
          serviceId: created.id,
          action: ServiceAuditActions.REGISTERED,
          actorSubject: input.actorSubject,
          changes: { name: created.name, category: created.category },
        },
      });
      return created;
    });
    return toService(row);
  }

  async setServiceStatus(
    workspaceId: string,
    serviceId: string,
    status: ServiceStatus,
    actorSubject: string,
  ): Promise<PaidServiceRecord | null> {
    const row = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.paidService.findFirst({
        where: { id: serviceId, workspaceId },
      });
      if (!existing) {
        return null;
      }
      if (existing.status === status) {
        return existing;
      }
      const updated = await tx.paidService.update({
        where: { id: serviceId },
        data: { status },
      });
      await tx.serviceAuditEvent.create({
        data: {
          workspaceId,
          serviceId,
          action:
            status === ServiceStatuses.PAUSED
              ? ServiceAuditActions.PAUSED
              : ServiceAuditActions.RESUMED,
          actorSubject,
        },
      });
      return updated;
    });
    return row ? toService(row) : null;
  }

  async updateServiceDetails(
    workspaceId: string,
    serviceId: string,
    patch: UpdateServiceDetailsInput,
    actorSubject: string,
  ): Promise<PaidServiceRecord | null> {
    const row = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.paidService.findFirst({
        where: { id: serviceId, workspaceId },
      });
      if (!existing) {
        return null;
      }
      const changes = diffServiceDetails(existing, patch);
      if (!changes) {
        return existing;
      }
      const updated = await tx.paidService.update({
        where: { id: serviceId },
        data: {
          ...(changes.name ? { name: changes.name.to } : {}),
          ...(changes.category ? { category: changes.category.to } : {}),
        },
      });
      await tx.serviceAuditEvent.create({
        data: {
          workspaceId,
          serviceId,
          action: ServiceAuditActions.UPDATED,
          actorSubject,
          changes,
        },
      });
      return updated;
    });
    return row ? toService(row) : null;
  }

  async listServiceEvents(
    workspaceId: string,
    serviceId: string,
  ): Promise<ServiceAuditEventRecord[] | null> {
    const service = await this.findServiceById(workspaceId, serviceId);
    if (!service) {
      return null;
    }
    const rows = await this.prisma.serviceAuditEvent.findMany({
      where: { workspaceId, serviceId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.workspaceId,
      serviceId: row.serviceId,
      action: row.action as ServiceAuditAction,
      actorSubject: row.actorSubject,
      changes: (row.changes as ServiceAuditChanges | null) ?? null,
      createdAt: row.createdAt,
    }));
  }
```

- [ ] **Step 4: Typecheck and run unit tests**

Run: `npm run typecheck; npm test -- src/modules/providers`
Expected: typecheck clean, provider tests PASS.

- [ ] **Step 5: Prove the transaction is atomic against the real database**

Create a temporary file `test/tmp-atomicity.e2e-spec.ts` (do NOT commit it):

```ts
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { PrismaProviderRepository } from '../src/modules/providers/infrastructure/prisma-provider.repository';

describe('service audit atomicity (temporary, real DB)', () => {
  it('rolls the service back when the event insert fails', async () => {
    const prisma = new PrismaService();
    await prisma.$connect();
    const repo = new PrismaProviderRepository(prisma);
    const provider = await repo.createProvider({
      workspaceId: 'ws_atomic',
      name: 'Atomic test',
    });
    await expect(
      repo.createService({
        workspaceId: 'ws_atomic',
        providerId: provider.id,
        externalKey: 'atomic_key',
        name: 'Should not persist',
        payTo: '0x00000000000000000000000000000000000000b2',
        network: 'eip155:84532',
        actorSubject: null as unknown as string,
      }),
    ).rejects.toBeDefined();
    expect(
      await repo.findServiceByExternalKey('ws_atomic', 'atomic_key'),
    ).toBeNull();
    await prisma.provider.delete({ where: { id: provider.id } });
    await prisma.$disconnect();
  });
});
```

Adjust the `PrismaService` construction to match how the repo builds it (check `src/infrastructure/database/prisma.service.ts`; it may need `ConfigService` or a `DATABASE_URL` env var). Run: `npm run test:e2e -- tmp-atomicity`
Expected: PASS (service not found after the failed create). Delete the file afterwards: `Remove-Item test/tmp-atomicity.e2e-spec.ts`. If the construction cannot be made to work in 15 minutes, report NEEDS_CONTEXT with what you tried; do not skip the check silently.

- [ ] **Step 6: Commit**

```bash
git status --short   # confirm only the files below are yours
git add prisma/schema.prisma prisma/migrations src/modules/providers/infrastructure/prisma-provider.repository.ts
git commit -m "feat(providers): persist service audit events in the same transaction as each change" -m "- add service_audit_events table, ServiceAuditAction enum and migration (append-only, FK to paid_services with cascade, indexed by workspace/service/time)
- PrismaProviderRepository writes the service change and its event in one \$transaction for register, edit, pause and resume
- no event and no write for no-op edits or repeated pause/resume
- listServiceEvents returns newest first, max 100, null when the service is not in the workspace
- verified against the dev database that a failing event insert rolls the service insert back"
```

Then commit Task 1's files (Task 1, Step 11).

---

## Task 3: Backend history endpoint, e2e tests and OpenAPI

**Files:**
- Create: `C:\Users\User\aegora-backend\src\modules\providers\dto\service-history-response.dto.ts`
- Modify: `C:\Users\User\aegora-backend\src\modules\providers\providers.controller.ts`
- Modify: `C:\Users\User\aegora-backend\test\providers.e2e-spec.ts`
- Modify (regenerated): `C:\Users\User\aegora-backend\openapi\openapi.json`

**Interfaces:**
- Consumes: `ProvidersService.getServiceHistory` and `ServiceAuditEventRecord` (Task 1).
- Produces: `GET /v1/services/{serviceId}/history` returning `{ events: ServiceHistoryEventDto[] }`; OpenAPI schemas `ServiceHistoryEventDto` and `ServiceHistoryResponseDto`.

- [ ] **Step 1: Write the failing e2e tests**

Add to `test/providers.e2e-spec.ts`. First extend the `call` helper's method type: `method: 'get' | 'post' | 'patch'`. Then add inside the `describe`:

```ts
  describe('service history', () => {
    it('records register, edit, pause and resume newest first', async () => {
      const id = await createService();
      await call('patch', `/v1/services/${id}`)
        .send({ name: 'Research feed' })
        .expect(200);
      await call('post', `/v1/services/${id}/pause`).expect(201);
      await call('post', `/v1/services/${id}/resume`).expect(201);

      const res = await call('get', `/v1/services/${id}/history`).expect(200);
      expect(res.body.events.map((e: { action: string }) => e.action)).toEqual([
        'RESUMED',
        'PAUSED',
        'UPDATED',
        'REGISTERED',
      ]);
      const updated = res.body.events[2];
      expect(updated).toMatchObject({
        actorSubject: 'user-1',
        changes: { name: { from: 'Feed', to: 'Research feed' } },
      });
      expect(typeof updated.createdAt).toBe('string');
      expect(res.body.events[0].changes).toBeNull();
    });

    it('does not record a no-op edit', async () => {
      const id = await createService();
      await call('patch', `/v1/services/${id}`)
        .send({ name: 'Feed' })
        .expect(200);
      const res = await call('get', `/v1/services/${id}/history`).expect(200);
      expect(res.body.events).toHaveLength(1);
    });

    it('lets a reviewer read the history', async () => {
      const id = await createService();
      workspaceAccess.seed({
        workspaceId,
        userSubject: 'reviewer-1',
        role: 'REVIEWER',
      });
      authState.subject = 'reviewer-1';
      const res = await call('get', `/v1/services/${id}/history`).expect(200);
      expect(res.body.events).toHaveLength(1);
    });

    it('returns 404 for a service in another workspace', async () => {
      const id = await createService();
      const res = await call(
        'get',
        `/v1/services/${id}/history`,
        otherWorkspaceId,
      ).expect(404);
      expect(res.body.error.code).toBe(ErrorCodes.SERVICE_NOT_FOUND);
    });
  });
```

If the reviewer test fails with 403, run `grep -n "REVIEWER" src/modules/identity/workspace-permissions.ts` to see what the role can do and report NEEDS_CONTEXT: the spec requires every role that can see the catalog to read history.

- [ ] **Step 2: Run and confirm failure**

Run: `npm run test:e2e -- providers`
Expected: FAIL (404 on the history route).

- [ ] **Step 3: Create the response DTO**

Create `dto/service-history-response.dto.ts`:

```ts
import { ApiProperty } from '@nestjs/swagger';
import {
  ServiceAuditActions,
  type ServiceAuditAction,
  type ServiceAuditChanges,
  type ServiceAuditEventRecord,
} from '../domain/service-audit';

export class ServiceHistoryEventDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: Object.values(ServiceAuditActions) })
  action!: ServiceAuditAction;

  @ApiProperty({ description: 'Subject of the user who made the change.' })
  actorSubject!: string;

  @ApiProperty({
    nullable: true,
    type: 'object',
    additionalProperties: true,
    description:
      'REGISTERED: { name, category }. UPDATED: { name?: {from,to}, category?: {from,to} }. PAUSED and RESUMED: null.',
  })
  changes!: ServiceAuditChanges | null;

  @ApiProperty()
  createdAt!: string;
}

export class ServiceHistoryResponseDto {
  @ApiProperty({ type: ServiceHistoryEventDto, isArray: true })
  events!: ServiceHistoryEventDto[];
}

export function toServiceHistoryResponse(
  events: ServiceAuditEventRecord[],
): ServiceHistoryResponseDto {
  return {
    events: events.map((event) => ({
      id: event.id,
      action: event.action,
      actorSubject: event.actorSubject,
      changes: event.changes,
      createdAt: event.createdAt.toISOString(),
    })),
  };
}
```

- [ ] **Step 4: Add the route**

In `providers.controller.ts` import the DTO and add after `updateService` (leave a blank line before each decorator):

```ts
import {
  ServiceHistoryResponseDto,
  toServiceHistoryResponse,
} from './dto/service-history-response.dto';
```

```ts

  @Get('services/:serviceId/history')
  @ApiOperation({
    summary:
      'History of a service: who registered, edited, paused or resumed it (newest first, max 100)',
  })
  @ApiOkResponse({ type: ServiceHistoryResponseDto })
  async getServiceHistory(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('serviceId') serviceId: string,
  ): Promise<ServiceHistoryResponseDto> {
    const events = await this.providersService.getServiceHistory({
      workspaceId: workspace.workspaceId,
      userSubject: workspace.userSubject,
      serviceId,
    });
    return toServiceHistoryResponse(events);
  }
```

Also add the missing blank line before the existing `@Patch('services/:serviceId')` decorator.

- [ ] **Step 5: Run the checks**

Run: `npm run test:e2e -- providers; npm test -- src/modules/providers; npm run typecheck; npm run lint`
Expected: providers e2e PASS (previous 11 plus the 4 new), unit PASS, typecheck clean, lint shows only the pre-existing warnings in untouched payments files. Do not run `format:check` repo-wide (it fails on CRLF in untouched files); run `npx prettier --check` on the files you changed and fix only those.

- [ ] **Step 6: Regenerate OpenAPI**

Run: `npm run openapi:export`
Expected: `openapi/openapi.json` gains the `/v1/services/{serviceId}/history` path and the two schemas. Confirm with `git diff --stat openapi/openapi.json` that the diff is only those additions (the earlier `/health` refresh is already committed on this branch's parent). If unrelated hunks appear, report them.

- [ ] **Step 7: Commit**

```bash
git add src/modules/providers/dto/service-history-response.dto.ts src/modules/providers/providers.controller.ts test/providers.e2e-spec.ts openapi/openapi.json
git commit -m "feat(providers): add GET /v1/services/{serviceId}/history" -m "- returns the service's audit events newest first (max 100), guarded by providers:read so any role that can see the catalog can read it
- 404 SERVICE_NOT_FOUND for a service in another workspace
- e2e: register/edit/pause/resume order, no event for a no-op edit, reviewer can read, cross-workspace 404
- OpenAPI regenerated with ServiceHistoryEventDto and ServiceHistoryResponseDto"
```

---

## Task 4: Frontend API client and types

**Files:**
- Modify (synced): `C:\Users\User\aegora-frontend\openapi\openapi.json`, `C:\Users\User\aegora-frontend\src\lib\api\generated\schema.ts`
- Modify: `C:\Users\User\aegora-frontend\src\lib\api\types.ts`
- Modify: `C:\Users\User\aegora-frontend\src\lib\api\client.ts`
- Modify: `C:\Users\User\aegora-frontend\src\lib\api\client.test.ts`

**Interfaces:**
- Consumes: backend route and schema names from Task 3.
- Produces: `ApiServiceHistoryEvent` type (alias of `Schemas["ServiceHistoryEventDto"]`) and `ApiClient.getServiceHistory(serviceId: string): Promise<ApiServiceHistoryEvent[]>`.

- [ ] **Step 1: Write the failing test**

Append to `client.test.ts`:

```ts
test("getServiceHistory GETs the history route and returns the events array", async () => {
  const calls = captureFetch({
    events: [
      {
        id: "e1",
        action: "REGISTERED",
        actorSubject: "user_admin",
        changes: { name: "Feed", category: "data" },
        createdAt: "2026-11-25T14:02:00.000Z",
      },
    ],
  });
  const client = new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_demo" });
  const events = await client.getServiceHistory("s 1");
  assert.equal(calls[0]?.method, "GET");
  assert.equal(calls[0]?.url, "http://api.test/v1/services/s%201/history");
  assert.equal(events.length, 1);
  assert.equal(events[0]?.action, "REGISTERED");
});
```

- [ ] **Step 2: Run and confirm it fails**

Run: `cd C:\Users\User\aegora-frontend; npm test 2>&1 | Select-String "getServiceHistory|fail"`
Expected: failure (method does not exist).

- [ ] **Step 3: Sync the OpenAPI types**

Run: `npm run openapi:sync` (copies the backend `openapi.json` and regenerates `schema.ts`). Confirm `schema.ts` now contains `ServiceHistoryEventDto`.

- [ ] **Step 4: Add the type and client method**

In `src/lib/api/types.ts`, next to `ApiPaidService`:

```ts
export type ApiServiceHistoryEvent = Schemas["ServiceHistoryEventDto"];
```

In `src/lib/api/client.ts`, add `ApiServiceHistoryEvent` to the type import list and add after `updateService`:

```ts
  /** Newest first, at most 100 events. */
  async getServiceHistory(serviceId: string): Promise<ApiServiceHistoryEvent[]> {
    const body = await this.request<{ events: ApiServiceHistoryEvent[] }>(
      "GET",
      `/v1/services/${encodeURIComponent(serviceId)}/history`,
    );
    return body.events;
  }
```

(Match the surrounding generic style of `this.request`; check its signature first.)

- [ ] **Step 5: Verify**

Run: `npm test 2>&1 | Select-Object -Last 8; npm run typecheck; npm run lint`
Expected: all tests pass, typecheck and lint clean.

- [ ] **Step 6: Commit**

```bash
git checkout -- tsconfig.tsbuildinfo next-env.d.ts 2>$null
git add openapi/openapi.json src/lib/api/generated/schema.ts src/lib/api/types.ts src/lib/api/client.ts src/lib/api/client.test.ts
git commit -m "feat(api): add getServiceHistory and sync history types" -m "- sync OpenAPI and regenerate schema.ts (ServiceHistoryEventDto, ServiceHistoryResponseDto)
- ApiClient.getServiceHistory(serviceId) calls GET /v1/services/{id}/history through the existing proxy
- test covers method, URL encoding and the returned events"
```

---

## Task 5: Frontend history mapping (pure logic)

**Files:**
- Create: `C:\Users\User\aegora-frontend\src\features\providers\serviceHistory.ts`
- Create: `C:\Users\User\aegora-frontend\src\features\providers\serviceHistory.test.ts`

**Interfaces:**
- Consumes: `ApiServiceHistoryEvent` (Task 4).
- Produces: `describeHistoryEvent(event): { title: string; details: string[] }` and `formatHistoryTime(iso: string, timeZone?: string): string`.

- [ ] **Step 1: Write the failing tests**

Create `serviceHistory.test.ts`:

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiServiceHistoryEvent } from "@/lib/api/types";
import { describeHistoryEvent, formatHistoryTime } from "./serviceHistory";

const base = { id: "e1", actorSubject: "user_admin", createdAt: "2026-11-25T14:02:00.000Z" };
const event = (action: string, changes: unknown): ApiServiceHistoryEvent =>
  ({ ...base, action, changes }) as ApiServiceHistoryEvent;

test("REGISTERED shows the initial name and category", () => {
  assert.deepEqual(describeHistoryEvent(event("REGISTERED", { name: "Feed", category: "data" })), {
    title: "Registered",
    details: ['Name "Feed"', 'Category "data"'],
  });
});

test("REGISTERED without a category omits the category line", () => {
  assert.deepEqual(describeHistoryEvent(event("REGISTERED", { name: "Feed", category: null })), {
    title: "Registered",
    details: ['Name "Feed"'],
  });
});

test("UPDATED renders a rename", () => {
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { name: { from: "Feed", to: "Research feed" } })),
    { title: "Edited", details: ['Renamed "Feed" to "Research feed"'] },
  );
});

test("UPDATED renders a category change, a clear and a first set", () => {
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { category: { from: "data", to: "research" } })).details,
    ['Category changed from "data" to "research"'],
  );
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { category: { from: "data", to: null } })).details,
    ['Category cleared (was "data")'],
  );
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { category: { from: null, to: "data" } })).details,
    ['Category set to "data"'],
  );
});

test("UPDATED renders both fields in order name then category", () => {
  const out = describeHistoryEvent(
    event("UPDATED", { name: { from: "A", to: "B" }, category: { from: null, to: "x" } }),
  );
  assert.deepEqual(out.details, ['Renamed "A" to "B"', 'Category set to "x"']);
});

test("PAUSED and RESUMED have no detail lines", () => {
  assert.deepEqual(describeHistoryEvent(event("PAUSED", null)), { title: "Paused", details: [] });
  assert.deepEqual(describeHistoryEvent(event("RESUMED", null)), { title: "Resumed", details: [] });
});

test("an unknown action or malformed changes degrade to a generic title with no details", () => {
  assert.deepEqual(describeHistoryEvent(event("SOMETHING_NEW", null)), { title: "Changed", details: [] });
  assert.deepEqual(describeHistoryEvent(event("UPDATED", "oops")), { title: "Edited", details: [] });
});

test("formatHistoryTime formats a UTC timestamp and survives garbage", () => {
  const out = formatHistoryTime("2026-11-25T14:02:00.000Z", "UTC");
  assert.match(out, /25 Nov 2026/);
  assert.match(out, /14:02/);
  assert.equal(formatHistoryTime("not a date"), "Unknown time");
});
```

- [ ] **Step 2: Run and confirm it fails**

Run: `npm test 2>&1 | Select-String "serviceHistory|Cannot find"`
Expected: failure (module not found).

- [ ] **Step 3: Implement**

Create `serviceHistory.ts`:

```ts
import type { ApiServiceHistoryEvent } from "@/lib/api/types";

export type HistoryLine = { title: string; details: string[] };

const q = (value: string) => `"${value}"`;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asPair(value: unknown): { from: string | null; to: string | null } | null {
  const record = asRecord(value);
  if (!record || !("from" in record) || !("to" in record)) return null;
  const from = typeof record.from === "string" ? record.from : null;
  const to = typeof record.to === "string" ? record.to : null;
  return { from, to };
}

/** Turns one audit event into a title and plain-language detail lines. Never throws on odd data. */
export function describeHistoryEvent(event: ApiServiceHistoryEvent): HistoryLine {
  const changes = asRecord(event.changes);
  switch (event.action) {
    case "REGISTERED": {
      const details: string[] = [];
      if (changes && typeof changes.name === "string") details.push(`Name ${q(changes.name)}`);
      if (changes && typeof changes.category === "string") details.push(`Category ${q(changes.category)}`);
      return { title: "Registered", details };
    }
    case "UPDATED": {
      const details: string[] = [];
      const name = asPair(changes?.name);
      if (name && name.from !== null && name.to !== null) {
        details.push(`Renamed ${q(name.from)} to ${q(name.to)}`);
      }
      const category = asPair(changes?.category);
      if (category) {
        if (category.from !== null && category.to !== null) {
          details.push(`Category changed from ${q(category.from)} to ${q(category.to)}`);
        } else if (category.from !== null) {
          details.push(`Category cleared (was ${q(category.from)})`);
        } else if (category.to !== null) {
          details.push(`Category set to ${q(category.to)}`);
        }
      }
      return { title: "Edited", details };
    }
    case "PAUSED":
      return { title: "Paused", details: [] };
    case "RESUMED":
      return { title: "Resumed", details: [] };
    default:
      return { title: "Changed", details: [] };
  }
}

/** "25 Nov 2026, 14:02". Local time unless a time zone is given (tests pass "UTC"). */
export function formatHistoryTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}
```

- [ ] **Step 4: Run tests**

Run: `npm test 2>&1 | Select-Object -Last 8; npm run typecheck; npm run lint`
Expected: all pass. If the `formatHistoryTime` test fails only because ICU renders "25 Nov 2026 at 14:02", adjust the implementation to build the string from `formatToParts` so the output is exactly `"25 Nov 2026, 14:02"`; do not loosen the test.

- [ ] **Step 5: Commit**

```bash
git checkout -- tsconfig.tsbuildinfo next-env.d.ts 2>$null
git add src/features/providers/serviceHistory.ts src/features/providers/serviceHistory.test.ts
git commit -m "feat(providers): map service audit events to readable history lines" -m "- describeHistoryEvent: Registered / Edited (rename, category changed, cleared or set) / Paused / Resumed, tolerant of unknown actions and malformed changes
- formatHistoryTime: 'day mon year, hh:mm', 'Unknown time' for invalid input
- unit tests for every action and the degraded cases"
```

---

## Task 6: Frontend History section in the drawer

**Files:**
- Create: `C:\Users\User\aegora-frontend\src\features\providers\ServiceHistory.tsx`
- Modify: `C:\Users\User\aegora-frontend\src\features\providers\ServiceDrawer.tsx`
- Modify: `C:\Users\User\aegora-frontend\src\features\providers\ServicesPage.tsx`

**Interfaces:**
- Consumes: `ApiClient.getServiceHistory`, `describeHistoryEvent`, `formatHistoryTime`, `describeApiError(error, { mode: "loading", subject: string })` returning `{ tone, text, retryable }`.
- Produces: `<ServiceHistory api serviceId reloadKey />`; `ServiceDrawer` prop `history?: ReactNode` rendered under the details list; `ServicesPage` state `historyVersion`.

There is no component test harness in this repo (tests are `node:test` on pure modules), so the behaviour is covered by Task 5's unit tests plus the live walkthrough in Task 7.

- [ ] **Step 1: Read the UI primitives**

Read `src/components/ui` exports used by `ServiceDrawer.tsx` (`Notice`, `Button`, `EmptyState`) and `node_modules/next/dist/docs/` only if you need a Next API (you should not). Follow the styling of the existing "Before you rely on this" and `Detail` blocks.

- [ ] **Step 2: Create `ServiceHistory.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";
import { Button, Notice } from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiServiceHistoryEvent } from "@/lib/api/types";
import { describeHistoryEvent, formatHistoryTime } from "./serviceHistory";

type State =
  | { kind: "loading" }
  | { kind: "ready"; events: ApiServiceHistoryEvent[] }
  | { kind: "failed"; failure: ApiFailure };

/** Who registered, edited, paused or resumed a service, newest first. Reloads when `reloadKey` changes. */
export function ServiceHistory({ api, serviceId, reloadKey }: { api: ApiClient; serviceId: string; reloadKey: number }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const events = await api.getServiceHistory(serviceId);
        if (!cancelled) setState({ kind: "ready", events });
      } catch (error) {
        if (!cancelled) {
          setState({ kind: "failed", failure: describeApiError(error, { mode: "loading", subject: "service history" }) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, serviceId, reloadKey, retry]);

  return (
    <section aria-labelledby={`history-${serviceId}`} className="space-y-3">
      <h3 id={`history-${serviceId}`} className="font-display text-lg font-bold text-brand-indigo">
        History
      </h3>
      {state.kind === "loading" ? <p className="text-sm text-brand-muted">Loading history…</p> : null}
      {state.kind === "failed" ? (
        <Notice tone={state.failure.tone}>
          {state.failure.text}{" "}
          {state.failure.retryable ? (
            <Button
              variant="secondary"
              onClick={() => {
                setState({ kind: "loading" });
                setRetry((n) => n + 1);
              }}
            >
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}
      {state.kind === "ready" && state.events.length === 0 ? (
        <p className="text-sm text-brand-muted">No history recorded yet. Changes made from now on will appear here.</p>
      ) : null}
      {state.kind === "ready" && state.events.length > 0 ? (
        <ol className="divide-y divide-ink/5">
          {state.events.map((event) => {
            const line = describeHistoryEvent(event);
            return (
              <li key={event.id} className="py-3 text-sm">
                <p className="font-semibold">{line.title}</p>
                {line.details.map((detail) => (
                  <p key={detail}>{detail}</p>
                ))}
                <p className="text-brand-muted">
                  by {event.actorSubject} · <time dateTime={event.createdAt}>{formatHistoryTime(event.createdAt)}</time>
                </p>
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}
```

Check that `Notice`'s `tone` accepts `ApiFailure["tone"]` (it does in `ServicesPage.tsx`). Check how `ApiClient` is exported (value vs type) and adjust the import.

- [ ] **Step 3: Add the slot to the drawer**

In `ServiceDrawer.tsx` add `history?: ReactNode;` to `Props`, destructure `history` in the component signature, and render it directly after the edit block and before the `ButtonLink`:

```tsx
          {history ?? null}
```

- [ ] **Step 4: Pass it from the page**

In `ServicesPage.tsx`:
- import `ServiceHistory` from `./ServiceHistory`.
- add `const [historyVersion, setHistoryVersion] = useState(0);`
- in `saveDetails`, after the `setFeedback(...)` on success, add `setHistoryVersion((n) => n + 1);`
- in `toggle`, after the success `setFeedback(...)` inside `try`, add `setHistoryVersion((n) => n + 1);`
- on the `<ServiceDrawer ... />` add: `history={live ? <ServiceHistory api={api} serviceId={openService.id} reloadKey={historyVersion} /> : undefined}`

- [ ] **Step 5: Verify**

Run: `npm test 2>&1 | Select-Object -Last 8; npm run typecheck; npm run lint; npm run build`
Expected: all green. Then `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`.

- [ ] **Step 6: Commit**

```bash
git add src/features/providers/ServiceHistory.tsx src/features/providers/ServiceDrawer.tsx src/features/providers/ServicesPage.tsx
git commit -m "feat(providers): show a History section in the service drawer" -m "- ServiceHistory fetches GET /v1/services/{id}/history with loading, empty, success and failure (retry) states
- shows what changed, who did it and when for register, edit, pause and resume
- reloads after a save, pause or resume; hidden in demo mode
- drawer takes a history slot so the drawer stays presentational"
```

---

## Task 7: Live verification and screenshots (controller runs this, not a subagent)

**Files:**
- Create: `C:\Users\User\aegora-frontend\docs\screenshots\service-audit-trail\*.png`

- [ ] **Step 1: Start the stack.** Docker containers from the earlier walkthrough may still be running (`docker ps`). Start the backend (`npm run start:dev` in `aegora-backend`, after `npx prisma migrate deploy`) and the frontend (`npm run dev`), using the same env as the edit-feature walkthrough. Load the Chrome tools with one ToolSearch call before using them.
- [ ] **Step 2: Walkthrough** as Owner in the live catalog: (1) open an existing service: History shows the empty message; (2) register a new service "Audit demo feed": History shows Registered with name, category and actor; (3) rename it and change its category: Edited with both lines; (4) pause then resume: Paused and Resumed on top; (5) submit an unchanged edit: no new row; (6) switch to a Reviewer role: History is visible, no Edit button; (7) stop the backend and reopen a drawer: failure notice with Retry, drawer actions still work; restart and click Retry.
- [ ] **Step 3: Screenshots** (save with the browser tool to `docs/screenshots/service-audit-trail/`): `01-empty-history.png`, `02-registered.png`, `03-edited-and-paused.png`, `04-reviewer-view.png`, `05-failure-retry.png`. Check each file exists and is non-empty.
- [ ] **Step 4: API spot checks**: `GET /v1/services/{id}/history` returns events newest first; another workspace id returns 404; `payTo` never appears in any `changes`.
- [ ] **Step 5: Clean up test data**: the "Audit demo feed" service and the earlier "Walkthrough provider" / paused "Walkthrough feed 2" rows in the dev DB (ask the user before deleting anything that is not clearly test data).
- [ ] **Step 6: Commit the screenshots**, with a message that lists the changes of the whole feature, no co-author trailer:

```bash
git add docs/screenshots/service-audit-trail
git commit -m "docs(providers): add screenshots of the service history feature" -m "Shows the History section in the service drawer: empty state, registered, edited, paused/resumed, the reviewer's read-only view and the failure state with Retry.

Feature summary (backend branch feat/service-audit-trail, frontend branch feat/service-audit-trail):
- backend: service_audit_events table written in the same transaction as register, edit, pause and resume; no event for no-op changes; GET /v1/services/{id}/history (providers:read, newest first, max 100)
- frontend: getServiceHistory client call, event-to-text mapping, History section in the drawer with loading, empty, success and failure states"
```

---

## Final review

- [ ] Dispatch a final whole-branch reviewer for each repo (base `feat/edit-service-details`, head `feat/service-audit-trail`). Fix Critical and Important findings. Report remaining Minor items to the user.
- [ ] Confirm no commit on either branch contains `Co-Authored-By`: `git log feat/edit-service-details..feat/service-audit-trail --format=%B | Select-String "Co-Authored-By"` must print nothing.
- [ ] Confirm the backend's unrelated uncommitted files are still unstaged and unmodified by this work.
