import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projects",
  description: "Explore my portfolio of projects and coding work",
  openGraph: {
    title: "Projects | Kirby Cope",
    description: "Explore my portfolio of projects and coding work",
    images: ["/og-projects.png"],
  },
  twitter: {
    title: "Projects | Kirby Cope",
    description: "Explore my portfolio of projects and coding work",
    images: ["/og-projects.png"],
  },
};

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
