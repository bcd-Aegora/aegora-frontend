# Edit Service Details Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A person with `providers:write` can correct a service's name and category after registering it, while `payTo`, `network` and `externalKey` stay immutable.

**Architecture:** Phase 1 adds `PATCH /v1/services/{serviceId}` to the NestJS backend as a thin use case behind the existing `PROVIDERS_WRITE` check and the existing provider repository port. Phase 2 syncs the OpenAPI types into the Next.js frontend, opens the proxy to `PATCH`, and adds an inline edit form to the service drawer. The backend stays authoritative for every rule; the frontend only does format checks.

**Tech Stack:** Backend: NestJS 12, class-validator, Prisma 7, Jest, supertest. Frontend: Next.js (read `node_modules/next/dist/docs/` before touching route handlers), React, `node:test` run through `tsx`.

**Spec:** `docs/specs/2026-11-23-edit-service-details-design.md` (this repo).

## Global Constraints

- Editable fields: `name` and `category` only. `payTo`, `network`, `externalKey`, `status`, `providerId` are never writable through this endpoint.
- Backend validation: `name` 1 to 120 characters, `category` at most 64 characters, `category: null` clears it, empty body is 400 `VALIDATION_ERROR`, unknown fields are rejected (global `ValidationPipe` has `whitelist` and `forbidNonWhitelisted` on).
- Permission: `PROVIDERS_WRITE`, checked server-side. A service in another workspace returns `SERVICE_NOT_FOUND` (404).
- Frontend form rules: name 2 to 80 characters (same as registering), category at most 64. These are format checks only.
- Locked-field copy, verbatim: "To change the pay-to address, pause this service and register a new one."
- No database migration. No change to settlement or preflight code.
- Do not touch the backend's existing uncommitted files (`.env.example`, `README.md`, `docs/DEMO.md`, `package.json`, `scripts/demo-smoke.mjs`, `tsconfig.build.tsbuildinfo`, `docs/HARDHAT_EVIDENCE.md`, `scripts/apply-hardhat-env.mjs`, `scripts/demo-smoke-chain.mjs`). Stage only files this plan names.
- Commit messages carry no `Co-Authored-By` trailer (user preference).
- Never push or merge without an explicit instruction.

## File Structure

Backend (`C:\Users\User\aegora-backend`, branch `feat/edit-service-details` created from the current `chore/backend-scaffold` state):

| File | Change | Responsibility |
|---|---|---|
| `src/modules/providers/ports/provider.repository.ts` | modify | New `UpdateServiceDetailsInput` type and `updateServiceDetails` port method |
| `src/modules/providers/infrastructure/in-memory-provider.repository.ts` | modify | In-memory implementation |
| `src/modules/providers/infrastructure/prisma-provider.repository.ts` | modify | Prisma implementation |
| `src/modules/providers/providers.service.ts` | modify | `updateService` use case |
| `src/modules/providers/providers.service.spec.ts` | modify | Unit tests |
| `src/modules/providers/dto/update-service.dto.ts` | create | Request DTO |
| `src/modules/providers/providers.controller.ts` | modify | `PATCH services/:serviceId` |
| `test/providers.e2e-spec.ts` | create | HTTP-level tests |
| `openapi/openapi.json` | regenerate | Public API spec |

Frontend (`C:\Users\User\aegora-frontend`, branch `feat/edit-service-details` from `main`):

| File | Change | Responsibility |
|---|---|---|
| `openapi/openapi.json`, `src/lib/api/generated/schema.ts` | regenerate | Synced types |
| `src/app/api/aegora/[...path]/route.ts` | modify | Forward `PATCH` |
| `src/lib/api/client.ts`, `client.test.ts` | modify | `updateService` |
| `src/features/providers/validateServiceDraft.ts`, `validateServiceEdit.test.ts` | modify, create | Shared name and category rules, `validateServiceEdit` |
| `src/features/providers/servicePatch.ts`, `servicePatch.test.ts` | create | Pure `buildServicePatch` (only changed fields) |
| `src/features/providers/types.ts`, `mapCatalog.ts`, `mapCatalogEdit.test.ts` | modify, create | `categoryRaw` and pure `applyServiceUpdate` |
| `src/features/providers/ServiceEditForm.tsx` | create | The inline form |
| `src/features/providers/ServiceDrawer.tsx`, `ServicesPage.tsx` | modify | Wire the form and the save handler |

---

## Phase 1: Backend

### Task 1: Update use case and repository

**Files:**
- Modify: `src/modules/providers/ports/provider.repository.ts`
- Modify: `src/modules/providers/infrastructure/in-memory-provider.repository.ts`
- Modify: `src/modules/providers/infrastructure/prisma-provider.repository.ts`
- Modify: `src/modules/providers/providers.service.ts`
- Test: `src/modules/providers/providers.service.spec.ts`

**Interfaces:**
- Consumes: existing `ProviderRepository.findServiceById`, `WorkspacePermissions.PROVIDERS_WRITE`, `AppError`, `ErrorCodes.SERVICE_NOT_FOUND`, `ErrorCodes.VALIDATION_ERROR`.
- Produces: `type UpdateServiceDetailsInput = { name?: string; category?: string | null }`; `ProviderRepository.updateServiceDetails(workspaceId: string, serviceId: string, patch: UpdateServiceDetailsInput): Promise<PaidServiceRecord | null>`; `ProvidersService.updateService(command: { workspaceId: string; userSubject: string; serviceId: string; name?: string; category?: string | null }): Promise<PaidServiceRecord>`.

