"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeProvider";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  ChevronDown,
  ChevronUp,
  CalendarIcon,
} from "lucide-react";

export interface Certificate {
  id: string;
  title: string;
  issuer: string | string[]; // Updated to support both single string or array of strings
  issueDate: string;
  description: string;
  // Update to support both single image string or array of images
  image?: string | string[];
  technologies: string[];
  credentialUrl?: string;
  featured: boolean;
  tags: string[];
}

interface CertificateCardProps {
  certificate: Certificate;
}

export const CertificateCard = ({ certificate }: CertificateCardProps) => {
  const { theme } = useTheme();
  const router = useRouter();
  const [expandedDescription, setExpandedDescription] = useState(false);

  // Function to get the primary image
  const getPrimaryImage = (): string | undefined => {
    if (!certificate.image) return undefined;
    return Array.isArray(certificate.image)
      ? certificate.image[0]
      : certificate.image;
  };

  // Get primary image for display
  const primaryImage = getPrimaryImage();

  // Format issuer for display
  const formatIssuer = (issuer: string | string[]): string => {
    if (Array.isArray(issuer)) {
      return issuer.join(" • ");
    }
    return issuer;
  };

  const handleCardClick = () => {
    router.push(`/certificates/${certificate.id}`);
  };

  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] border cursor-pointer",
        theme === "light"
          ? "bg-white border-gray-200"
          : "bg-gray-950 border-white/10"
      )}
      onClick={handleCardClick}
    >
      <div className="group">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          {primaryImage ? (
            <div className="w-full h-full relative">
              {/* Background blurred image for visual effect */}
              <img
                src={primaryImage}
                alt={certificate.title}
                className="absolute inset-0 w-full h-full object-cover"
                style={{
                  filter: "blur(10px) contrast(2.8)",
                  transform: "scale(2)",
                }}
              />
              {/* Main image */}
              <img
                src={primaryImage}
                alt={certificate.title}
                className="absolute inset-0 w-full h-full object-contain"
              />
            </div>
          ) : (
            <div
              className={cn(
                "w-full h-full flex items-center justify-center",
                theme === "light"
                  ? "bg-gradient-to-br from-gray-100 to-gray-200"
                  : "bg-gradient-to-br from-gray-700 to-gray-900"
              )}
            >
              <span className="text-4xl">🏆</span>
            </div>
          )}
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2 mb-2">
            {certificate.tags.slice(0, 2).map((tag, i) => (
              <span
                key={i}
                className={`text-xs px-2 py-1 rounded-2xl ${
                  theme === "light"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-blue-900/30 text-blue-300"
                }`}
              >
                {tag}
              </span>
            ))}
            {certificate.tags.length > 2 && (
              <span
                className={`text-xs ${
                  theme === "light" ? "text-gray-500" : "text-gray-400"
                }`}
              >
                +{certificate.tags.length - 2} more
              </span>
            )}
          </div>

          <h3
            className={`font-bold text-lg mb-2 ${
              theme === "light" ? "text-gray-800" : "text-white"
            }`}
          >
            {certificate.title}
          </h3>

          <p
            className={`text-sm ${
              theme === "light" ? "text-gray-600" : "text-gray-300"
            }`}
          >
            {formatIssuer(certificate.issuer)}
          </p>

          <div
            className={`flex items-center mt-3 text-xs ${
              theme === "light" ? "text-gray-500" : "text-gray-400"
            }`}
          >
            <CalendarIcon size={14} className="mr-1" />
            {new Date(certificate.issueDate).toLocaleDateString("en-US", {
              day: "numeric",
              year: "numeric",
              month: "long",
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface CertificateGridProps {
  certificates: Certificate[];
}

const CertificateGrid: React.FC<CertificateGridProps> = ({ certificates }) => {
  const { theme } = useTheme();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {certificates.map((certificate) => (
        <CertificateCard key={certificate.id} certificate={certificate} />
      ))}
    </div>
  );
};

export default CertificateGrid;
export { CertificateGrid };
