-- Schema updates for kirbycope video integration

-- Add is_kirbycope_media column to projects table if it doesn't exist yet
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'projects' AND column_name = 'is_kirbycope_media'
    ) THEN
        ALTER TABLE projects ADD COLUMN is_kirbycope_media BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added is_kirbycope_media column';
    END IF;
END $$;

-- Create helper function to format kirbycope URLs
CREATE OR REPLACE FUNCTION format_kirbycope_url(url TEXT) 
RETURNS TEXT AS $$
BEGIN
    -- Return NULL for NULL input
    IF url IS NULL THEN
        RETURN NULL;
    END IF;
    
    -- Already formatted properly
    IF url LIKE 'https://video.kirbycope.com/%' THEN
        RETURN url;
    END IF;
    
    -- Just the filename, add domain
    IF url NOT LIKE 'http%' AND url NOT LIKE '//%' AND url NOT LIKE '/%' THEN
        -- Check if it looks like a filename
        IF url ~ '\.[a-zA-Z0-9]+$' THEN -- Has file extension
            RETURN 'https://video.kirbycope.com/' || url;
        END IF;
    END IF;
    
    -- Protocol-relative URL
    IF url LIKE '//%' THEN
        RETURN 'https:' || url;
    END IF;
    
    -- Missing protocol
    IF url LIKE 'video.kirbycope.com/%' THEN
        RETURN 'https://' || url;
    END IF;
    
    -- Return unchanged if none of the above
    RETURN url;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically format kirbycope URLs on insert or update
CREATE OR REPLACE FUNCTION format_media_urls() 
RETURNS TRIGGER AS $$
BEGIN
    -- Check if this is a kirbycope URL for image or video
    IF NEW.image IS NOT NULL AND NEW.image LIKE '%kirbycope%' THEN
        NEW.image := format_kirbycope_url(NEW.image);
        NEW.is_kirbycope_media := TRUE;
    END IF;
    
    IF NEW.video IS NOT NULL AND NEW.video LIKE '%kirbycope%' THEN
        NEW.video := format_kirbycope_url(NEW.video);
        NEW.is_kirbycope_media := TRUE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop the trigger if it exists to avoid errors
DROP TRIGGER IF EXISTS format_media_urls_trigger ON projects;

-- Create the trigger
CREATE TRIGGER format_media_urls_trigger
BEFORE INSERT OR UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION format_media_urls();

-- Add a function to convert old URLs to kirbycope format (for admin use)
CREATE OR REPLACE FUNCTION migrate_to_kirbycope_urls() 
RETURNS TEXT AS $$
DECLARE
    updated_count INTEGER := 0;
    old_image TEXT;
    new_image TEXT;
    old_video TEXT;
    new_video TEXT;
    project_rec RECORD;
BEGIN
    -- Loop through all projects
    FOR project_rec IN SELECT id, image, video FROM projects
    LOOP
        old_image := project_rec.image;
        old_video := project_rec.video;
        
        -- Check if image needs updating
        IF old_image IS NOT NULL AND old_image LIKE '%kirbycope%' THEN
            new_image := format_kirbycope_url(old_image);
            
            -- Only update if the URL changed
            IF new_image <> old_image THEN
                UPDATE projects 
                SET image = new_image, is_kirbycope_media = TRUE
                WHERE id = project_rec.id;
                
                updated_count := updated_count + 1;
            END IF;
        END IF;
        
        -- Check if video needs updating
        IF old_video IS NOT NULL AND old_video LIKE '%kirbycope%' THEN
            new_video := format_kirbycope_url(old_video);
            
            -- Only update if the URL changed
            IF new_video <> old_video THEN
                UPDATE projects 
                SET video = new_video, is_kirbycope_media = TRUE
                WHERE id = project_rec.id;
                
                updated_count := updated_count + 1;
            END IF;
        END IF;
    END LOOP;
    
    RETURN 'Updated ' || updated_count || ' URLs to kirbycope format';
END;
$$ LANGUAGE plpgsql;
