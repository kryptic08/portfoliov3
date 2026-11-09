import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Explore software engineering, AI, full-stack web development, and multimedia design projects built by Kirby Cope.",
  alternates: {
    canonical: "https://kirbycope.com/projects",
  },
  openGraph: {
    title: "Projects | Kirby Cope",
    description:
      "Explore software engineering, AI, full-stack web development, and multimedia design projects built by Kirby Cope.",
    url: "https://kirbycope.com/projects",
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Projects | Kirby Cope",
    description:
      "Explore software engineering, AI, full-stack web development, and multimedia design projects built by Kirby Cope.",
    images: ["/og-image.png"],
  },
};

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
