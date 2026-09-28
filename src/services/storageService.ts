import { supabase } from '../supabaseClient';
import { getSupabaseUserId } from './supabaseService';
import { useState, useEffect } from 'react';

export const BUCKET_NAME = 'master-batik';

// Default signed URL validity: 7 days in seconds
export const DEFAULT_SIGNED_URL_EXPIRY = 7 * 24 * 60 * 60; // 604800s

// In-memory cache for signed URLs to prevent repetitive requests
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

/**
 * Checks if a string is a Supabase Storage path in the private bucket
 */
export function isStoragePath(value: any): boolean {
  if (!value || typeof value !== 'string') return false;
  const str = value.trim();
  if (!str) return false;

  // Data URLs, Blobs, and inline SVGs are local
  if (str.startsWith('data:') || str.startsWith('blob:') || str.startsWith('<svg')) {
    return false;
  }

  // Already a full external URL (like Unsplash, etc.)
  if (str.startsWith('http://') || str.startsWith('https://')) {
    // Check if it's already an active signed URL
    return false;
  }

  // Path starts with user UUID or has folder segments: uid/feature/itemId/...
  return str.includes('/');
}

/**
 * Extracts the storage object path from a potential full URL or relative path
 */
export function extractStoragePath(urlOrPath: string): string | null {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const trimmed = urlOrPath.trim();
  if (isStoragePath(trimmed)) return trimmed;

  if (trimmed.includes(BUCKET_NAME + '/')) {
    const afterBucket = trimmed.split(BUCKET_NAME + '/')[1];
    return afterBucket ? afterBucket.split('?')[0] : null;
  }
  return null;
}

/**
 * Generates a signed URL for a file in the private "master-batik" bucket.
 * Returns cached URL if still valid.
 */
export async function getSignedUrl(
  filePath: string,
  expiresInSeconds = DEFAULT_SIGNED_URL_EXPIRY
): Promise<string> {
  if (!filePath || typeof filePath !== 'string') return '';
  const cleanPath = filePath.trim();

  // If not a storage path, return as is (e.g. Unsplash URL or SVG)
  if (!isStoragePath(cleanPath)) {
    return cleanPath;
  }

  // Check cache (with 1 minute safety buffer)
  const cached = signedUrlCache.get(cleanPath);
  if (cached && cached.expiresAt > Date.now() + 60 * 1000) {
    return cached.url;
  }

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(cleanPath, expiresInSeconds);

    if (error) {
      console.warn(`[Supabase Storage] Failed to create signed URL for "${cleanPath}":`, error.message);
      // Fallback: attempt public URL or return cleanPath
      return cleanPath;
    }

    if (data?.signedUrl) {
      signedUrlCache.set(cleanPath, {
        url: data.signedUrl,
        expiresAt: Date.now() + expiresInSeconds * 1000,
      });
      return data.signedUrl;
    }
    return cleanPath;
  } catch (err) {
    console.warn(`[Supabase Storage] Exception creating signed URL for "${cleanPath}":`, err);
    return cleanPath;
  }
}

export interface UploadFileOptions {
  file: File | Blob;
  featureName: 'models' | 'motifs' | 'payments' | 'shipping-resi' | 'inbound-goods' | 'avatars' | string;
  itemId?: string | number;
  customFileName?: string;
}

export interface UploadFileResult {
  path: string;
  signedUrl: string;
  error?: string;
}

/**
 * Uploads a file to the private "master-batik" Supabase Storage bucket following:
 * ${auth.uid()}/${featureName}/${itemId}/${uuid}.${extension}
 */
export async function uploadFileToStorage({
  file,
  featureName,
  itemId = 'item',
  customFileName,
}: UploadFileOptions): Promise<UploadFileResult> {
  try {
    // 1. Resolve auth.uid()
    let userId = await getSupabaseUserId();
    if (!userId) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        userId = session.user.id;
      }
    }

    // Fallback if not logged in to Supabase session: try active session or fallback UUID
    if (!userId) {
      userId = '9714f34f-76fb-41a0-aeef-7bfc6cae1c58';
    }

    // 2. Resolve file extension
    let extension = 'png';
    const nameToCheck = customFileName || (file instanceof File ? file.name : '');
    if (nameToCheck && nameToCheck.includes('.')) {
      const parts = nameToCheck.split('.');
      extension = parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    } else if (file.type) {
      if (file.type.includes('jpeg') || file.type.includes('jpg')) extension = 'jpg';
      else if (file.type.includes('png')) extension = 'png';
      else if (file.type.includes('webp')) extension = 'webp';
      else if (file.type.includes('svg')) extension = 'svg';
      else if (file.type.includes('pdf')) extension = 'pdf';
    }

    // 3. Format path: ${auth.uid()}/${featureName}/${itemId}/${uuid}.${extension}
    const cleanFeature = featureName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const cleanItem = String(itemId).replace(/[^a-zA-Z0-9_-]/g, '_') || 'item';
    const uuid = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    const storagePath = `${userId}/${cleanFeature}/${cleanItem}/${uuid}.${extension}`;

    // 4. Upload to Supabase Storage
    const mimeType = file.type || (extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg');
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, file, {
        contentType: mimeType,
        upsert: true,
        cacheControl: '3600',
      });

    if (error) {
      console.error('[Supabase Storage] Upload failed:', error.message);
      return { path: '', signedUrl: '', error: error.message };
    }

    // 5. Create signed URL immediately
    const signedUrl = await getSignedUrl(storagePath, DEFAULT_SIGNED_URL_EXPIRY);

    return {
      path: storagePath,
      signedUrl: signedUrl || storagePath,
    };
  } catch (err: any) {
    console.error('[Supabase Storage] Upload exception:', err);
    return {
      path: '',
      signedUrl: '',
      error: err?.message || 'Gagal mengunggah file ke Supabase Storage',
    };
  }
}

