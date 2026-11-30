"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { MenuSelect } from "@/components/ui/MenuSelect";
import { DEMO_ROLE_PROFILES, SESSION_ROLES } from "@/lib/auth/demo";
import { switchDemoRoleAction } from "@/lib/auth/actions";
import { ROLE_THEME } from "@/lib/auth/role-theme";
import type { SessionRole } from "@/lib/auth/types";

type Props = {
  role: SessionRole;
  /** Who is signed in. Shown in the menu, which is where a phone user finds it. */
  email: string;
};

/** The role's initial on its accent colour. Decorative: the role name is always beside it. */
function RoleMark({ role, small = false }: { role: SessionRole; small?: boolean }) {
  return (
    <span
      className={`grid place-items-center rounded-full font-bold text-white ${small ? "h-5 w-5 text-[0.65rem]" : "h-8 w-8 text-xs"}`}
      style={{ background: ROLE_THEME[role].accent }}
    >
      {DEMO_ROLE_PROFILES[role].label.charAt(0)}
    </span>
  );
}

const OPTIONS = SESSION_ROLES.map((value) => ({
  value,
  label: DEMO_ROLE_PROFILES[value].label,
  description: DEMO_ROLE_PROFILES[value].summary,
  icon: <RoleMark role={value} />,
}));

/**
 * Local-only Matrix A role switcher. Updates the demo session subject so the API
 * proxy forwards `Bearer dev:<userId>` matching backend memberships.
 *
 * Builds FormData explicitly: native form `requestSubmit()` was reaching the
 * server action with an empty body, so the role never changed.
 */
export function DemoRoleSwitcher({ role, email }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <MenuSelect
      label="Role"
      hideLabel
      shape="control"
      align="right"
      icon={<RoleMark role={role} small />}
      heading="Switch role"
      footnote={`Signed in as ${email} · Demo only`}
      busyLabel={pending ? "Switching…" : undefined}
      value={role}
      options={OPTIONS}
      onChange={(next) => {
        if (next === role) return;
        const formData = new FormData();
        formData.set("role", next);
        startTransition(async () => {
          await switchDemoRoleAction(formData);
          router.refresh();
        });
      }}
    />
  );
}