- [ ] **Step 1: Create the branch**

```bash
cd /c/Users/User/aegora-backend
git switch -c feat/edit-service-details
git status --short
```

Expected: you are on `feat/edit-service-details`; the same uncommitted files as before are listed and untouched.

- [ ] **Step 2: Write the failing tests**

In `src/modules/providers/providers.service.spec.ts`, add this block just before the final `});` of the `describe`:

```ts
  describe('updateService', () => {
    async function seedService() {
      const provider = await service.createProvider({
        workspaceId,
        userSubject,
        name: 'Acme',
      });
      return service.createService({
        workspaceId,
        userSubject,
        providerId: provider.id,
        externalKey: 'prov_demo',
        name: 'Feed',
        payTo: '0x00000000000000000000000000000000000000b2',
        network: 'eip155:84532',
        category: 'data',
      });
    }

    it('renames a service without touching locked fields or status', async () => {
      const paid = await seedService();
      await service.pauseService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
      });

      const updated = await service.updateService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
        name: 'Research feed',
        category: 'research',
      });

      expect(updated.name).toBe('Research feed');
      expect(updated.category).toBe('research');
      expect(updated.payTo).toBe(paid.payTo);
      expect(updated.network).toBe(paid.network);
      expect(updated.externalKey).toBe(paid.externalKey);
      expect(updated.status).toBe(ServiceStatuses.PAUSED);
      expect(
        await service.resolveActivePayTo(workspaceId, 'prov_demo'),
      ).toBeNull();
    });

    it('clears the category when null is sent and leaves the name alone', async () => {
      const paid = await seedService();
      const updated = await service.updateService({
        workspaceId,
        userSubject,
        serviceId: paid.id,
        category: null,
      });
      expect(updated.category).toBeNull();
      expect(updated.name).toBe('Feed');
    });

    it('rejects an update that changes nothing', async () => {
      const paid = await seedService();
      await expect(
        service.updateService({ workspaceId, userSubject, serviceId: paid.id }),
      ).rejects.toMatchObject({
        code: ErrorCodes.VALIDATION_ERROR,
      } satisfies Partial<AppError>);
    });

    it('denies REVIEWER', async () => {
      const paid = await seedService();
      workspaceAccess.seed({
        workspaceId,
        userSubject: 'reviewer-1',
        role: 'REVIEWER',
      });
      await expect(
        service.updateService({
          workspaceId,
          userSubject: 'reviewer-1',
          serviceId: paid.id,
          name: 'Nope',
        }),
      ).rejects.toMatchObject({
        code: ErrorCodes.WORKSPACE_ROLE_DENIED,
      } satisfies Partial<AppError>);
    });

    it('does not find a service from another workspace', async () => {
      const paid = await seedService();
      workspaceAccess.seed({
        workspaceId: 'ws_2',
        userSubject,
        role: 'OWNER',
      });
      await expect(
        service.updateService({
          workspaceId: 'ws_2',
          userSubject,
          serviceId: paid.id,
          name: 'Stolen',
        }),
      ).rejects.toMatchObject({
        code: ErrorCodes.SERVICE_NOT_FOUND,
      } satisfies Partial<AppError>);
    });
  });
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm run test -- src/modules/providers/providers.service.spec.ts`
Expected: FAIL, TypeScript error `Property 'updateService' does not exist on type 'ProvidersService'`.

- [ ] **Step 4: Add the port method**

In `src/modules/providers/ports/provider.repository.ts`, add after `CreatePaidServiceInput`:

```ts
export type UpdateServiceDetailsInput = {
  name?: string;
  /** `null` clears the category; `undefined` leaves it unchanged. */
  category?: string | null;
};
```

and add this method at the end of the `ProviderRepository` type, after `setServiceStatus`:

```ts
  updateServiceDetails(
    workspaceId: string,
    serviceId: string,
    patch: UpdateServiceDetailsInput,
  ): Promise<PaidServiceRecord | null>;
```

- [ ] **Step 5: Implement it in memory**

In `in-memory-provider.repository.ts`, add `UpdateServiceDetailsInput` to the type import from `'../ports/provider.repository'`, and add this method after `setServiceStatus`:

```ts
  async updateServiceDetails(
    workspaceId: string,
    serviceId: string,
    patch: UpdateServiceDetailsInput,
  ): Promise<PaidServiceRecord | null> {
    const row = await this.findServiceById(workspaceId, serviceId);
    if (!row) {
      return null;
    }
    if (patch.name !== undefined) {
      row.name = patch.name;
    }
    if (patch.category !== undefined) {
      row.category = patch.category;
    }
    row.updatedAt = new Date();
    return row;
  }
```

- [ ] **Step 6: Implement it in Prisma**

In `prisma-provider.repository.ts`, add `UpdateServiceDetailsInput` to the type import from `'../ports/provider.repository'`, and add this method after `setServiceStatus`:

