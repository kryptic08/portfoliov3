"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  CalendarIcon,
  Check,
  Clock,
  RotateCcw,
  ShieldCheck,
  SortAsc,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface Certificate {
  id: string;
  title: string;
  issuer: string | string[];
  issueDate: string;
  description: string;
  image?: string | string[];
  technologies: string[];
  credentialUrl?: string;
  featured: boolean;
  tags: string[];
}

export type CertificateSortOption = "Newest" | "Oldest" | "A-Z";

const SORT_OPTIONS: Array<{
  id: CertificateSortOption;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: "Newest", label: "Newest", icon: <Clock className="h-3.5 w-3.5" /> },
  { id: "Oldest", label: "Oldest", icon: <Clock className="h-3.5 w-3.5" /> },
  { id: "A-Z", label: "Title A–Z", icon: <SortAsc className="h-3.5 w-3.5" /> },
];

const CARD_LIFT_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 30,
  mass: 0.9,
};

interface CertificateCardProps {
  certificate: Certificate;
}

const formatIssuer = (issuer: string | string[]): string => {
  if (Array.isArray(issuer)) {
    return issuer.filter((item) => item && item.trim().length > 0).join(" • ");
  }
  return issuer || "";
};

const formatIssueDate = (issueDate: string): string => {
  const parsed = Date.parse(issueDate);
  if (Number.isNaN(parsed)) return issueDate;
  return new Date(parsed).toLocaleDateString("en-US", {
    day: "numeric",
    year: "numeric",
    month: "short",
  });
};

/**
 * Clean Material 3 Credential Card with framed document preview,
 * grounded professional hover lift, optional verified pill, and metadata.
 */
