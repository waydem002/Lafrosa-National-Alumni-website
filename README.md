# Lafrosa National website

Sign up with photo, sign in, coordinator approval, general chat, private set rooms and private messages, and open books (dues and expenses). Built with React (Vite) and Supabase.

## Run it on your computer
1. Install Node.js (version 18 or newer) from nodejs.org.
2. In this folder run: `npm install` then `npm run dev`
3. Open the address it prints (usually http://localhost:5173).
4. Create a `.env` file in the project root with the Supabase settings below.

```env
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Keep `.env` private; it is ignored by Git. Never use a Supabase secret or `service_role` key in this client-side project.

## Before anyone can sign up
In the Supabase dashboard, open Authentication and:
- Under Sign In / Providers, keep Email enabled.
- Under URL Configuration, set Site URL to your live website address once you have one, and add http://localhost:5173 to the redirect URLs for testing.

## Make yourself the first admin
1. Create your account on the site (choose your set).
2. In Supabase, open SQL Editor and run (with your email):

```sql
update public.profiles
set role = 'admin', status = 'approved'
where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
```

You will then see "Approve members" and can approve others. To make a set coordinator, approve them first, then run the same update with `role = 'coordinator'` for their email. Use `role = 'executive'` for the executives who write reports and record dues and expenses.

## Put it online
1. Push the project files to your GitHub repository; Git ignores dependencies, build output, and local environment files.
2. In vercel.com (free), choose "Add New Project", import the repository.
3. Under Environment Variables add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` with the values from your local `.env` file.
4. Deploy, then put the Vercel address into Supabase Site URL (see above).

## One more setting for the online list (do this once)
In the Supabase dashboard open Realtime, then Settings, and switch OFF "Allow public access". This makes the online list private to approved members. After changing it, open the chat and check that new messages still appear without refreshing. If they stop, switch it back on and tell Claude.