```ts
  async updateServiceDetails(
    workspaceId: string,
    serviceId: string,
    patch: UpdateServiceDetailsInput,
  ): Promise<PaidServiceRecord | null> {
    const existing = await this.findServiceById(workspaceId, serviceId);
    if (!existing) {
      return null;
    }
    const row = await this.prisma.paidService.update({
      where: { id: serviceId },
      data: {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.category !== undefined ? { category: patch.category } : {}),
      },
    });
    return toService(row);
  }
```

- [ ] **Step 7: Add the use case**

In `providers.service.ts`, add this method after `resumeService` (before `setServiceStatus`):

```ts
  async updateService(command: {
    workspaceId: string;
    userSubject: string;
    serviceId: string;
    name?: string;
    category?: string | null;
  }): Promise<PaidServiceRecord> {
    await this.workspaceAccess.assertCan(
      command.userSubject,
      command.workspaceId,
      WorkspacePermissions.PROVIDERS_WRITE,
    );
    if (command.name === undefined && command.category === undefined) {
      throw new AppError(
        ErrorCodes.VALIDATION_ERROR,
        'Provide a name or a category to update',
        400,
      );
    }
    const updated = await this.providers.updateServiceDetails(
      command.workspaceId,
      command.serviceId,
      { name: command.name, category: command.category },
    );
    if (!updated) {
      throw new AppError(
        ErrorCodes.SERVICE_NOT_FOUND,
        'Service not found',
        404,
      );
    }
    return updated;
  }
```

- [ ] **Step 8: Run the tests to verify they pass**

Run: `npm run test -- src/modules/providers/providers.service.spec.ts`
Expected: PASS, including the 5 new `updateService` tests and the 6 existing ones.

- [ ] **Step 9: Typecheck**

Run: `npm run typecheck`
Expected: exits 0 (this also proves the Prisma repository satisfies the port).

- [ ] **Step 10: Commit**

```bash
git add src/modules/providers/ports/provider.repository.ts \
  src/modules/providers/infrastructure/in-memory-provider.repository.ts \
  src/modules/providers/infrastructure/prisma-provider.repository.ts \
  src/modules/providers/providers.service.ts \
  src/modules/providers/providers.service.spec.ts
git commit -m "feat(providers): add updateService for name and category"
```

### Task 2: PATCH route and HTTP tests

**Files:**
- Create: `src/modules/providers/dto/update-service.dto.ts`
- Modify: `src/modules/providers/providers.controller.ts`
- Test: `test/providers.e2e-spec.ts` (create)

**Interfaces:**
- Consumes: `ProvidersService.updateService` from Task 1, `toPaidServiceResponse`, `PaidServiceResponseDto`.
- Produces: `PATCH /v1/services/:serviceId`, body `{ name?: string; category?: string | null }`, response `PaidServiceResponseDto` (200).

- [ ] **Step 1: Write the failing e2e test**

Create `test/providers.e2e-spec.ts`:

