"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { MenuSelect } from "@/components/ui/MenuSelect";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import type { ApiInviteEmailOutcome, ApiMembership, ApiWorkspaceRole } from "@/lib/api/types";
import { DEMO_ROLE_PROFILES } from "@/lib/auth/demo";
import { can } from "@/lib/auth/permissions";
import type { Session, SessionRole } from "@/lib/auth/types";
import { inviteEmailNotice, inviteMessage, isValidInviteEmail } from "./inviteMessage";

const ROLES: ApiWorkspaceRole[] = ["OWNER", "ADMIN", "DEVELOPER", "REVIEWER"];

const ROLE_OPTIONS = ROLES.map((value) => {
  const profile = DEMO_ROLE_PROFILES[value.toLowerCase() as SessionRole];
  return { value, label: profile.label, description: profile.summary };
});

type Props = {
  session: Session;
};

type LastAdded = {
  email: string | null;
  roleLabel: string;
  /** Email-only adds wait for sign-in; subject adds are active at once. */
  active: boolean;
  /** Backend invite email result; absent when no email was supplied. */
  inviteEmail?: ApiInviteEmailOutcome;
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

/** Where the invitee signs in. Uses the address the owner is on, so it works on any host. */
function signInUrl(): string {
  if (typeof window === "undefined") return "/login";
  return `${window.location.origin}/login`;
}

function copyWithFallback(text: string): Promise<boolean> {
  return navigator.clipboard
    .writeText(text)
    .then(() => true)
    .catch(() => false);
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <Button
      type="button"
      variant="secondary"
      className="!min-h-10"
      onClick={async () => {
        const ok = await copyWithFallback(text);
        setState(ok ? "copied" : "failed");
        window.setTimeout(() => setState("idle"), 2000);
      }}
    >
      {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
    </Button>
  );
}

type MembersResult = { members: ApiMembership[]; error: string | null };

async function loadMembers(api: ApiClient): Promise<MembersResult> {
  try {
    return { members: await api.listMembers(), error: null };
  } catch (error) {
    return {
      members: [],
      error: error instanceof ApiClientError ? error.message : "Could not load members.",
    };
  }
}

export function MembersPanel({ session }: Props) {
  const api = useMemo(() => new ApiClient({ workspaceId: session.workspaceId }), [session.workspaceId]);
  const canWrite = can(session.role, "members:write");
  const [members, setMembers] = useState<ApiMembership[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ApiWorkspaceRole>("DEVELOPER");
  const [lastAdded, setLastAdded] = useState<LastAdded | null>(null);
  const [pending, startTransition] = useTransition();

  // Derived during render rather than set inside an effect: without an API there is nothing to load.
  const configured = api.isConfigured();
  const shownMembers = configured ? (members ?? []) : [];
  const shownError = configured ? loadError : "The API is not configured, so members cannot load.";

  const refresh = useCallback(async () => {
    const result = await loadMembers(api);
    setMembers(result.members);
    setLoadError(result.error);
  }, [api]);

  // Results are applied in a promise callback, not synchronously in the effect body.
  useEffect(() => {
    if (!configured) return;
    void loadMembers(api).then((result) => {
      setMembers(result.members);
      setLoadError(result.error);
    });
  }, [api, configured]);

  const inviteFor = (memberEmail: string, memberRole: ApiWorkspaceRole) =>
    inviteMessage({
      workspaceName: session.workspaceName,
      email: memberEmail,
      roleLabel: roleLabel(memberRole),
      signInUrl: signInUrl(),
    });

  const onAdd = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setLastAdded(null);
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setFormError("Enter the person's email address.");
      return;
    }
    if (!isValidInviteEmail(trimmedEmail)) {
      setFormError("That email address does not look right. Check it and try again.");
      return;
    }

    startTransition(async () => {
      try {
        const added = await api.addMember({ email: trimmedEmail, role });
        setLastAdded({
          email: added.email ?? trimmedEmail.toLowerCase(),
          roleLabel: roleLabel(role),
          active: added.status === "active",
          inviteEmail: added.inviteEmail,
        });
        setEmail("");
        await refresh();
      } catch (error) {
        setFormError(error instanceof ApiClientError ? error.message : "Could not add that member.");
      }
    });
  };

  const addedNotice =
    lastAdded && lastAdded.email && !lastAdded.active
      ? inviteEmailNotice(lastAdded.inviteEmail, lastAdded.email)
      : null;

  const addedInvite =
    lastAdded && lastAdded.email && !lastAdded.active
      ? inviteMessage({
          workspaceName: session.workspaceName,
          email: lastAdded.email,
          roleLabel: lastAdded.roleLabel,
          signInUrl: signInUrl(),
        })
      : null;

  return (
    <section aria-labelledby="members-title" className="glass-thin rounded-2xl px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="members-title" className="font-display text-lg font-semibold tracking-tight">
          Members
        </h2>
        {canWrite ? (
          <StatusBadge tone="success">You can edit</StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Read only</StatusBadge>
        )}
      </div>
      <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-brand-muted">
        Only owners can add, change, or remove people. When you add someone by email, Aegora emails them a
        sign-in link if invite email is turned on, and you can always copy the message to send yourself. They join
        once they sign in with that same email.
      </p>

      {session.emailClaim === false ? (
        <Notice tone="warning" className="mt-4 !shadow-none">
          Your sign-in has no email address, so email invites cannot match you. Pending invites for your address
          will not activate until the Auth0 email setup is fixed.
        </Notice>
      ) : null}

      {shownError ? (
        <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
          {shownError}
        </Notice>
      ) : null}

      <ul className="mt-4 divide-y divide-brand-indigo/10">
        {shownMembers.map((member) => {
          const isPending = member.status === "pending";
          const who = member.email ?? member.userSubject ?? "Unknown member";
          return (
            <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold text-brand-indigo">{who}</p>
                <p className="mt-0.5 text-brand-muted">
                  {roleLabel(member.role)}
                  {isPending ? " · Waiting for first sign-in" : ""}
                  {member.userSubject && member.email && !isPending ? ` · ${member.userSubject}` : ""}
                </p>
              </div>
              {canWrite ? (
                <div className="flex flex-wrap items-center gap-2">
                  {isPending && member.email ? (
                    <CopyButton text={inviteFor(member.email, member.role)} label="Copy invite" />
                  ) : null}
                  <MenuSelect
                    label={`Role for ${who}`}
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
                            error instanceof ApiClientError ? error.message : "Could not change the role.",
                          );
                        }
                      });
                    }}
                  />
                  {isPending ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={pending}
                      className="!min-h-10"
                      onClick={() => {
                        startTransition(async () => {
                          setFormError(null);
                          try {
                            const updated = await api.resendInvite(member.id);
                            setLastAdded({
                              email: updated.email ?? member.email ?? null,
                              roleLabel: roleLabel(member.role),
                              active: false,
                              inviteEmail: updated.inviteEmail,
                            });
                          } catch (error) {
                            setFormError(
                              error instanceof ApiClientError
                                ? error.message
                                : "Could not resend that invite.",
                            );
                          }
                        });
                      }}
                    >
                      Resend invite
                    </Button>
                  ) : null}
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
                            error instanceof ApiClientError ? error.message : "Could not remove that member.",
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
          );
        })}
        {members && members.length === 0 && !shownError ? (
          <li className="py-3 text-sm text-brand-muted">No members yet. Add the first person below.</li>
        ) : null}
        {configured && members === null && !loadError ? <li className="py-3 text-sm text-brand-muted">Loading members…</li> : null}
      </ul>

      {addedInvite && addedNotice ? (
        <div className="mt-5 grid gap-3">
          <Notice tone={addedNotice.tone} className="!shadow-none">
            <p className="font-semibold">{addedNotice.title}</p>
            <p className="mt-1">{addedNotice.body}</p>
          </Notice>
          <div className="rounded-xl border border-brand-indigo/15 bg-[color-mix(in_srgb,var(--brand-indigo)_5%,white)] p-4">
            <p className="text-sm font-semibold text-brand-indigo">Invite message</p>
            <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-3 text-sm leading-relaxed text-ink">
              {addedInvite}
            </pre>
            <div className="mt-3">
              <CopyButton text={addedInvite} label="Copy message" />
            </div>
          </div>
        </div>
      ) : null}

      {lastAdded && lastAdded.active ? (
        <Notice tone="success" className="mt-5 !shadow-none">
          Added. They already have access and can open the workspace after signing in.
        </Notice>
      ) : null}

      {canWrite ? (
        <form className="mt-5 grid gap-3 border-t border-brand-indigo/10 pt-5" onSubmit={onAdd} noValidate>
          <p className="text-sm font-semibold text-brand-indigo">Add someone</p>
          <Field
            appearance="outlined"
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            placeholder="ada@company.com"
            hint="They join when they sign in with this exact address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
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
            {pending ? "Adding…" : "Add member"}
          </Button>
        </form>
      ) : (
        <div className="mt-4 text-sm text-brand-muted">
          <p>
            You are signed in as <span className="font-medium text-ink">{session.email}</span> with a read-only role.
          </p>
          <p className="mt-1">Ask a workspace owner to add or change someone for you.</p>
        </div>
      )}
    </section>
  );
}
