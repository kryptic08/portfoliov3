-- Create admin_users table for Supabase authentication
-- Run this in your Supabase SQL Editor

-- Create the admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Create policies for admin_users table
-- Only authenticated users can read their own admin status
CREATE POLICY "Users can view their own admin status" ON admin_users
  FOR SELECT USING (auth.uid() = user_id);

-- Only the first admin can be inserted (enforced by the function)
-- No INSERT policy needed as we use RPC functions

-- Create a function to check if any admin exists
CREATE OR REPLACE FUNCTION has_admin_users()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM admin_users LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to safely add first admin (ONE TIME ONLY)
CREATE OR REPLACE FUNCTION add_first_admin(admin_email TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  current_user_id UUID;
BEGIN
  -- Get current user
  current_user_id := auth.uid();

  -- Check if any admin already exists - if so, reject
  IF has_admin_users() THEN
    RETURN FALSE;
  END IF;

  -- This is the first admin ever - add them
  INSERT INTO admin_users (user_id, email)
  VALUES (current_user_id, admin_email);

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to get the admin user ID (for verification)
CREATE OR REPLACE FUNCTION get_admin_user_id()
RETURNS UUID AS $$
DECLARE
  admin_id UUID;
BEGIN
  SELECT user_id INTO admin_id FROM admin_users LIMIT 1;
  RETURN admin_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to verify if current user is the admin
CREATE OR REPLACE FUNCTION is_current_user_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.uid() = get_admin_user_id();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
