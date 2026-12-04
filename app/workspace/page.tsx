import Console from "./Console";
export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<{ start?: string }>;
}) {
  const { start } = await searchParams;
  return <Console kind={start === "customer" ? "customer" : "demo"} />;
}
