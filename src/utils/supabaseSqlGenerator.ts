// Utility to generate Supabase SQL script for inserting dummy users directly into auth.users and auth.identities
import { DUMMY_ACCOUNTS_TO_SEED } from './supabaseSeeder';

export function generateSupabaseDummyUsersSQL(): string {
  const usersSqlBlocks = DUMMY_ACCOUNTS_TO_SEED.map((acc, index) => {
    const rawUserMetadata = JSON.stringify({
      name: acc.name,
      full_name: acc.name,
      role: acc.role,
      phone: acc.phone || '',
      username: acc.username || acc.email.split('@')[0],
    });

    return `  -- ${index + 1}. ${acc.name} (${acc.role})
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = '${acc.email}') THEN
    new_user_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      new_user_id,
      'authenticated',
      'authenticated',
      '${acc.email}',
      crypt('${acc.password}', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '${rawUserMetadata}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      new_user_id,
      format('{"sub":"%s","email":"%s"}', new_user_id, '${acc.email}')::jsonb,
      'email',
      '${acc.email}',
      now(),
      now(),
      now()
    );
  END IF;
`;
  }).join('\n');

  return `-- ==============================================================================
-- SCRIPT SQL INSERT USER DUMMY KE SUPABASE AUTH
-- Aplikasi: Grosir Batik Abdurrahman
-- Petunjuk:
-- 1. Buka Supabase Dashboard -> Klik menu "SQL Editor" (icon terminal >_ di kiri)
-- 2. Klik "New Query"
-- 3. Paste seluruh script di bawah ini lalu klik tombol "RUN" (hijau)
-- 4. Buka menu Authentication -> Users (seperti pada screenshot Anda)
--    Seluruh user dummy akan langsung muncul dan siap digunakan login!
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  new_user_id uuid;
BEGIN
${usersSqlBlocks}
END $$;
`;
}
