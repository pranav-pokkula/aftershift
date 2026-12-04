import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "AFTERSHIFT · Dependency continuity",
  description:
    "Trace a provider change, compare recovery options and rehearse the migration before approval.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
