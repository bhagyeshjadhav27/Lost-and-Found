export function sanitizeTextInput(
  value: string,
  maxLength: number,
  allowNewlines = false
): string {
  const withoutControls = allowNewlines
    ? value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    : value.replace(/[\x00-\x1F\x7F]/g, ' ');
  return withoutControls.trim().slice(0, maxLength);
}

export function isSafeMediaUrl(url: string | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return false;
  }

  if (
    /^\/api\/uploads\/[a-zA-Z0-9_-]{1,128}\/[a-zA-Z0-9_-]+\.(jpg|png|webp|gif)$/.test(
      trimmed
    ) ||
    /^\/assets\/[a-zA-Z0-9_./-]+$/.test(trimmed)
  ) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