```ts
import { INestApplication, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ErrorCodes } from '../src/app/errors/error-codes';
import { configureApp } from '../src/app/http/configure-app';
import { InMemoryWorkspaceAccess } from '../src/modules/identity/in-memory-workspace-access';
import { OidcAuthGuard } from '../src/modules/identity/oidc-auth.guard';
import { WORKSPACE_ACCESS } from '../src/modules/identity/ports/workspace-access.port';
import { TOKEN_VERIFIER } from '../src/modules/identity/token-verifier.port';
import { InMemoryProviderRepository } from '../src/modules/providers/infrastructure/in-memory-provider.repository';
import { InMemoryServiceMetricsAdapter } from '../src/modules/providers/infrastructure/in-memory-service-metrics.adapter';
import { PROVIDER_REPOSITORY } from '../src/modules/providers/ports/provider.repository';
import { SERVICE_METRICS_PORT } from '../src/modules/providers/ports/service-metrics.port';
import { ProvidersController } from '../src/modules/providers/providers.controller';
import { ProvidersService } from '../src/modules/providers/providers.service';

const workspaceId = 'ws_demo';
const otherWorkspaceId = 'ws_other';
const authState = { subject: 'user-1' };

@Module({
  controllers: [ProvidersController],
  providers: [
    ProvidersService,
    InMemoryProviderRepository,
    { provide: PROVIDER_REPOSITORY, useExisting: InMemoryProviderRepository },
    InMemoryServiceMetricsAdapter,
    { provide: SERVICE_METRICS_PORT, useExisting: InMemoryServiceMetricsAdapter },
    InMemoryWorkspaceAccess,
    { provide: WORKSPACE_ACCESS, useExisting: InMemoryWorkspaceAccess },
    {
      provide: TOKEN_VERIFIER,
      useValue: {
        verify: () => Promise.resolve({ subject: authState.subject }),
      },
    },
    { provide: APP_GUARD, useClass: OidcAuthGuard },
  ],
})
class ProvidersHttpTestModule {}

describe('Providers API (e2e)', () => {
  let app: INestApplication<App>;
  let workspaceAccess: InMemoryWorkspaceAccess;

  const call = (
    method: 'post' | 'patch',
    path: string,
    workspace = workspaceId,
  ) =>
    request(app.getHttpServer())
      [method](path)
      .set('authorization', 'Bearer test-token')
      .set('x-workspace-id', workspace);

  async function createService(): Promise<string> {
    const provider = await call('post', '/v1/providers')
      .send({ name: 'Acme' })
      .expect(201);
    const created = await call(
      'post',
      `/v1/providers/${provider.body.id}/services`,
    )
      .send({
        externalKey: 'prov_demo',
        name: 'Feed',
        payTo: '0x00000000000000000000000000000000000000b2',
        network: 'eip155:84532',
        category: 'data',
      })
      .expect(201);
    return created.body.id as string;
  }

  beforeEach(async () => {
    authState.subject = 'user-1';
    const moduleRef = await Test.createTestingModule({
      imports: [ProvidersHttpTestModule],
    }).compile();
    workspaceAccess = moduleRef.get(InMemoryWorkspaceAccess);
    workspaceAccess.clear();
    workspaceAccess.seed({ workspaceId, userSubject: 'user-1', role: 'OWNER' });
    workspaceAccess.seed({
      workspaceId: otherWorkspaceId,
      userSubject: 'user-1',
      role: 'OWNER',
    });
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('updates name and category and keeps the locked fields', async () => {
    const id = await createService();
    const res = await call('patch', `/v1/services/${id}`)
      .send({ name: 'Research feed', category: 'research' })
      .expect(200);
    expect(res.body).toMatchObject({
      id,
      name: 'Research feed',
      category: 'research',
      externalKey: 'prov_demo',
      payTo: '0x00000000000000000000000000000000000000b2',
      network: 'eip155:84532',
      status: 'ACTIVE',
    });
  });

  it('clears the category when null is sent', async () => {
    const id = await createService();
    const res = await call('patch', `/v1/services/${id}`)
      .send({ category: null })
      .expect(200);
    expect(res.body.category).toBeNull();
    expect(res.body.name).toBe('Feed');
  });

  it.each([
    ['payTo', { payTo: '0x00000000000000000000000000000000000000c3' }],
    ['network', { network: 'eip155:8453' }],
    ['externalKey', { externalKey: 'other_key' }],
    ['status', { status: 'PAUSED' }],
  ])('rejects the locked field %s', async (_field, body) => {
    const id = await createService();
    const res = await call('patch', `/v1/services/${id}`)
      .send({ name: 'Feed 2', ...body })
      .expect(400);
    expect(res.body.error.code).toBe(ErrorCodes.VALIDATION_ERROR);
  });

  it('rejects an empty body', async () => {
    const id = await createService();
    const res = await call('patch', `/v1/services/${id}`).send({}).expect(400);
    expect(res.body.error.code).toBe(ErrorCodes.VALIDATION_ERROR);
  });

  it('rejects a name that is too long', async () => {
    const id = await createService();
    await call('patch', `/v1/services/${id}`)
      .send({ name: 'x'.repeat(121) })
      .expect(400);
  });

  it('returns 404 for a service in another workspace', async () => {
    const id = await createService();
    const res = await call('patch', `/v1/services/${id}`, otherWorkspaceId)
      .send({ name: 'Stolen' })
      .expect(404);
    expect(res.body.error.code).toBe(ErrorCodes.SERVICE_NOT_FOUND);
  });

  it('rejects REVIEWER with a role error', async () => {
    const id = await createService();
    workspaceAccess.seed({
      workspaceId,
      userSubject: 'reviewer-1',
      role: 'REVIEWER',
    });
    authState.subject = 'reviewer-1';
    const res = await call('patch', `/v1/services/${id}`)
      .send({ name: 'Nope' })
      .expect(403);
    expect(res.body.error.code).toBe(ErrorCodes.WORKSPACE_ROLE_DENIED);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm run test:e2e -- test/providers.e2e-spec.ts`
Expected: FAIL, the `PATCH` calls return 404 (route not found).

- [ ] **Step 3: Create the DTO**

Create `src/modules/providers/dto/update-service.dto.ts`:

```ts
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Only display details are editable. payTo, network and externalKey are fixed at registration. */
export class UpdatePaidServiceDto {
  @ApiPropertyOptional({ example: 'Research feed' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    example: 'data',
    nullable: true,
    description: 'Send null to clear the category',
  })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string | null;
}
```

- [ ] **Step 4: Add the route**

In `providers.controller.ts`, change the first import to include `Patch`:

```ts
import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
```

add the DTO import next to the other DTO imports:

```ts
import { UpdatePaidServiceDto } from './dto/update-service.dto';
```

and add this route after `resumeService`:

```ts
  @Patch('services/:serviceId')
  @ApiOperation({
    summary:
      'Edit a service name or category (payTo, network and externalKey cannot change)',
  })
  @ApiOkResponse({ type: PaidServiceResponseDto })
  async updateService(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('serviceId') serviceId: string,
    @Body() body: UpdatePaidServiceDto,
  ): Promise<PaidServiceResponseDto> {
    const row = await this.providersService.updateService({
      workspaceId: workspace.workspaceId,
      userSubject: workspace.userSubject,
      serviceId,
      name: body.name,
      category: body.category,
    });
    return toPaidServiceResponse(row);
  }
```

- [ ] **Step 5: Run the e2e test to verify it passes**

Run: `npm run test:e2e -- test/providers.e2e-spec.ts`
Expected: PASS, all cases. If the REVIEWER case returns a status other than 403, compare with the existing reviewer case in `test/agents.e2e-spec.ts` (around line 194) and use the same status.

