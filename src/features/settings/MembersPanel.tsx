"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { MenuSelect } from "@/components/ui/MenuSelect";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import type { ApiMembership, ApiWorkspaceRole } from "@/lib/api/types";
import { DEMO_ROLE_PROFILES } from "@/lib/auth/demo";
import { can } from "@/lib/auth/permissions";
import type { Session, SessionRole } from "@/lib/auth/types";

const ROLES: ApiWorkspaceRole[] = ["OWNER", "ADMIN", "DEVELOPER", "REVIEWER"];

const ROLE_OPTIONS = ROLES.map((value) => {
  const profile = DEMO_ROLE_PROFILES[value.toLowerCase() as SessionRole];
  return { value, label: profile.label, description: profile.summary };
});

type Props = {
  session: Session;
};

function roleLabel(role: ApiWorkspaceRole): string {
  switch (role) {
    case "OWNER":
      return "Owner";
    case "ADMIN":
      return "Finance admin";
    case "DEVELOPER":
      return "Developer";
    case "REVIEWER":
      return "Reviewer";
  }
}

export function MembersPanel({ session }: Props) {
  const api = useMemo(
    () => new ApiClient({ workspaceId: session.workspaceId }),
    [session.workspaceId],
  );
  const canWrite = can(session.role, "members:write");
  const [members, setMembers] = useState<ApiMembership[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [userSubject, setUserSubject] = useState("");
  const [role, setRole] = useState<ApiWorkspaceRole>("DEVELOPER");
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(async () => {
    if (!api.isConfigured()) {
      setMembers([]);
      setLoadError("The API is not configured, so members cannot load.");
      return;
    }
    try {
      const rows = await api.listMembers();
      setMembers(rows);
      setLoadError(null);
    } catch (error) {
      setMembers([]);
      setLoadError(
        error instanceof ApiClientError
          ? error.message
          : "Could not load members.",
      );
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onAdd = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    startTransition(async () => {
      try {
        await api.addMember({
          email: email.trim() || undefined,
          userSubject: userSubject.trim() || undefined,
          role,
        });
        setEmail("");
        setUserSubject("");
        await refresh();
      } catch (error) {
        setFormError(
          error instanceof ApiClientError
            ? error.message
            : "Could not add that member.",
        );
      }
    });
  };

  return (
    <section aria-labelledby="members-title" className="glass-thin rounded-2xl px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="members-title" className="font-display text-lg font-semibold tracking-tight">
          Members
        </h2>
        {canWrite ? (
          <StatusBadge tone="success">Owner can edit</StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Read only</StatusBadge>
        )}
      </div>
      <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-brand-muted">
        People with access to this workspace. Add by email (pending until they sign in) or by IdP
        subject. Only the owner can add, change, or remove a member. Remove takes them out of this
        workspace. It does not delete their sign-in account. The last owner cannot be removed.
      </p>

      {loadError ? (
        <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
          {loadError}
        </Notice>
      ) : null}

      <ul className="mt-4 divide-y divide-brand-indigo/10">
        {(members ?? []).map((member) => (
          <li
            key={member.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold text-brand-indigo">
                {member.email ?? member.userSubject ?? "Unknown member"}
              </p>
              <p className="mt-0.5 text-brand-muted">
                {roleLabel(member.role)}
                {member.status === "pending" ? " · Waiting for first sign-in" : ""}
                {member.userSubject && member.email
                  ? ` · ${member.userSubject}`
                  : ""}
              </p>
            </div>
            {canWrite ? (
              <div className="flex flex-wrap items-center gap-2">
                <MenuSelect
                  label={`Role for ${member.email ?? member.userSubject ?? "member"}`}
                  hideLabel
                  shape="control"
                  align="right"
                  heading="Change role"
                  className="w-[11.5rem]"
                  busyLabel={pending ? "Saving…" : undefined}
                  value={member.role}
                  options={ROLE_OPTIONS}
                  onChange={(next) => {
                    if (next === member.role) return;
                    startTransition(async () => {
                      try {
                        await api.updateMemberRole(member.id, next);
                        await refresh();
                      } catch (error) {
                        setFormError(
                          error instanceof ApiClientError
                            ? error.message
                            : "Could not change the role.",
                        );
                      }
                    });
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pending}
                  className="!min-h-10"
                  onClick={() => {
                    startTransition(async () => {
                      try {
                        await api.removeMember(member.id);
                        await refresh();
                      } catch (error) {
                        setFormError(
                          error instanceof ApiClientError
                            ? error.message
                            : "Could not remove that member.",
                        );
                      }
                    });
                  }}
                >
                  Remove
                </Button>
              </div>
            ) : null}
          </li>
        ))}
        {members && members.length === 0 && !loadError ? (
          <li className="py-3 text-sm text-brand-muted">No members returned.</li>
        ) : null}
        {members === null && !loadError ? (
          <li className="py-3 text-sm text-brand-muted">Loading members…</li>
        ) : null}
      </ul>

      {canWrite ? (
        <form className="mt-5 grid gap-3 border-t border-brand-indigo/10 pt-5" onSubmit={onAdd}>
          <p className="text-sm font-semibold text-brand-indigo">Add someone</p>
          <Field
            appearance="outlined"
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            placeholder="ada@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            readOnly={pending}
          />
          <Field
            appearance="outlined"
            label="IdP subject (optional)"
            name="userSubject"
            type="text"
            autoComplete="off"
            placeholder="auth0|…"
            value={userSubject}
            onChange={(event) => setUserSubject(event.target.value)}
            readOnly={pending}
          />
          <div className="grid gap-1.5">
            <p className="text-sm font-semibold text-ink">Role</p>
            <MenuSelect
              label="Role"
              hideLabel
              shape="control"
              heading="Workspace role"
              footnote="The backend still enforces this role"
              className="w-full"
              busyLabel={pending ? "Saving…" : undefined}
              value={role}
              options={ROLE_OPTIONS}
              onChange={setRole}
            />
          </div>
          {formError ? (
            <Notice tone="danger" className="!bg-bad-soft !shadow-none">
              {formError}
            </Notice>
          ) : null}
          <Button type="submit" disabled={pending} className="min-h-11 justify-self-start">
            {pending ? "Saving…" : "Add member"}
          </Button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-brand-muted">
          Ask the workspace owner if you need someone added or a role changed.
        </p>
      )}
    </section>
  );
}
