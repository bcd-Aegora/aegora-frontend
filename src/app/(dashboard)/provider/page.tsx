import { redirect } from "next/navigation";

/** Provider studio is retired: registering a provider or service lives in the Service catalog. */
export default function Page() {
  redirect("/services");
}