- [ ] **Step 6: Run the full backend check**

Run: `npm run format:check && npm run lint && npm run typecheck && npm run test:ci && npm run test:e2e && npm run build`
Expected: all exit 0. If `format:check` flags only the new files, run `npx prettier --write` on those files and re-run.

- [ ] **Step 7: Commit**

```bash
git add src/modules/providers/dto/update-service.dto.ts \
  src/modules/providers/providers.controller.ts \
  test/providers.e2e-spec.ts
git commit -m "feat(providers): add PATCH /v1/services/:serviceId"
```

### Task 3: Export the OpenAPI spec

**Files:**
- Regenerate: `openapi/openapi.json`

**Interfaces:**
- Produces: `PATCH /v1/services/{serviceId}` and `UpdatePaidServiceDto` in `openapi/openapi.json`, which Task 4 copies into the frontend.

- [ ] **Step 1: Export**

Run: `npm run openapi:export`
Expected: exits 0 and rewrites `openapi/openapi.json`.

- [ ] **Step 2: Check the diff is only the new route**

Run: `git diff --stat openapi/openapi.json && git diff openapi/openapi.json | grep -n "UpdatePaidServiceDto\|patch"`
Expected: the diff adds the `patch` operation for `/v1/services/{serviceId}` and the `UpdatePaidServiceDto` schema, and nothing unrelated. If other routes changed, stop and report it.

- [ ] **Step 3: Commit**

```bash
git add openapi/openapi.json
git commit -m "docs(openapi): add PATCH /v1/services/{serviceId}"
```

---

## Phase 2: Frontend

### Task 4: Sync types, proxy PATCH, and `updateService`

**Files:**
- Create branch: `feat/edit-service-details` from `main`
- Regenerate: `openapi/openapi.json`, `src/lib/api/generated/schema.ts`
- Modify: `src/app/api/aegora/[...path]/route.ts`
- Modify: `src/lib/api/client.ts`
- Test: `src/lib/api/client.test.ts`

**Interfaces:**
- Consumes: Task 3's `openapi/openapi.json`.
- Produces: `ApiClient.updateService(serviceId: string, patch: { name?: string; category?: string | null }): Promise<ApiPaidService>`; the proxy forwards `PATCH`.

- [ ] **Step 1: Branch and read the Next docs**

```bash
cd /c/Users/User/aegora-frontend
git switch main && git switch -c feat/edit-service-details
ls node_modules/next/dist/docs/
```

Read the route-handler doc in that folder and confirm that exporting `PATCH` from a `route.ts` is supported in this Next version (the repo's `AGENTS.md` warns APIs may differ). If it is not, stop and report what the docs say.

- [ ] **Step 2: Sync the OpenAPI types**

Run: `npm run openapi:sync`
Expected: prints `Copied ... -> ...openapi.json`, then regenerates `src/lib/api/generated/schema.ts`. `git diff --stat` shows only those two files.

- [ ] **Step 3: Write the failing client test**

Append to `src/lib/api/client.test.ts`:

```ts
test("updateService sends a PATCH with only the given fields", async () => {
  const calls = captureFetch({ id: "s1", name: "Research feed", category: null });
  const client = new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_demo" });
  await client.updateService("s1", { name: "Research feed", category: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.method, "PATCH");
  assert.equal(calls[0]?.url, "http://api.test/v1/services/s1");
  assert.deepEqual(calls[0]?.body, { name: "Research feed", category: null });
});
```

- [ ] **Step 4: Run it to verify it fails**

Run: `npx tsx --test src/lib/api/client.test.ts`
Expected: FAIL, `client.updateService is not a function` (or a TypeScript error).

- [ ] **Step 5: Add the client method**

In `src/lib/api/client.ts`, add after `resumeService`:

```ts
  /** Only name and category can change. payTo, network and externalKey are fixed at registration. */
  async updateService(
    serviceId: string,
    patch: { name?: string; category?: string | null },
  ): Promise<ApiPaidService> {
    return this.request("PATCH", `/v1/services/${encodeURIComponent(serviceId)}`, patch);
  }
```

- [ ] **Step 6: Forward PATCH in the proxy**

In `src/app/api/aegora/[...path]/route.ts`, change the last two lines to:

```ts
export const GET = forward;
export const POST = forward;
export const PATCH = forward;
```

- [ ] **Step 7: Run the test, typecheck, and commit**

Run: `npx tsx --test src/lib/api/client.test.ts && npm run typecheck`
Expected: PASS and exit 0.

```bash
git add openapi/openapi.json src/lib/api/generated/schema.ts \
  "src/app/api/aegora/[...path]/route.ts" src/lib/api/client.ts src/lib/api/client.test.ts
git commit -m "feat(api): add updateService and forward PATCH through the proxy"
```

### Task 5: Pure helpers (validation, patch, catalog mapping)

**Files:**
- Modify: `src/features/providers/validateServiceDraft.ts`
- Create: `src/features/providers/servicePatch.ts`
- Modify: `src/features/providers/types.ts`
- Modify: `src/features/providers/mapCatalog.ts`
- Test: `src/features/providers/validateServiceEdit.test.ts`, `src/features/providers/servicePatch.test.ts`, `src/features/providers/mapCatalogEdit.test.ts` (all create)

**Interfaces:**
- Produces:
  - `validateServiceEdit(draft: { name: string; category: string }): ServiceEditErrors` where `type ServiceEditErrors = Partial<Record<"name" | "category", string>>`
  - `buildServicePatch(service: { name: string; categoryRaw?: string | null }, draft: { name: string; category: string }): { name?: string; category?: string | null } | null` (null means nothing changed)
  - `Service.categoryRaw?: string | null` and `applyServiceUpdate(service: Service, row: ApiPaidService): Service`

- [ ] **Step 1: Write the failing tests**

Create `src/features/providers/validateServiceEdit.test.ts`:

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateServiceEdit } from "./validateServiceDraft";

