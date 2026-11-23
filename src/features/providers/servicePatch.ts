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
