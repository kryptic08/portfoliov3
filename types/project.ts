export interface Project {
  id?: string | number;
  legacySupabaseId?: string;
  title: string;
  description: string;
  image?: string;
  video?: string;
  imageUrl?: string;
  videoUrl?: string;
  videoAutoplay?: boolean;
  technologies: string[];
  github?: string;
  liveDemo?: string;
  live_demo?: string;
  featured?: boolean;
  tags: string[];
  created_at?: string;
  is_kirbycope_media?: boolean;
}
