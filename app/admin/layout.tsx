import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Editor | nyphren",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-mist font-sans text-dusk">{children}</div>
  );
}
