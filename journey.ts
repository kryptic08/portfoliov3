// journey.ts

export interface JourneyItem {
  title: string;
  content: {
    description1: string;
    description2?: string;
    achievements?: string[];
    images: Array<{ src: string; alt: string }>;

  };
}

export const journeyData: JourneyItem[] = [
  {
    title: "2023",
    content: {
      description1:
        "Started my Journey as a Computer Science Student at Bicol University Polangui. ",
      images: [
        {
          src: "https://video.kirbycope.com/bup.png",
          alt: "bup",
        },
        {
          src: "https://video.kirbycope.com/Anime%20Mayon%20copy.png",
          alt: "located in albay",
        },
      ],
    },
  },
  {
    title: "2024",
    content: {
      description1:
        "Started learning web development and UI design.",
      description2:
        "Started from html, css, and javascript, then moved to frameworks such as React and Next.js.",
      images: [
        {
          src: "https://video.kirbycope.com/html-hs-css.png",
          alt: "v1 portfolio website",
        },
        {
          src: "https://video.kirbycope.com/next-framework.png",
          alt: "v2 portfolio website",
        },
      ],
    },
  },
  {
    title: "2025",
    content: {
      description1:
        "Learning more next.js, learn how to use hosting sevices such as cloudflare and vercel bought a personal domain for a more professional look.",
      description2:
      "Increasing more knowledge and contents on my tiny corner of the internet, blog to come soon.",  
      achievements: [
        "React & Next.js mastery",
        "TypeScript proficiency",
        "Modern CSS frameworks",
      ],
      images: [
        {
          src: "/og-image.png",
          alt: "bento template",
        },
      ],
    },
  },
];