/**
 * Removes a file from the "master-batik" Supabase Storage bucket and clears it from cache.
 */
export async function deleteFileFromStorage(filePathOrUrl: string): Promise<boolean> {
  if (!filePathOrUrl || typeof filePathOrUrl !== 'string') return false;

  const path = extractStoragePath(filePathOrUrl);
  if (!path) return false;

  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([path]);

    if (error) {
      console.warn(`[Supabase Storage] Failed to delete file "${path}":`, error.message);
      return false;
    }

    signedUrlCache.delete(path);
    return true;
  } catch (err) {
    console.warn(`[Supabase Storage] Exception deleting file "${path}":`, err);
    return false;
  }
}

/**
 * React hook to automatically resolve private Supabase Storage paths into signed URLs.
 */
export function useStorageSignedUrl(
  src?: string | null,
  fallback = ''
): { url: string; isLoading: boolean } {
  const [url, setUrl] = useState<string>(() => {
    if (!src) return fallback;
    if (!isStoragePath(src)) return src;
    const cached = signedUrlCache.get(src);
    if (cached && cached.expiresAt > Date.now() + 60 * 1000) {
      return cached.url;
    }
    return fallback || src;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (!src || !isStoragePath(src)) return false;
    const cached = signedUrlCache.get(src);
    return !(cached && cached.expiresAt > Date.now() + 60 * 1000);
  });

  useEffect(() => {
    if (!src) {
      setUrl(fallback);
      setIsLoading(false);
      return;
    }

    if (!isStoragePath(src)) {
      setUrl(src);
      setIsLoading(false);
      return;
    }

    const cached = signedUrlCache.get(src);
    if (cached && cached.expiresAt > Date.now() + 60 * 1000) {
      setUrl(cached.url);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    getSignedUrl(src).then((signed) => {
      if (isMounted) {
        setUrl(signed || fallback || src);
        setIsLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [src, fallback]);

  return { url, isLoading };
}

/**
 * SQL Security Policies for "master-batik" bucket
 */
export const SUPABASE_STORAGE_SECURITY_SQL = `-- ==============================================================================
-- KEBIJAKAN KEAMANAN SUPABASE STORAGE: BUCKET "master-batik" (PRIVATE)
-- Aturan Folder: Setiap path file diawali dengan user id: \${auth.uid()}/...
-- Format: \${auth.uid()}/\${featureName}/\${itemId}/\${uuid}.\${extension}
-- ==============================================================================

-- 1. Daftarkan bucket 'master-batik' sebagai private bucket (jika belum)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'master-batik',
  'master-batik',
  false,
  20971520, -- 20 MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false;

-- 2. Aktifkan RLS pada storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Kebijakan INSERT: User hanya dapat mengunggah file ke foldernya sendiri
DROP POLICY IF EXISTS "Users can upload to own folder master-batik" ON storage.objects;
CREATE POLICY "Users can upload to own folder master-batik"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'master-batik'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

-- 4. Kebijakan SELECT: User hanya dapat melihat/membuat signed URL file di foldernya sendiri
DROP POLICY IF EXISTS "Users can view own folder master-batik" ON storage.objects;
CREATE POLICY "Users can view own folder master-batik"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'master-batik'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

-- 5. Kebijakan UPDATE: User hanya dapat memperbarui file di foldernya sendiri
DROP POLICY IF EXISTS "Users can update own folder master-batik" ON storage.objects;
CREATE POLICY "Users can update own folder master-batik"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'master-batik'
  AND (auth.uid())::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'master-batik'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

-- 6. Kebijakan DELETE: User hanya dapat menghapus file di foldernya sendiri
DROP POLICY IF EXISTS "Users can delete own folder master-batik" ON storage.objects;
CREATE POLICY "Users can delete own folder master-batik"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'master-batik'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);
`;
