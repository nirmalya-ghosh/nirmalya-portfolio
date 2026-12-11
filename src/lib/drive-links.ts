export function extractGoogleDriveFileId(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Match /file/d/<ID>/..., /document/d/<ID>/..., ?id=<ID>
  const pathMatch = trimmed.match(
    /(?:drive|docs)\.google\.com\/(?:file|document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]{15,})/i
  );
  if (pathMatch?.[1]) return pathMatch[1];

  const queryMatch = trimmed.match(
    /drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*[?&]id=([a-zA-Z0-9_-]{15,})/i
  );
  if (queryMatch?.[1]) return queryMatch[1];

  // Fallback for ?id=<ID> directly after ?
  const directQueryMatch = trimmed.match(
    /drive\.google\.com\/(?:open|uc|thumbnail)\?id=([a-zA-Z0-9_-]{15,})/i
  );
  if (directQueryMatch?.[1]) return directQueryMatch[1];

  return null;
}

export function resolveDrivePdfLinks(
  pdfUrl?: string | null,
  credentialUrl?: string | null
): {
  viewUrl: string | null;
  embedUrl: string | null;
  isGoogleDrive: boolean;
} {
  const trimmedPdf = pdfUrl?.trim();
  const trimmedCred = credentialUrl?.trim();

  const candidate =
    trimmedPdf ||
    (trimmedCred && /drive\.google\.com|\.pdf($|\?|#)/i.test(trimmedCred)
      ? trimmedCred
      : undefined);

  if (!candidate) {
    return { viewUrl: null, embedUrl: null, isGoogleDrive: false };
  }

  const driveId = extractGoogleDriveFileId(candidate);
  if (driveId) {
    return {
      viewUrl: `https://drive.google.com/file/d/${driveId}/view`,
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      isGoogleDrive: true,
    };
  }

  return {
    viewUrl: candidate,
    embedUrl: /\.pdf($|\?|#)/i.test(candidate) ? candidate : null,
    isGoogleDrive: /drive\.google\.com/i.test(candidate),
  };
}

export function resolveCertificateImageUrl(
  imageUrl?: string | null,
  pdfUrl?: string | null
): string | null {
  const trimmedImg = imageUrl?.trim();
  if (trimmedImg) {
    const driveId = extractGoogleDriveFileId(trimmedImg);
    if (driveId) {
      return `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200`;
    }
    return trimmedImg;
  }

  const pdfDriveId = extractGoogleDriveFileId(pdfUrl);
  if (pdfDriveId) {
    return `https://drive.google.com/thumbnail?id=${pdfDriveId}&sz=w1200`;
  }

  return null;
}
