import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Certificates",
  description:
    "View verified certifications, hackathons, cybersecurity, AI, and software engineering credentials earned by Kirby Cope.",
  alternates: {
    canonical: "https://kirbycope.com/certificates",
  },
  openGraph: {
    title: "Certificates | Kirby Cope",
    description:
      "View verified certifications, hackathons, cybersecurity, AI, and software engineering credentials earned by Kirby Cope.",
    url: "https://kirbycope.com/certificates",
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Certificates | Kirby Cope",
    description:
      "View verified certifications, hackathons, cybersecurity, AI, and software engineering credentials earned by Kirby Cope.",
    images: ["/og-image.png"],
  },
};

export default function CertificatesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
