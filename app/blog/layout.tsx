import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog",
  description: "Articles, thoughts, and project documentation",
  openGraph: {
    title: "Blog | Kirby Cope",
    description: "Articles, thoughts, and project documentation",
    images: ["/og-blog.png"],
  },
  twitter: {
    title: "Blog | Kirby Cope",
    description: "Articles, thoughts, and project documentation",
    images: ["/og-blog.png"],
  },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
