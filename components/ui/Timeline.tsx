import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";
import { journeyData, JourneyItem } from "@/journey"; // Updated import

export function TimelineDemo() {
  const { theme } = useTheme();
  const timelineContainerRef = useRef(null);
  const timelineTrackRef = useRef(null);

  // Scroll progress for the entire timeline container
  const { scrollYProgress } = useScroll({
    target: timelineContainerRef,
    offset: ["start center", "end center"],
  });

  // Transform scroll progress to timeline height
  const timelineHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  // Theme-aware color schemes
  const themeColors = {
    dark: {
      background: "bg-gray-900",
      cardBg: "from-gray-800/90 to-gray-850/90",
      cardBorder: "border-gray-600/50",
      cardHoverBorder: "hover:border-sky-400/50",
      text: "text-white",
      subText: "text-gray-200",
      contentText: "text-gray-300",
      timelineBg: "bg-gray-600",
      progressGradient: "from-sky-400 via-blue-500 to-purple-600",
      dotBg: "bg-sky-400",
      dotBorder: "border-gray-900",
      yearGradient: "from-sky-300 to-blue-400",
      glowColor: "rgba(14, 165, 233, 0.25)",
    },
    light: {
      background: "bg-gray-50",
      cardBg: "from-white to-gray-50/80",
      cardBorder: "border-gray-300/60",
      cardHoverBorder: "hover:border-blue-500/60",
      text: "text-gray-900",
      subText: "text-gray-700",
      contentText: "text-gray-600",
      timelineBg: "bg-gray-400",
      progressGradient: "from-blue-500 via-purple-500 to-pink-500",
      dotBg: "bg-blue-500",
      dotBorder: "border-white",
      yearGradient: "from-blue-600 to-purple-700",
      glowColor: "rgba(59, 130, 246, 0.25)",
    },
  };

  const colors = themeColors[theme];

  const data: JourneyItem[] = journeyData;

  return (
    <div
      ref={timelineContainerRef}
      className={`relative w-full ${colors.background} py-16 px-4 md:px-8 transition-colors duration-300`}
    >
      <div className="max-w-4xl mx-auto">
        <motion.h2
          className={`text-4xl md:text-5xl font-bold ${colors.text} text-center mb-16 md:mb-20 transition-colors duration-300`}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          My Journey
        </motion.h2>

        <div ref={timelineTrackRef} className="relative">
          {/* Enhanced Static Timeline Line with Proper Centering */}
          <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-1 md:-translate-x-1/2 flex justify-center">
            <div
              className={`w-1 h-full ${colors.timelineBg} rounded-full transition-colors duration-300`}
            >
              <div
                className={`absolute inset-0 w-full h-full bg-gradient-to-b ${colors.progressGradient} opacity-20 rounded-full blur-sm`}
              ></div>
            </div>
          </div>

          {/* Enhanced Animated Progress Bar with Proper Centering */}
          <motion.div
            className="absolute left-8 md:left-1/2 top-0 w-1 md:-translate-x-1/2 flex justify-center z-10"
            style={{ height: timelineHeight }}
          >
            <div
              className={`w-1 h-full bg-gradient-to-b ${colors.progressGradient} rounded-full shadow-lg`}
            >
              {/* Animated glow effect */}
              <motion.div
                className={`absolute inset-0 w-3 h-full bg-gradient-to-b ${colors.progressGradient} opacity-40 rounded-full blur-md -translate-x-1`}
                animate={{
                  opacity: [0.2, 0.6, 0.2],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />

              {/* Moving particle effect */}
              <motion.div
                className="absolute w-2 h-2 bg-white rounded-full shadow-lg -translate-x-0.5"
                style={{
                  top: useTransform(
                    scrollYProgress,
                    [0, 1],
                    ["calc(0% - 4px)", "calc(100% - 4px)"]
                  ),
                }}
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.7, 1, 0.7],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </div>
          </motion.div>

          {data.map((item, index) => (
            <div key={index} className="relative mb-20 last:mb-0">
              {/* Enhanced Timeline Dot with Proper Centering and No Flickering */}
              <motion.div
                className={`absolute left-6 md:left-1/2 md:-translate-x-1/2 w-6 h-6 ${colors.dotBg} border-4 ${colors.dotBorder} rounded-full z-20 shadow-xl transition-colors duration-300`}
                initial={{ scale: 0, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, amount: 0.8 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                whileHover={{ scale: 1.2 }}
              >
                {/* Subtle pulse ring effect - reduced to prevent flickering */}
                <motion.div
                  className={`absolute inset-0 w-6 h-6 ${colors.dotBg} rounded-full opacity-20`}
                  animate={{
                    scale: [1, 1.8, 1],
                    opacity: [0.2, 0, 0.2],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              </motion.div>

              {/* Content Container */}
              <div
                className={`flex items-start ${
                  index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                }`}
              >
                {/* Desktop Spacer */}
                <div className="hidden md:block w-1/2"></div>

                {/* Content Card */}
                <motion.div
                  className={`w-full md:w-1/2 ml-16 md:ml-0 ${
                    index % 2 === 0 ? "md:pl-12" : "md:pr-12"
                  }`}
                  initial={{
                    opacity: 0,
                    x: index % 2 === 0 ? -60 : 60,
                    y: 40,
                  }}
                  whileInView={{ opacity: 1, x: 0, y: 0 }}
                  viewport={{ amount: 0.3 }} // Removed once: true
                  transition={{
                    duration: 0.7,
                    ease: "easeOut",
                    delay: 0.1,
                  }}
                >
                  {/* Enhanced Year Title with Better Visibility */}
                  <motion.h3
                    className={`text-2xl md:text-3xl font-bold mb-4 bg-gradient-to-r ${colors.yearGradient} bg-clip-text text-transparent transition-all duration-300`}
                    initial={{ opacity: 0.2 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ amount: 0.5 }} // Removed once: true
                    transition={{
                      duration: 0.8,
                      ease: "easeOut",
                    }}
                  >
                    {item.title}
                  </motion.h3>

                  {/* Enhanced Content Card */}
                  <motion.div
                    className={`p-6 md:p-8 bg-gradient-to-br ${colors.cardBg} rounded-xl shadow-2xl border ${colors.cardBorder} ${colors.cardHoverBorder} transition-all duration-300 backdrop-blur-sm relative overflow-hidden`}
                    whileHover={{
                      y: -5,
                      boxShadow: `0 20px 40px ${colors.glowColor}`,
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Subtle background pattern */}
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${colors.progressGradient} opacity-5 transition-opacity duration-300`}
                    ></div>

                    <div className="relative z-10 transition-colors duration-300">
                      {/* Reconstruct content rendering here */}
                      <div>
                        {item.content.description1 && (
                          <p
                            className={`mb-4 text-sm font-normal ${colors.contentText} md:text-base`}
                          >
                            {item.content.description1}
                          </p>
                        )}
                        {item.content.description2 && (
                          <p
                            className={`mb-6 text-sm font-normal ${colors.contentText} md:text-base`}
                          >
                            {item.content.description2}
                          </p>
                        )}
                        {item.content.achievements &&
                          item.content.achievements.length > 0 && (
                            <div className="mb-6">
                              {item.content.achievements.map(
                                (achievement, achIndex) => (
                                  <div
                                    key={achIndex}
                                    className={`flex items-center gap-2 text-sm ${colors.subText} md:text-base mb-2`}
                                  >
                                    ✅ {achievement}
                                  </div>
                                )
                              )}
                            </div>
                          )}
                        {item.content.images &&
                          item.content.images.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {item.content.images.map((image, imgIndex) => (
                                <div
                                  key={imgIndex}
                                  className="relative w-full h-24 md:h-32 rounded-lg overflow-hidden shadow-lg"
                                >
                                  {/* Blurred background */}
                                  <div
                                    style={{
                                      backgroundImage: `url(${image.src})`,
                                    }}
                                    className="absolute inset-0 w-full h-full bg-cover bg-center filter blur-md scale-110"
                                  ></div>
                                  {/* Main image */}
                                  <img
                                    src={image.src}
                                    alt={image.alt}
                                    width={500} // Intrinsic width, layout controlled by CSS
                                    height={300} // Intrinsic height, layout controlled by CSS
                                    className="relative z-10 w-full h-full object-contain rounded-lg"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
