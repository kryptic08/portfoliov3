-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image TEXT,
  video TEXT,
  technologies TEXT[] NOT NULL,
  github TEXT,
  liveDemo TEXT,
  featured BOOLEAN DEFAULT false,
  tags TEXT[] NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Create policies for projects table
-- Allow anyone to read projects (public read access)
CREATE POLICY "Anyone can view projects" ON projects
  FOR SELECT USING (true);

-- Allow authenticated users to insert projects
CREATE POLICY "Authenticated users can insert projects" ON projects
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update projects
CREATE POLICY "Authenticated users can update projects" ON projects
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete projects
CREATE POLICY "Authenticated users can delete projects" ON projects
  FOR DELETE USING (auth.role() = 'authenticated');

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to call the function
CREATE TRIGGER update_projects_timestamp
BEFORE UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION update_modified_column();

-- Insert initial data
INSERT INTO projects (title, description, image, technologies, github, liveDemo, featured, tags)
VALUES 
  (
    'Portfolio Website',
    'My first portfolio website, created with HTML, CSS, and Javascript. Features responsive design and showcases early development skills. Hosted on Github Pages.',
    '/PV1.png',
    ARRAY['CSS', 'HTML', 'Javascript', 'GithubPages'],
    'https://github.com/kryptic08',
    'https://kryptic08.github.io/Portfolio',
    true,
    ARRAY['Design', 'Coding']
  );

INSERT INTO projects (title, description, image, technologies, github, liveDemo, featured, tags)
VALUES 
  (
    'F1 Lap Time Manager',
    'My first full web application project. Tracks and manages Formula 1 lap times with user input. Features data visualization and basic statistics. The interface uses simple CSS but demonstrates fundamental web development concepts.',
    '/F1.png',
    ARRAY['CSS', 'HTML', 'Javascript', 'GithubPages'],
    'https://github.com/kryptic08/F1LapTimeManger',
    'https://kryptic08.github.io/F1LapTimeManger',
    true,
    ARRAY['Coding']
  );

-- Continue with the rest of your projects...
-- Examples of inserting projects with videos instead of images:

INSERT INTO projects (title, description, video, technologies, tags)
VALUES 
  (
    'Mt. Mayon Animation',
    'Digital animation project featuring Mt. Mayon, showcasing vector illustration skills and animation techniques. Created with professional design software.',
    'https://video.kirbycope.com/wallpaper-parie.mp4',
    ARRAY['Illustrator', 'After Effects'],
    ARRAY['Design', 'Animation']
  );

-- Insert additional projects from the provided JS data
INSERT INTO projects (title, description, image, technologies, github, liveDemo, featured, tags)
VALUES 
  (
    'CSD Champion Pubmat',
    'Digital media design showcasing graphic design skills in creating a publication material for champions. Demonstrates proficiency in visual communication and digital illustration tools.',
    '/overall-champs.png',
    ARRAY['Photoshop', 'Illustrator'],
    'https://github.com/kryptic08',
    NULL,
    false,
    ARRAY['Design']
  );

INSERT INTO projects (title, description, image, technologies, github, liveDemo, featured, tags)
VALUES 
  (
    'Portfolio V2',
    'Redesigned portfolio using Next.js framework. Features improved UI/UX, responsive design, and integration with Google''s Gemini API for an interactive chatbot (currently inactive).',
    '/Web2.png',
    ARRAY['React', 'Nextjs', 'Tailwind CSS', 'Google Gemini Api'],
    'https://github.com/kryptic08',
    'https://kirbycope.vercel.app',
    false,
    ARRAY['Coding', 'Design']
  );

INSERT INTO projects (title, description, video, technologies, tags)
VALUES 
  (
    'Mt. Mayon Animation',
    'Digital animation project featuring Mt. Mayon, showcasing vector illustration skills and animation techniques. Created with professional design software.',
    'https://video.kirbycope.com/wallpaper-parie.mp4',
    ARRAY['Illustrator', 'After Effects'],
    ARRAY['Design', 'Animation']
  );

INSERT INTO projects (title, description, video, technologies, featured, tags)
VALUES 
  (
    'Animation for Mayoralty Debate',
    'Unreleased animation project developed for a mayoralty debate. Features motion graphics and 3D elements with a professional aesthetic. Project was ultimately canceled but demonstrates advanced animation skills.',
    'https://video.kirbycope.com/intro-debate.mp4',
    ARRAY['Illustrator', 'After Effects', 'Blender'],
    true,
    ARRAY['Design', 'Animation']
  );

INSERT INTO projects (title, description, video, technologies, tags)
VALUES 
  (
    'Mayon Animation 2',
    'Anime-inspired animation of Mt. Mayon volcano. Combines traditional Japanese animation style with digital techniques to create a unique visual representation of this iconic landmark.',
    'https://video.kirbycope.com/Anime%20Mayon.mp4',
    ARRAY['Illustrator', 'After Effects'],
    ARRAY['Design', 'Animation']
  );

INSERT INTO projects (title, description, image, technologies, github, liveDemo, tags)
VALUES 
  (
    'The Inditers Yearbook Tracker',
    'A tracking system for yearbook distribution that allows users to check availability by name or receipt number. Built with modern web technologies and features a clean, intuitive interface with database integration.',
    '/TIT.png',
    ARRAY['Next.js', 'Tailwind CSS', 'Supabase'],
    'https://github.com/kryptic08',
    'https://theinditerstracker.vercel.app',
    ARRAY['Coding']
  );

INSERT INTO projects (title, description, video, technologies, tags)
VALUES 
  (
    'Stacks Explainer LIFO Principle',
    'Animation to visualize the Stacks Data Structure',
    'https://video.kirbycope.com/1742920693989-ea11f1341a89c280.mp4',
    ARRAY['After Effects', 'Illustrator'],
    ARRAY['Design', 'Animation']
  );

INSERT INTO projects (title, description, video, technologies, tags)
VALUES 
  (
    'Valorant Esports Animation',
    'Animation for Valorant Esports in my campus, got cancelled, great learning experience though',
    'https://video.kirbycope.com/VALO%20TORUNA.mp4',
    ARRAY['After Effects', 'Photoshop', 'Illustrator', 'Element 3D'],
    ARRAY['Animation', 'Design']
  );

INSERT INTO projects (title, description, video, technologies, tags)
VALUES 
  (
    'Intro for History Of LED (Physics For Computing)',
    'An Intro inspired by VOX explainer video',
    'https://video.kirbycope.com/1742906307815-6705ee754ee21d26.mp4',
    ARRAY['After Effects', 'Photoshop', 'Illustrator'],
    ARRAY['Design', 'Animation']
  );
