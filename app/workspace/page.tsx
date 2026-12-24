import Console from "./Console";
export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const { start } = await searchParams;
  return (
    <Console
      compiler={start === "compiler"}
      kind={start === "customer" ? "customer" : "demo"}
    />
  );
}