describe("validateServiceEdit", () => {
  it("accepts a valid name and an empty category", () => {
    assert.deepEqual(validateServiceEdit({ name: "Research feed", category: "" }), {});
  });

  it("rejects a name shorter than 2 and longer than 80 characters", () => {
    assert.ok(validateServiceEdit({ name: "a", category: "" }).name);
    assert.ok(validateServiceEdit({ name: "x".repeat(81), category: "" }).name);
  });

  it("rejects a category longer than 64 characters", () => {
    assert.ok(validateServiceEdit({ name: "Feed", category: "x".repeat(65) }).category);
  });

  it("trims before counting", () => {
    assert.deepEqual(validateServiceEdit({ name: "  ab  ", category: "  data " }), {});
  });
});
```

Create `src/features/providers/servicePatch.test.ts`:

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildServicePatch } from "./servicePatch";

describe("buildServicePatch", () => {
  const service = { name: "Feed", categoryRaw: "data" };

  it("returns null when nothing changed", () => {
    assert.equal(buildServicePatch(service, { name: "Feed", category: "data" }), null);
    assert.equal(buildServicePatch(service, { name: "  Feed ", category: " data " }), null);
  });

  it("sends only the name when only the name changed", () => {
    assert.deepEqual(buildServicePatch(service, { name: "Research feed", category: "data" }), {
      name: "Research feed",
    });
  });

  it("sends only the category when only the category changed", () => {
    assert.deepEqual(buildServicePatch(service, { name: "Feed", category: "research" }), {
      category: "research",
    });
  });

  it("sends null to clear the category", () => {
    assert.deepEqual(buildServicePatch(service, { name: "Feed", category: "  " }), { category: null });
  });

  it("treats a missing category and an empty one as the same", () => {
    assert.equal(buildServicePatch({ name: "Feed", categoryRaw: null }, { name: "Feed", category: "" }), null);
    assert.equal(buildServicePatch({ name: "Feed" }, { name: "Feed", category: "" }), null);
  });
});
```

Create `src/features/providers/mapCatalogEdit.test.ts`:

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyServiceUpdate, mapCatalogToServices } from "./mapCatalog";

const provider = {
  id: "p1",
  workspaceId: "ws",
  name: "Acme Data",
  status: "ACTIVE" as const,
  verified: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const row = {
  id: "s1",
  workspaceId: "ws",
  providerId: "p1",
  externalKey: "prov_demo",
  name: "Market snapshot",
  payTo: "0x00000000000000000000000000000000000000a1",
  network: "eip155:84532",
  category: "data" as string | null,
  status: "ACTIVE" as const,
  settledCount: 9,
  failedCount: 1,
  lastOutcomeAt: "2026-01-02T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("category on catalog rows", () => {
  it("keeps the raw category beside the display one", () => {
    const [service] = mapCatalogToServices([provider], [row]);
    assert.equal(service?.category, "Data");
    assert.equal(service?.categoryRaw, "data");
  });

  it("keeps null when the service has no category", () => {
    const [service] = mapCatalogToServices([provider], [{ ...row, category: null }]);
    assert.equal(service?.category, "General");
    assert.equal(service?.categoryRaw, null);
  });
});