export const CertificateCard = ({ certificate }: CertificateCardProps) => {
  const primaryImage = useMemo(() => {
    if (!certificate.image) return undefined;
    return Array.isArray(certificate.image)
      ? certificate.image[0]
      : certificate.image;
  }, [certificate.image]);

  const hasVerifiedLink = Boolean(
    certificate.credentialUrl && certificate.credentialUrl.trim().length > 0,
  );

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={CARD_LIFT_SPRING}
      className="h-full"
    >
      <Link
        href={`/certificates/${certificate.id}`}
        className="md3-glass-card group flex h-full flex-col overflow-hidden rounded-[28px] text-[var(--md-sys-color-on-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]"
      >
        {/* Inset M3 Document Stage */}
        <div className="w-full p-3 pb-0">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-[var(--md-sys-color-surface-container-high)] p-3 flex items-center justify-center transition-[border-radius] duration-300 group-hover:rounded-[24px]">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[12px] bg-white/95 dark:bg-[var(--md-sys-color-surface-container-lowest)] p-2 shadow-sm">
              {primaryImage ? (
                <img
                  src={primaryImage}
                  alt={certificate.title}
                  className="h-full w-full object-contain rounded-[6px] transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--md-sys-color-on-surface-variant)]">
                  <Award className="h-10 w-10 opacity-50" />
                </div>
              )}
            </div>

            {hasVerifiedLink && (
              <div className="pointer-events-none absolute top-2.5 right-2.5">
                <span className="md3-glass-badge inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-[var(--md-sys-color-on-surface)] shadow-sm">
                  <ShieldCheck className="h-3 w-3 text-[var(--md-sys-color-primary)]" />
                  Verified
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Clean Metadata Body */}
        <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
          <h3 className="line-clamp-2 font-inter-tight text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[var(--md-sys-color-on-surface)] transition-colors group-hover:text-[var(--md-sys-color-primary)]">
            {certificate.title}
          </h3>

          <p className="mt-1 line-clamp-1 font-inter-tight text-sm text-[var(--md-sys-color-on-surface-variant)]">
            {formatIssuer(certificate.issuer)}
          </p>

          <div className="mt-auto pt-4 flex items-center gap-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 opacity-75" />
            <span>{formatIssueDate(certificate.issueDate)}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

interface CertificateGridProps {
  certificates: Certificate[];
}

const CertificateGrid: React.FC<CertificateGridProps> = ({ certificates }) => {
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [sortOption, setSortOption] = useState<CertificateSortOption>("Newest");

  const verifiedCount = useMemo(
    () =>
      certificates.filter(
        (c) => Boolean(c.credentialUrl && c.credentialUrl.trim().length > 0),
      ).length,
    [certificates],
  );

  const showVerifiedToggle =
    verifiedCount > 0 && verifiedCount < certificates.length;

  const filteredCertificates = useMemo(() => {
    const filtered = certificates.filter((cert) => {
      if (
        verifiedOnly &&
        !(cert.credentialUrl && cert.credentialUrl.trim().length > 0)
      ) {
        return false;
      }
      return true;
    });

    if (sortOption === "A-Z") {
      return [...filtered].sort((a, b) =>
        a.title.toLowerCase().localeCompare(b.title.toLowerCase()),
      );
    }

    if (sortOption === "Oldest") {
      return [...filtered].sort((a, b) => {
        const aTime = Date.parse(a.issueDate) || 0;
        const bTime = Date.parse(b.issueDate) || 0;
        return aTime - bTime;
      });
    }

    return [...filtered].sort((a, b) => {
      const aTime = Date.parse(a.issueDate) || 0;
      const bTime = Date.parse(b.issueDate) || 0;
      return bTime - aTime;
    });
  }, [certificates, verifiedOnly, sortOption]);

  if (certificates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] px-6 py-16 text-center">
        <Award className="h-10 w-10 text-[var(--md-sys-color-on-surface-variant)] opacity-60" />
        <h3 className="mt-3 font-inter-tight text-xl font-semibold text-[var(--md-sys-color-on-surface)]">
          No certificates published yet
        </h3>
        <p className="mt-2 max-w-md text-sm text-[var(--md-sys-color-on-surface-variant)]">
          Verified credentials and industry certifications will appear here once
          available.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full space-y-7">
      {/* Minimal Material 3 Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Sort certificates"
          className="inline-flex flex-nowrap max-w-full overflow-x-auto scrollbar-hide items-center gap-1"
        >
          {SORT_OPTIONS.map((option, idx) => {
            const isSelected = sortOption === option.id;
            const isFirst = idx === 0;
            const isLast = idx === SORT_OPTIONS.length - 1;
            return (
              <motion.button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                whileTap={{ scale: 0.96 }}
                transition={{ type: "spring", stiffness: 440, damping: 28 }}
                onClick={() => setSortOption(option.id)}
                className={cn(
                  "relative inline-flex h-10 shrink-0 items-center gap-1.5 px-3.5 sm:px-4 text-xs sm:text-[13px] font-semibold transition-[border-radius,color,padding] duration-250 ease-[cubic-bezier(0.2,0,0,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]",
                  isSelected
                    ? "rounded-full text-[var(--md-sys-color-on-primary)] px-4 sm:px-5"
                    : cn(
                        "md3-glass-pill text-[var(--md-sys-color-on-surface)]",
                        isFirst && "rounded-l-full rounded-r-[10px]",
                        isLast && "rounded-r-full rounded-l-[10px]",
                        !isFirst && !isLast && "rounded-[10px]",
                      ),
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="cert-sort-active"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--md-sys-color-primary)] shadow-sm"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <span className="opacity-75">{option.icon}</span>
                  )}
                  <span>{option.label}</span>
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showVerifiedToggle && (
            <motion.button
              type="button"
              onClick={() => setVerifiedOnly((prev) => !prev)}
              aria-pressed={verifiedOnly}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 440, damping: 26 }}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 px-4 text-xs font-semibold transition-[border-radius,background-color,color] duration-200 ease-[cubic-bezier(0.2,0,0,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)]",
                verifiedOnly
                  ? "rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] shadow-sm"
                  : "md3-glass-pill rounded-[12px] text-[var(--md-sys-color-on-surface-variant)] hover:rounded-[16px]",
              )}
            >
              {verifiedOnly ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--md-sys-color-primary)]" />
              )}
              <span>Verified only</span>
              <span className="opacity-70 tabular-nums">{verifiedCount}</span>
            </motion.button>
          )}

          {verifiedOnly && (
            <motion.button
              type="button"
              onClick={() => setVerifiedOnly(false)}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 440, damping: 26 }}
              className="md3-glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[var(--md-sys-color-primary)] hover:rounded-[14px] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </motion.button>
          )}
        </div>
      </div>

      {/* Certificate Cards Grid with Smooth Professional Stagger */}
      {filteredCertificates.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[24px] bg-[var(--md-sys-color-surface-container-low)] px-6 py-16 text-center">
          <h3 className="font-inter-tight text-xl font-semibold text-[var(--md-sys-color-on-surface)]">
            No verified certificates available
          </h3>
          <button
            type="button"
            onClick={() => setVerifiedOnly(false)}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-primary)] px-6 text-sm font-medium text-[var(--md-sys-color-on-primary)] transition-opacity hover:opacity-90 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Show all certificates
          </button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${verifiedOnly}-${sortOption}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredCertificates.map((certificate, idx) => (
              <motion.div
                key={certificate.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  ease: [0.2, 0, 0, 1],
                  delay: Math.min(idx * 0.03, 0.24),
                }}
              >
                <CertificateCard certificate={certificate} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default CertificateGrid;
export { CertificateGrid };
