"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Building2 } from "lucide-react";
import { CreateWorkspaceForm } from "./CreateWorkspaceForm";
import { SetupFrame } from "./SetupFrame";
import { SetupHeroMark } from "./setupVisuals";
import { WorkspacePreview } from "./WorkspacePreview";
import {
  isAtWorkspaceLimit,
  workspaceLimitMessage,
  workspaceQuotaLine,
  type WorkspaceQuota,
} from "./workspaceQuota";

type Props = {
  email: string;
  currentWorkspaceName: string;
  /** Null when it could not be read; the API still enforces the limit. */
  quota: WorkspaceQuota | null;
};

/** Step 1 for someone who already has a workspace. Same frame and form as the first one, plus Cancel. */
export function NewWorkspaceStep({ email, currentWorkspaceName, quota }: Props) {
  const [name, setName] = useState("");
  const [limitMessage, setLimitMessage] = useState<string | null>(
    quota && isAtWorkspaceLimit(quota) ? workspaceLimitMessage(quota) : null,
  );

  return (
    <SetupFrame
      email={email}
      roleLine="Creating a workspace"
      workspaceName={name}
      step={1}
      aside={<WorkspacePreview workspaceName={name} ownerEmail={email} members={[]} step={1} />}
      footer={
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-6">
          <p className="text-sm text-brand-muted">
            {limitMessage ? null : quota ? workspaceQuotaLine(quota) : "Nothing changes until you create it."}
          </p>
          <ButtonLink href="/overview" variant="secondary">
            {limitMessage ? `Back to ${currentWorkspaceName}` : "Cancel"}
          </ButtonLink>
        </div>
      }
    >
      <header>
        <SetupHeroMark icon={Building2} />
        <h1 className="font-display text-[1.95rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[2.5rem]">
          Create another workspace
        </h1>
        <p className="mt-3 max-w-[46ch] text-pretty text-[0.95rem] leading-relaxed text-brand-muted">
          A separate workspace has its own agents, spending rules, approvals and team.{" "}
          <span className="font-medium text-ink">{currentWorkspaceName}</span> stays as it is, and you can switch
          between them from the workspace menu.
        </p>
      </header>

      <div className="mt-9">
        {limitMessage ? (
          <Notice tone="warning" className="!shadow-none">
            {limitMessage}
          </Notice>
        ) : (
          <CreateWorkspaceForm
            email={email}
            name={name}
            onNameChange={setName}
            autoFocus
            onLimitReached={setLimitMessage}
          />
        )}
      </div>
    </SetupFrame>
  );
}
