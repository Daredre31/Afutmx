function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-brand-800/70">{subtitle}</p>
    </div>
  );
}

function ComingSoon({ what }: { what: string }) {
  return (
    <div className="glass grid place-items-center rounded-3xl px-6 py-14 text-center">
      <p className="font-medium">{what}</p>
      <p className="mt-1 text-sm text-brand-800/60">Coming soon</p>
    </div>
  );
}

export const SessionsPage = () => (
  <>
    <PageHeader title="Sessions" subtitle="Open a lecture and mark who is in the hall." />
    <ComingSoon what="Sessions" />
  </>
);

export const NotFoundPage = () => (
  <>
    <PageHeader title="Page not found" subtitle="That page doesn't exist." />
  </>
);
