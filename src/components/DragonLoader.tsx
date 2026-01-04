"use client";

import { DotLottieReact } from "@lottiefiles/dotlottie-react";

interface DragonLoaderProps {
  size?: "sm" | "md" | "lg";
  text?: string;
}

const overlayParticles = Array.from({ length: 20 }, () => ({
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  duration: `${3 + Math.random() * 4}s`,
  delay: `${Math.random() * 2}s`,
}));

export default function DragonLoader({ size = "md", text }: DragonLoaderProps) {
  const sizeConfig = {
    sm: { container: "w-28 h-28", text: "text-xs", gap: "gap-2" },
    md: { container: "w-44 h-44", text: "text-sm", gap: "gap-3" },
    lg: { container: "w-64 h-64", text: "text-base", gap: "gap-4" },
  };

  return (
    <div className={`flex flex-col items-center justify-center ${sizeConfig[size].gap}`}>
      <div className={`${sizeConfig[size].container} relative`}>
        {/* Animated glow effect behind the dragon */}
        <div className="absolute inset-0 scale-150">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 via-orange-500/30 to-red-500/20 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute inset-0 bg-gradient-to-t from-orange-500/20 to-transparent rounded-full blur-2xl"
            style={{ animation: "fireGlow 1.5s ease-in-out infinite alternate" }}
          />
        </div>

        {/* Dragon Lottie Animation - Flying Dragon breathing fire */}
        <DotLottieReact
          src="https://lottie.host/4be08e92-cb67-4276-bf87-6cf034192c98/B4494mOKQh.lottie"
          loop
          autoplay
          style={{ width: "100%", height: "100%", position: "relative", zIndex: 10 }}
        />
      </div>

      {text && (
        <div className="flex flex-col items-center gap-2 relative z-10">
          <p className={`${sizeConfig[size].text} text-white/90 font-medium tracking-wider uppercase`}>
            {text}
          </p>
          {/* Animated loading bar */}
          <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 rounded-full"
              style={{
                animation: "loadingBar 1.5s ease-in-out infinite",
                backgroundSize: "200% 100%"
              }}
            />
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fireGlow {
          from {
            opacity: 0.3;
            transform: scale(1);
          }
          to {
            opacity: 0.6;
            transform: scale(1.1);
          }
        }

        @keyframes loadingBar {
          0% {
            transform: translateX(-100%);
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            transform: translateX(100%);
            background-position: 0% 50%;
          }
        }
      `}</style>
    </div>
  );
}

// Full page loading overlay with dragon
export function DragonLoaderOverlay({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0f0d]">
      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden">
        {overlayParticles.map((particle, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-emerald-500/30 rounded-full"
            style={{
              left: particle.left,
              top: particle.top,
              animation: `float ${particle.duration} ease-in-out infinite`,
              animationDelay: particle.delay,
            }}
          />
        ))}
      </div>
      <DragonLoader size="lg" text={text} />

      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0) scale(1);
            opacity: 0.3;
          }
          50% {
            transform: translateY(-20px) scale(1.5);
            opacity: 0.8;
          }
        }
      `}</style>
    </div>
  );
}

// Inline mini loader for buttons
export function DragonLoaderInline() {
  return (
    <div className="inline-flex items-center gap-2">
      <div className="w-5 h-5 relative">
        <div
          className="absolute inset-0 rounded-full border-2 border-emerald-500/30 border-t-emerald-500"
          style={{ animation: "spin 0.8s linear infinite" }}
        />
      </div>
      <style jsx>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
