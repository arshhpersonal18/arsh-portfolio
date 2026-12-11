-- ============================================================
--  ARSHIT GAUTAM PORTFOLIO — Supabase Schema
--  Run this entire file in the Supabase SQL Editor.
--  Tables: admin_credentials, projects, skills, portfolio_stats,
--          contact_info, social_links, site_settings
-- ============================================================

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─────────────────────────────────────────────────────────
-- 1. ADMIN CREDENTIALS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_credentials (
  id         SERIAL PRIMARY KEY,
  username   TEXT NOT NULL UNIQUE DEFAULT 'admin',
  pwd_hash   TEXT NOT NULL,  -- bcrypt hash, set by Edge Function
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Placeholder hash — replaced by the real bcrypt hash when you call
-- POST /functions/v1/verify-admin/init with your ADMIN_BOOTSTRAP_SECRET.
-- UNIQUE(username) + ON CONFLICT keep this safe to re-run. If you ran an
-- older version of this file twice, run supabase/repair-admin.sql once.
INSERT INTO admin_credentials (username, pwd_hash)
VALUES ('admin', '$2a$12$placeholder_run_edge_function_to_set_password')
ON CONFLICT (username) DO NOTHING;

-- ─────────────────────────────────────────────────────────
-- 2. PROJECTS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  short_desc       TEXT NOT NULL DEFAULT '',
  full_desc        TEXT NOT NULL DEFAULT '',
  image_url        TEXT NOT NULL DEFAULT '',
  project_url      TEXT NOT NULL DEFAULT '',
  github_url       TEXT NOT NULL DEFAULT '',
  technologies     TEXT[] NOT NULL DEFAULT '{}',
  category         TEXT NOT NULL DEFAULT 'Other',
  featured         BOOLEAN NOT NULL DEFAULT FALSE,
  display_order    INTEGER NOT NULL DEFAULT 0,
  year             INTEGER NOT NULL DEFAULT 2025,
  enabled          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default projects (only when the table is empty — safe to re-run)
INSERT INTO projects (name, short_desc, full_desc, technologies, category, featured, display_order, year)
SELECT * FROM (VALUES
  ('Aurora',      'Realtime analytics for a fintech startup — 40k events a minute rendered at a steady 60fps on a hand-rolled canvas engine.',       'Full realtime analytics dashboard built with Canvas 2D and WebSocket. Renders 40,000 events per minute at 60fps.',                              ARRAY['Canvas 2D','WebSocket','UI Engineering']::TEXT[],       'Engineering',    TRUE,  1, 2025::INTEGER),
  ('Glasshouse',  'Slow-commerce storefront for a pottery studio. Frosted-glass product stages and physics-based scroll lifted conversion by 34%.',   'E-commerce storefront with frosted-glass design system, physics-based scroll and A/B tested conversion optimization.',                         ARRAY['E-commerce','Motion','A/B Testing']::TEXT[],            'Design',         TRUE,  2, 2025::INTEGER),
  ('Waveform',    'An audio-reactive visual instrument in the browser — FFT pipelines feeding a particle field that dances to whatever you play.',    'Browser-based audio-reactive visual instrument using Web Audio API FFT and custom particle system.',                                           ARRAY['Web Audio','Particles','Creative Coding']::TEXT[],      'Interactive',    TRUE,  3, 2024::INTEGER),
  ('Lumen',       'Smart-home control concept designed for one-thumb reachability — every surface responds to pressure, proximity and intent.',        'Smart-home UI concept with pressure-sensitive interactions and proximity detection.',                                                         ARRAY['Concept','Prototyping','Micro-interactions']::TEXT[],   'Design',         FALSE, 4, 2024::INTEGER),
  ('Orbit',       'A 3D portfolio engine with zero dependencies — CSS transforms, spring physics and a custom scene graph, all in 11 kB.',            'Lightweight 3D portfolio engine using CSS transforms, spring physics and custom scene graph in only 11kB.',                                   ARRAY['CSS 3D','Physics','Zero-dep']::TEXT[],                  'Engineering',    FALSE, 5, 2023::INTEGER),
  ('Sable',       'Offline-first editorial PWA with variable-font typesetting that adapts to reading speed. 100 Lighthouse, four continents.',        'Offline-first editorial PWA achieving perfect Lighthouse scores, serving readers across four continents.',                                    ARRAY['PWA','Typography','Offline-first']::TEXT[],             'Engineering',    FALSE, 6, 2023::INTEGER)
) AS seed(name, short_desc, full_desc, technologies, category, featured, display_order, year)
WHERE NOT EXISTS (SELECT 1 FROM projects);

-- ─────────────────────────────────────────────────────────
-- 3. SKILLS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS skills (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  category      TEXT NOT NULL DEFAULT 'Engineering',
  icon_svg      TEXT NOT NULL DEFAULT '',
  level         INTEGER NOT NULL DEFAULT 80 CHECK (level >= 0 AND level <= 100),
  display_order INTEGER NOT NULL DEFAULT 0,
  enabled       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default skills (only when the table is empty — safe to re-run)
INSERT INTO skills (name, category, level, display_order)
SELECT * FROM (VALUES
  ('JavaScript (ES2024)', 'Engineering', 95, 1),
  ('CSS Architecture',    'Engineering', 93, 2),
  ('HTML / Semantics',    'Engineering', 97, 3),
  ('TypeScript',          'Engineering', 85, 4),
  ('Node.js',             'Engineering', 80, 5),
  ('Animation & Motion',  'Interactive', 94, 6),
  ('Canvas & SVG',        'Interactive', 90, 7),
  ('Accessibility (WCAG)','Interactive', 88, 8),
  ('Performance',         'Interactive', 92, 9),
  ('WebGL / Shaders',     'Interactive', 72, 10),
  ('UI / Visual Design',  'Design',      90, 11),
  ('Figma & Prototyping', 'Design',      88, 12),
  ('Design Systems',      'Design',      86, 13),
  ('Typography',          'Design',      91, 14),
  ('Motion Design',       'Design',      83, 15)
) AS seed(name, category, level, display_order)
WHERE NOT EXISTS (SELECT 1 FROM skills);

-- ─────────────────────────────────────────────────────────
-- 4. PORTFOLIO STATS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS portfolio_stats (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stat_key      TEXT NOT NULL UNIQUE,
  label         TEXT NOT NULL,
  value         INTEGER NOT NULL DEFAULT 0,
  suffix        TEXT NOT NULL DEFAULT '+',
  visible       BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO portfolio_stats (stat_key, label, value, suffix, display_order) VALUES
  ('years_crafting',   'Years crafting',   1,  '+', 1),
  ('projects_shipped', 'Projects shipped', 4,  '',  2),
  ('happy_clients',    'Happy clients',    2,  '',  3);

-- ─────────────────────────────────────────────────────────
-- 5. CONTACT INFO
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_info (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email            TEXT NOT NULL DEFAULT 'hello@arshitgautam.dev',
  heading          TEXT NOT NULL DEFAULT 'Let''s build something impossible.',
  description      TEXT NOT NULL DEFAULT 'A project, a role, or just a wild idea — my inbox is open and my calendar is quick.',
  phone            TEXT NOT NULL DEFAULT '',
  location         TEXT NOT NULL DEFAULT 'India, working worldwide',
  availability     TEXT NOT NULL DEFAULT 'Open to freelance & full-time',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO contact_info (email, heading, description)
SELECT 'hello@arshitgautam.dev', 'Let''s build something impossible.', 'A project, a role, or just a wild idea — my inbox is open and my calendar is quick.'
WHERE NOT EXISTS (SELECT 1 FROM contact_info);

-- ─────────────────────────────────────────────────────────
-- 6. SOCIAL LINKS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS social_links (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform      TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  url           TEXT NOT NULL,
  icon_svg      TEXT NOT NULL DEFAULT '',
  username      TEXT NOT NULL DEFAULT '',
  enabled       BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO social_links (platform, display_name, url, username, display_order)
SELECT * FROM (VALUES
  ('GitHub',   'GitHub',    'https://github.com/',     '@arshitgautam', 1),
  ('LinkedIn', 'LinkedIn',  'https://linkedin.com/',   'arshitgautam',  2),
  ('Twitter',  'X / Twitter','https://x.com/',          '@arshitgautam', 3),
  ('Dribbble', 'Dribbble',  'https://dribbble.com/',   'arshitgautam',  4)
) AS seed(platform, display_name, url, username, display_order)
WHERE NOT EXISTS (SELECT 1 FROM social_links);

-- ─────────────────────────────────────────────────────────
-- 6b. CONTACT MESSAGES (public form submissions)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- 7. SITE SETTINGS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS site_settings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  value       TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO site_settings (setting_key, value) VALUES
  ('portfolio_name',        'Arshit Gautam'),
  ('portfolio_tagline',     'Creative Developer & Designer'),
  ('portfolio_description', 'I design and engineer immersive web experiences — interfaces with weight, light and motion, built with nothing but the raw web.'),
  ('github_url',            'https://github.com/'),
  ('resume_url',            ''),
  ('availability_status',   'Available for select projects'),
  ('hero_line1',            'ARSHIT'),
  ('hero_line2',            'GAUTAM');

-- ─────────────────────────────────────────────────────────
-- 8. ADMIN SESSIONS (lightweight, no JWT needed)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token      TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '8 hours'
);

-- ─────────────────────────────────────────────────────────
-- 8. ARTICLES & CASE STUDIES (Portfolio 2.0)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS articles (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  slug         TEXT NOT NULL UNIQUE,
  category     TEXT NOT NULL DEFAULT 'engineering',
  read_time    TEXT NOT NULL DEFAULT '5 min read',
  excerpt      TEXT NOT NULL DEFAULT '',
  content      TEXT NOT NULL DEFAULT '',
  tags         TEXT[] NOT NULL DEFAULT '{}',
  published    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default article (only when the table is empty — safe to re-run)
INSERT INTO articles (title, slug, category, read_time, excerpt, content, tags, published)
SELECT * FROM (VALUES
  (
    'Engineering High-FPS Visual Interfaces in 2026',
    'engineering-high-fps-visual-interfaces',
    'engineering',
    '6 min read',
    'Architectural techniques for decoupling physics, visual rendering loops, and DOM updates in modern JavaScript web applications.',
    'Building modern interactive web applications often introduces high contention between state changes and rendering loops. By decoupling calculation pipelines from requestAnimationFrame ticks and leveraging hardware-accelerated transforms, we achieve buttery smooth 60fps+ fidelity without framework bloat.',
    ARRAY['Performance', 'Canvas 2D', 'JavaScript', 'Creative Tech']::TEXT[],
    TRUE
  )
) AS seed(title, slug, category, read_time, excerpt, content, tags, published)
WHERE NOT EXISTS (SELECT 1 FROM articles);

-- ─────────────────────────────────────────────────────────
-- 9. ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────

-- Enable RLS on all tables
ALTER TABLE admin_credentials  ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects           ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills             ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_stats    ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_info       ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_links       ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings      ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages   ENABLE ROW LEVEL SECURITY;

-- PUBLIC READ policies (portfolio website can read data without login)
CREATE POLICY "public_read_projects"        ON projects        FOR SELECT USING (enabled = TRUE);
CREATE POLICY "public_read_skills"          ON skills          FOR SELECT USING (enabled = TRUE);
CREATE POLICY "public_read_portfolio_stats" ON portfolio_stats FOR SELECT USING (visible = TRUE);
CREATE POLICY "public_read_contact_info"    ON contact_info    FOR SELECT USING (TRUE);
CREATE POLICY "public_read_social_links"    ON social_links    FOR SELECT USING (enabled = TRUE);
CREATE POLICY "public_read_site_settings"  ON site_settings   FOR SELECT USING (TRUE);
CREATE POLICY "public_read_articles"       ON articles        FOR SELECT USING (published = TRUE);

-- contact_messages: anyone may submit, only the service role may read
-- (the admin Edge Function / dashboard uses service role, so messages stay private).
CREATE POLICY "anon_insert_contact_messages" ON contact_messages FOR INSERT WITH CHECK (TRUE);

-- ADMIN WRITE policies — admin sessions validated via Edge Function
-- The Edge Function uses the service_role key for writes, bypassing RLS.
-- The anon key can only READ the above tables.

-- admin_credentials: NO public access (only service role via edge function)
-- admin_sessions: NO public access (only service role via edge function)

-- ─────────────────────────────────────────────────────────
-- 10. UPDATED_AT TRIGGERS
-- ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_projects_updated        BEFORE UPDATE ON projects        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_skills_updated          BEFORE UPDATE ON skills          FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_portfolio_stats_updated BEFORE UPDATE ON portfolio_stats FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_contact_info_updated    BEFORE UPDATE ON contact_info    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_social_links_updated    BEFORE UPDATE ON social_links    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_site_settings_updated   BEFORE UPDATE ON site_settings   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_admin_creds_updated     BEFORE UPDATE ON admin_credentials FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_articles_updated        BEFORE UPDATE ON articles        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
