type PageHeaderProps = {
  title: string;
  description?: string;
};

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="max-w-xl">
      <h1 className="text-3xl text-ink md:text-4xl">{title}</h1>
      {description ? <p className="mt-3 text-brand-muted">{description}</p> : null}
    </header>
  );
}
