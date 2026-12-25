# Bloxburg NMUSD Student Information System (roleplay)

A student information system for the **Roblox-Bloxburg Newport-Mesa USD** Discord roleplay server.
It runs as a free website on GitHub Pages, with logins and records stored in a free Supabase database.

> Roleplay only. All students and records are fictional. Not affiliated with the real
> Newport-Mesa Unified School District. Don't enter real personal information.

## What it does

Modeled on what a district SIS does, scaled to a roleplay server:

| Area | What staff can do |
|---|---|
| Dashboard | Active students, attendance rate, waiting enrollments, open discipline and cases, students by grade and school |
| Students | Search, filter, add, edit, export to CSV, quick search in the top bar |
| Student record | Demographics, contacts (roleplay parents and guardians), schedule and grades, attendance, discipline, Student Services cases, printable transcript with GPA and credits |
| Enrollment & transfers | Log each Discord ticket, then Approve to create the student and assign an ID |
| Attendance | Take attendance for a class or a whole school in one screen; history per student |
| Gradebook | Enter marks and comments for a class roster |
| Master schedule | Classes by school, period, room, term, teacher and credits |
| Discipline | Referrals, actions and status |
| Student Services | Private counseling, SART, SST, 504 and IEP cases |
| Schools | Campuses, principal, counts |
| Staff & access | Approve new sign-ups and set each person's role and school |
| Student portal | Students see only their own schedule, grades, attendance and transcript |

## Who can see what

Every school site keeps its own records. Each staff login belongs to one school site and only sees
that school's students, classes and records. The district office (District Admins) can switch between
sites with the picker in the top bar, or view all of them together.
The database enforces these rules (row level security), so hiding a button isn't the only protection.

| Role | Access |
|---|---|
| District Admin | District office: every school site, school setup, staff access |
| Site Admin (Principal) | Everything at their own school, including discipline and the master schedule |
| Teacher | Their school's students; attendance; grades for the classes assigned to them; discipline referrals |
| Counselor / Student Services | Their school's students, private counseling cases, can read discipline |
| Front Office / Registrar | Their school's enrollment and transfers, demographics, contacts, schedules, attendance |
| View Only | Can look at their school's student records but can't change anything |
| Student | Only their own record |
| Waiting for approval | Nothing until a District Admin gives them a role and a school site |

## Try it first (demo mode)

With `js/config.js` left empty, the site runs on sample data saved in your own browser.
Open `index.html`, pick a sample account, and click around. Nothing is shared.

## Go live

### 1. Make the database (Supabase, free)
1. Make a free account at supabase.com and create a new project (any name, a region near you).
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press **Run**.
3. Deploy the Edge Function in `supabase/functions/site-config` with **Verify JWT** turned off. It hands the site
   the project's public (publishable) key, so you don't have to paste it anywhere.
4. Put the **Project URL** in `js/config.js` as `supabaseUrl`. You can leave `supabaseKey` empty.
   (If you'd rather paste the publishable key there yourself, the site uses it and skips the function.)
   Never use the `service_role` / secret key in this site.
5. Under **Authentication > Sign In / Providers > Email**, turn off **Confirm email**. The free email sender
   only sends a few emails an hour, and you approve every account by hand anyway.

### 2. Put the site on GitHub Pages
1. Make a repository and upload everything in this folder (keep the folders).
2. In the repository's **Settings > Pages**, publish from the `main` branch, root folder.
   GitHub's free plan only publishes from public repositories. That's fine: the code is public,
   but every record lives in Supabase behind logins.
3. Your site will be at `https://YOUR-NAME.github.io/REPO-NAME/`.
4. Back in Supabase, open **Authentication > URL Configuration** and set **Site URL** to that address,
   so confirmation and password reset emails link to your site.

### 3. Make yourself the first admin
1. Open your site and use **Request access** with your own email. Leave the school code blank (that's for district office staff).
2. In the Supabase SQL Editor, run (with your email):
   ```sql
   update public.profiles set role = 'admin', position = 'Superintendent' where email = 'you@example.com';
   ```
3. Sign in, leaving the school code blank. You'll see every page.

### 4. Give staff their logins
Every school site gets its own **school code** automatically. As a District Admin, open **School sites**
to see each code (a principal sees their own school's code there too). **New code** replaces a code
if it gets shared too widely.

1. Give each school's staff that school's code, and nobody else.
2. Staff open the site, press **Request access** and type the code. It puts their account in that school.
   District office staff leave the code blank, and you set their school (or make them a District Admin) when you approve them.
3. You open **Staff & access**, press **Approve**, and pick their role. Their school is already filled in from the code.
4. From then on they type the school code, email and password to sign in. District Admins can leave the code
   blank to see every school, or type a school's code to open that school.
5. For a student login, pick **Student** and link it to their student record.

## Good to know
- Supabase's free email sender only sends a few emails an hour. If lots of staff sign up at once,
  you can turn off **Confirm email** under **Authentication > Providers > Email**, since you approve everyone by hand anyway.
- Free Supabase projects pause after about a week with no visits. Opening the Supabase dashboard wakes it up.
- To add a school, use the **Schools** page. To change the district name on the site, edit `districtName` in `js/config.js`.

## Files
- `index.html`: the page
- `css/styles.css`: the look
- `js/config.js`: your Supabase settings
- `js/data.js`: talks to Supabase (or the demo data)
- `js/app.js`: every screen
- `js/demo-data.js`: sample records for demo mode
- `supabase/schema.sql`: tables, security rules and Hawk Ridge High School
- `supabase/functions/site-config/index.ts`: gives the site its public key
