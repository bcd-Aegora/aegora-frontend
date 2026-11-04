type PageHeaderProps = {
  title: string;
  description?: string;
};

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="max-w-xl">
      <h1 className="text-[1.75rem] leading-tight text-ink sm:text-3xl md:text-4xl">{title}</h1>
      {description ? (
        <p className="mt-2 text-sm text-brand-muted sm:mt-3 sm:text-base">{description}</p>
      ) : null}
    </header>
  );
}
