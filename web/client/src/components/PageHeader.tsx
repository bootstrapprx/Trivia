export function PageHeader({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string;
  title: React.ReactNode;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="new-page-head">
      <div>
        <div className="new-kicker">{kicker}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
