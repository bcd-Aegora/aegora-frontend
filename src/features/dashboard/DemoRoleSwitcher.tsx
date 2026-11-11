"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { DEMO_ROLE_PROFILES, SESSION_ROLES, isSessionRole } from "@/lib/auth/demo";
import { switchDemoRoleAction } from "@/lib/auth/actions";
import { ROLE_THEME } from "@/lib/auth/role-theme";
import type { SessionRole } from "@/lib/auth/types";

type Props = {
  role: SessionRole;
};

/**
 * Local-only Matrix A role switcher. Updates the demo session subject so the API
 * proxy forwards `Bearer dev:<userId>` matching backend memberships.
 *
 * Builds FormData explicitly: native form `requestSubmit()` was reaching the
 * server action with an empty body, so the role never changed.
 */
export function DemoRoleSwitcher({ role }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const accent = ROLE_THEME[role].accent;

  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor="demo-role" className="sr-only">
        Demo role
      </label>
      <select
        id="demo-role"
        name="role"
        value={role}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value;
          if (!isSessionRole(next) || next === role) return;
          const formData = new FormData();
          formData.set("role", next);
          startTransition(async () => {
            await switchDemoRoleAction(formData);
            router.refresh();
          });
        }}
        className="min-h-10 rounded-[9px] border bg-white px-2.5 text-xs font-semibold text-brand-indigo outline-none disabled:opacity-60"
        style={{
          borderColor: `color-mix(in srgb, ${accent} 28%, #192b7829)`,
          boxShadow: pending
            ? undefined
            : `0 0 0 3px color-mix(in srgb, ${accent} 10%, transparent)`,
        }}
        title="Demo only — switches console role and API subject"
      >
        {SESSION_ROLES.map((value) => (
          <option key={value} value={value}>
            {DEMO_ROLE_PROFILES[value].label}
          </option>
        ))}
      </select>
    </div>
  );
}
