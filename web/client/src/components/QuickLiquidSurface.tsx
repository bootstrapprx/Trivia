import type { ReactNode } from "react";
import { LiquidGlass } from "quick-liquid/react";

export function QuickLiquidSurface({
  children,
  className = "",
  dark = false,
  interactive = false,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  dark?: boolean;
  interactive?: boolean;
  as?: "div" | "header" | "section";
}) {
  return (
    <LiquidGlass
      as={as}
      className={`quick-liquid-surface ${className}`.trim()}
      config={{
        material: "thin",
        appearance: dark ? "dark" : "light",
        quality: "low",
        refractionMode: "auto",
        refractionStrength: 14,
        chromaticAberration: 0.04,
        blur: 6,
        saturation: 1.08,
        tint: dark ? "24, 52, 48" : "255, 255, 255",
        tintOpacity: dark ? 0.14 : 0.24,
        bezelWidth: 18,
        thickness: 14,
        ior: 1.5,
        lightAngle: -35,
        edgeHighlight: 0.55,
        specularStrength: 0.16,
        hoverLighting: true,
        cursorTracking: false,
        parallax: false,
        inertia: true,
        dynamicLighting: true,
        elevation: 0.25,
        noiseOpacity: 0,
        noiseScale: 0,
        borderRadius: 16,
        respectPreferences: true,
      }}
      liquidPress={interactive ? { scale: 0.992, squish: 0.02 } : false}
      animateIn={false}
    >
      {children}
    </LiquidGlass>
  );
}
