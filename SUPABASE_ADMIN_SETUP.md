# Supabase Admin Authentication Setup

This guide will help you set up Supabase authentication for admin access in your portfolio project.

## Prerequisites

1. A Supabase project (you already have this set up)
2. Environment variables configured in `.env.local`

## Database Setup

### Step 1: Run the SQL Setup Script

1. Go to your Supabase Dashboard
2. Navigate to the SQL Editor
3. Copy and paste the contents of `supabase-admin-setup.sql`
4. Run the script

This will create:

- `admin_users` table
- Row Level Security policies
- Helper functions for admin management

### Step 2: Enable Email Authentication

1. In your Supabase Dashboard, go to Authentication > Settings
2. Make sure "Enable email confirmations" is turned ON
3. Configure your SMTP settings if you want email confirmations

### Step 3: First Admin Setup

The first user to sign in will automatically become the admin user. Here's how it works:

1. The system checks if any admin users exist
2. If no admins exist, the first authenticated user becomes the admin
3. Only one admin is allowed in the system

## ⚠️ IMPORTANT: One-Time Admin Setup

**CRITICAL SECURITY FEATURE**: This system allows only ONE login ever.

- **First Login**: The very first user to successfully authenticate becomes the permanent admin
- **All Subsequent Logins**: Every other user is permanently rejected
- **No Reset**: Once an admin is set, it cannot be changed
- **Permanent Lock**: The system is locked to the original admin forever

### Why This Design?

This ensures maximum security by:

- Preventing admin account takeover
- Eliminating the possibility of multiple admins
- Making the system tamper-proof
- Providing absolute admin exclusivity

### Admin Login Process

1. Long press on the "All" category button to open admin login
2. Enter your email and password
3. **CRITICAL**: Only the very first user to ever log in can become admin
4. Once an admin is set, **no other users can ever log in as admin**
5. The system is permanently locked to the original admin user

### Admin Features

Once logged in as admin, you can:

- Add new projects
- Edit existing projects
- Delete projects
- Access admin-only features

## Security Features

- **Single Admin**: Only one admin user is allowed
- **Row Level Security**: Users can only see their own admin status
- **Secure Authentication**: Uses Supabase's built-in authentication
- **Session Management**: Proper session handling with automatic logout

## Troubleshooting

### "Access denied. Admin privileges required."

- This means an admin already exists and you're not that user
- Only the designated admin user can access admin features

### "Admin users table does not exist"

- Make sure you've run the SQL setup script in Supabase
- Check that the table was created successfully

### Authentication Issues

- Verify your Supabase URL and anon key in `.env.local`
- Check that email authentication is enabled in Supabase
- Ensure your email is confirmed (if email confirmation is required)

## File Changes Made

The following files were updated to support Supabase authentication:

1. `lib/auth.ts` - Replaced basic auth with Supabase auth
2. `components/filtered-projects-grid.tsx` - Updated admin login/logout logic
3. `supabase-admin-setup.sql` - Database schema and policies

## Environment Variables

Make sure you have these in your `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```
