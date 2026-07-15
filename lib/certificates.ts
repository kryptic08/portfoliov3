import type { Certificate } from "@/components/certificates/certificate-grid";

let certificatesCache: Certificate[] | null = null;
let lastFetchTime = 0;
const CACHE_TTL = 60 * 1000;

async function fetchCertificateApi(url: string): Promise<Certificate[]> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Certificate API request failed: ${response.status} ${response.statusText} ${errorBody}`,
    );
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export function invalidateCertificatesCache() {
  certificatesCache = null;
  lastFetchTime = 0;
}

export async function getCertificates(forceRefresh = false): Promise<Certificate[]> {
  const now = Date.now();
  if (!forceRefresh && certificatesCache && now - lastFetchTime < CACHE_TTL) {
    return certificatesCache;
  }

  const certificates = await fetchCertificateApi("/api/certificates");
  certificatesCache = certificates;
  lastFetchTime = now;

  return certificates;
}

export async function getCertificateById(
  id: string,
): Promise<Certificate | undefined> {
  const allCertificates = await getCertificates();
  return allCertificates.find((certificate) => certificate.id === id);
}

export async function getFeaturedCertificates(): Promise<Certificate[]> {
  return fetchCertificateApi("/api/certificates?featured=true");
}

export async function getCertificatesByTag(tag: string): Promise<Certificate[]> {
  return fetchCertificateApi(`/api/certificates?tag=${encodeURIComponent(tag)}`);
}

export async function getCertificateImages(id: string): Promise<string[]> {
  const certificate = await getCertificateById(id);
  if (!certificate?.image) {
    return [];
  }

  return Array.isArray(certificate.image) ? certificate.image : [certificate.image];
}
