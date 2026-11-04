import { PageHeader } from "@/components/ui/PageHeader";

type Props = { title: string; body: string };

export function PlaceholderPage({ title, body }: Props) {
  return (
    <section>
      <PageHeader title={title} description={body} />
    </section>
  );
}
