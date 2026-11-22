import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Account Security",
};

export default function AccountPasswordLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