describe("applyServiceUpdate", () => {
  it("takes only name and category from the response and keeps the metrics", () => {
    const [service] = mapCatalogToServices([provider], [row]);
    assert.ok(service);
    // The PATCH response carries no metrics (settledCount is 0), so it must not overwrite the success rate.
    const next = applyServiceUpdate(service, {
      ...row,
      name: "Research feed",
      category: "research",
      settledCount: 0,
      failedCount: 0,
    });
    assert.equal(next.name, "Research feed");
    assert.equal(next.category, "Research");
    assert.equal(next.categoryRaw, "research");
    assert.equal(next.successRate, service.successRate);
    assert.equal(next.payTo, service.payTo);
    assert.equal(next.allowed, service.allowed);
  });

  it("shows General when the category was cleared", () => {
    const [service] = mapCatalogToServices([provider], [row]);
    assert.ok(service);
    const next = applyServiceUpdate(service, { ...row, category: null });
    assert.equal(next.category, "General");
    assert.equal(next.categoryRaw, null);
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx tsx --test src/features/providers/validateServiceEdit.test.ts src/features/providers/servicePatch.test.ts src/features/providers/mapCatalogEdit.test.ts`
Expected: FAIL, missing exports `validateServiceEdit`, `buildServicePatch`, `applyServiceUpdate`.

- [ ] **Step 3: Add `validateServiceEdit` and share the category rule**

In `src/features/providers/validateServiceDraft.ts`, add below `nameError`:

```ts
function categoryError(value: string): string | undefined {
  return value.trim().length > 64 ? "Keep the category to 64 characters or fewer." : undefined;
}

export type ServiceEditErrors = Partial<Record<"name" | "category", string>>;

/** Format checks for editing a service: only name and category can change. The backend owns every real rule. */
export function validateServiceEdit(draft: { name: string; category: string }): ServiceEditErrors {
  const errors: ServiceEditErrors = {};
  const name = nameError(draft.name, "service name");
  if (name) errors.name = name;
  const category = categoryError(draft.category);
  if (category) errors.category = category;
  return errors;
}
```

and in `validateServiceDraft`, replace

```ts
  if ((draft.category ?? "").trim().length > 64) {
    errors.category = "Keep the category to 64 characters or fewer.";
  }
```

with

```ts
  const category = categoryError(draft.category ?? "");
  if (category) errors.category = category;
```

- [ ] **Step 4: Create `servicePatch.ts`**

```ts
export type ServicePatch = { name?: string; category?: string | null };

/** Only the fields the person actually changed. Null means nothing changed, so there is nothing to save. */
export function buildServicePatch(
  service: { name: string; categoryRaw?: string | null },
  draft: { name: string; category: string },
): ServicePatch | null {
  const patch: ServicePatch = {};
  const name = draft.name.trim();
  if (name !== service.name) patch.name = name;
  const category = draft.category.trim();
  if (category !== (service.categoryRaw ?? "")) patch.category = category === "" ? null : category;
  return Object.keys(patch).length > 0 ? patch : null;
}
```

- [ ] **Step 5: Add `categoryRaw` and `applyServiceUpdate`**

In `src/features/providers/types.ts`, add to `Service` after the `category: string;` line:

```ts
  /** The category exactly as the API stores it (null when none). Used to prefill the edit form. */
  categoryRaw?: string | null;
```

In `src/features/providers/mapCatalog.ts`, in `mapCatalogToServices` add `categoryRaw: row.category,` right after the `category:` line, and add this exported function after `mapCatalogToServices`:

```ts
/** Merge an edit response into one catalog row. Only name and category change; metrics and status stay as loaded. */
export function applyServiceUpdate(service: Service, row: ApiPaidService): Service {
  return {
    ...service,
    name: row.name,
    category: row.category ? titleCase(row.category) : "General",
    categoryRaw: row.category,
  };
}
```

- [ ] **Step 6: Run the tests, typecheck, lint**

Run: `npm run test && npm run typecheck && npm run lint`
Expected: all pass, including the existing `validateServiceDraft.test.ts` and `mapCatalog.test.ts` (the category message is unchanged).

- [ ] **Step 7: Commit**

```bash
git add src/features/providers/validateServiceDraft.ts src/features/providers/validateServiceEdit.test.ts \
  src/features/providers/servicePatch.ts src/features/providers/servicePatch.test.ts \
  src/features/providers/types.ts src/features/providers/mapCatalog.ts src/features/providers/mapCatalogEdit.test.ts
git commit -m "feat(providers): add edit validation, patch builder and catalog update mapping"
```

### Task 6: Edit form in the drawer

**Files:**
- Create: `src/features/providers/ServiceEditForm.tsx`
- Modify: `src/features/providers/ServiceDrawer.tsx`
- Modify: `src/features/providers/ServicesPage.tsx`

**Interfaces:**
- Consumes: `validateServiceEdit`, `buildServicePatch`, `applyServiceUpdate`, `ApiClient.updateService`, `describeApiError`.
- Produces: `type SaveDetailsResult = { ok: true } | { ok: false; text: string }`; `ServiceDrawer` props `canEdit?: boolean` and `onSaveDetails?: (service: Service, patch: ServicePatch) => Promise<SaveDetailsResult>`.

- [ ] **Step 1: Create the form**

Create `src/features/providers/ServiceEditForm.tsx`:

```tsx
"use client";

import { type FormEvent, useRef, useState } from "react";
import { Button, Field, Notice } from "@/components/ui";
import { buildServicePatch, type ServicePatch } from "./servicePatch";
import type { Service } from "./types";
import { validateServiceEdit, type ServiceEditErrors } from "./validateServiceDraft";

export type SaveDetailsResult = { ok: true } | { ok: false; text: string };

type Props = {
  service: Service;
  onSave: (service: Service, patch: ServicePatch) => Promise<SaveDetailsResult>;
  onCancel: () => void;
};

/** Edit the name and category only. The fixed fields are shown read-only so it is clear why they cannot change. */
export function ServiceEditForm({ service, onSave, onCancel }: Props) {
  const [name, setName] = useState(service.name);
  const [category, setCategory] = useState(service.categoryRaw ?? "");
  const [errors, setErrors] = useState<ServiceEditErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    setFailure(null);
    const found = validateServiceEdit({ name, category });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const patch = buildServicePatch(service, { name, category });
    if (!patch) {
      setFailure("Nothing changed.");
      return;
    }
    inFlight.current = true;
    setSaving(true);
    try {
      const result = await onSave(service, patch);
      if (!result.ok) setFailure(result.text);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4 rounded-2xl bg-white p-5 shadow-[0_1px_2px_#192b7814]" onSubmit={submit} noValidate>
      <h3 className="font-display text-base font-semibold">Edit details</h3>
      {failure ? <Notice tone="warning">{failure}</Notice> : null}
      <Field label="Service name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Field label="Category" value={category} onChange={(e) => setCategory(e.target.value)} error={errors.category} />
      <dl className="space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 text-brand-muted">External key</dt>
          <dd className="font-mono text-xs break-all">{service.externalKey}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 text-brand-muted">Network</dt>
          <dd>{service.network}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 text-brand-muted">Pay-to address</dt>
          <dd className="font-mono text-xs break-all">{service.payTo}</dd>
        </div>
      </dl>
      <p className="text-sm text-brand-muted">
        To change the pay-to address, pause this service and register a new one.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save details"}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Wire it into the drawer**

In `ServiceDrawer.tsx`:

1. Add imports:

```tsx
import { ServiceEditForm, type SaveDetailsResult } from "./ServiceEditForm";
import type { ServicePatch } from "./servicePatch";
```

2. Extend `Props`:

```tsx
  /** Live mode and a role with providers:write. UX only; the backend decides. */
  canEdit?: boolean;
  onSaveDetails?: (service: Service, patch: ServicePatch) => Promise<SaveDetailsResult>;
```

3. Change the component signature to `({ service, feedback, busy = false, canEdit = false, onToggle, onSaveDetails, onClose }: Props)` and add the state next to `confirming`:

```tsx
  const [editing, setEditing] = useState(false);
```

4. Add this save wrapper above `return`, so the form closes only on success:

```tsx
  const saveDetails = async (target: Service, patch: ServicePatch): Promise<SaveDetailsResult> => {
    if (!onSaveDetails) return { ok: false, text: "Editing is not available here." };
    const result = await onSaveDetails(target, patch);
    if (result.ok) setEditing(false);
    return result;
  };
```

5. Insert this block directly after the closing `</dl>` of the details list and before the `<ButtonLink`:

```tsx
          {canEdit && onSaveDetails ? (
            editing ? (
              <ServiceEditForm service={service} onSave={saveDetails} onCancel={() => setEditing(false)} />
            ) : (
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit details
              </Button>
            )
          ) : null}
```

- [ ] **Step 3: Add the save handler in the page**

In `ServicesPage.tsx`:

1. Update imports:

```tsx
import { applyServiceUpdate, mapCatalogToServices } from "./mapCatalog";
import type { SaveDetailsResult } from "./ServiceEditForm";
import type { ServicePatch } from "./servicePatch";
```

(replace the existing `import { mapCatalogToServices } from "./mapCatalog";`).

2. Add this handler after `toggle`:

```tsx
  const saveDetails = async (service: Service, patch: ServicePatch): Promise<SaveDetailsResult> => {
    if (!live || !canWrite) return { ok: false, text: "Your role cannot edit services. Nothing was changed." };
    try {
      const row = await api.updateService(service.id, patch);
      setServices((current) =>
        current.map((item) => (item.id === service.id ? applyServiceUpdate(item, row) : item)),
      );
      setFeedback({ tone: "success", text: `${row.name} details updated. Where payments go is unchanged.` });
      return { ok: true };
    } catch (error) {
      return { ok: false, text: describeApiError(error, { mode: "saving", subject: "service" }).text };
    }
  };
```

3. Pass the new props to the drawer:

```tsx
          canEdit={live && canWrite}
          onSaveDetails={saveDetails}
```

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm run lint && npm run test && npm run build`
Expected: all exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/features/providers/ServiceEditForm.tsx src/features/providers/ServiceDrawer.tsx src/features/providers/ServicesPage.tsx
git commit -m "feat(providers): edit a service's name and category from the drawer"
```

### Task 7: Verify end to end in the browser

**Files:** none changed unless a defect is found.

- [ ] **Step 1: Start the backend and the frontend**

Follow the backend's `docs/DEMO.md` to run it locally, then in this repo run `npm run dev`. Sign in as the demo owner.

- [ ] **Step 2: Walk the golden path and the failure paths**

Using the browser (the `claude-in-chrome` skill), on `/services` with a live catalog:

1. Open a service drawer. "Edit details" is visible. Click it. Name and category are prefilled (the category shows the raw value, for example `data`).
2. The external key, network and pay-to address are read-only and the line "To change the pay-to address, pause this service and register a new one." is shown.
3. Clear the name and click Save: an inline error appears and nothing is sent.
4. Change only the category, Save: the drawer shows "details updated", the row in the table shows the new category, the success rate and Allowed state are unchanged.
5. Clear the category: the row shows "General".
6. Pause the service, edit its name, Save: it stays paused.
7. Sign in as a reviewer: the drawer has no "Edit details" button.
8. Stop the backend, try a save: a warning notice appears, the form keeps your values.
9. Confirm in the network panel that the request is `PATCH /api/aegora/v1/services/<id>` with a body containing only the changed fields.

Expected: every step behaves as described. Report any step that does not, with the observed behavior.

- [ ] **Step 3: Final checks and handoff**

Run in both repos: the full check commands from Task 2 Step 6 (backend) and `npm run typecheck && npm run lint && npm run test && npm run build` (frontend). Report the observed results. Do not push or open PRs until the user says so.
