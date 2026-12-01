import type { ReactNode } from "react";
import { LiquidGlass } from "quick-liquid/react";
import { useAppearance } from "@/contexts/AppearanceContext";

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
  const { preferences } = useAppearance();
  const surfaceClassName =
    `${preferences.effect === "original" ? "" : "quick-liquid-surface"} ${className}`.trim();
  const Surface = as;

  if (preferences.effect !== "quick-liquid") {
    return <Surface className={surfaceClassName}>{children}</Surface>;
  }

  const strength = preferences.intensity / 100;
  return (
    <LiquidGlass
      as={as}
      className={surfaceClassName}
      config={{
        material: "thin",
        appearance: dark ? "dark" : "light",
        quality: "low",
        refractionMode: "auto",
        refractionStrength: strength * 16,
        chromaticAberration: strength * 0.035,
        blur: strength * 8,
        saturation: 1.04,
        tint: dark ? "24, 52, 48" : "255, 255, 255",
        tintOpacity: (dark ? 0.1 : 0.16) * strength,
        bezelWidth: 14,
        thickness: 10,
        ior: 1.5,
        lightAngle: -35,
        edgeHighlight: strength * 0.44,
        specularStrength: strength * 0.18,
        hoverLighting: preferences.motion && strength > 0.2,
        cursorTracking: preferences.motion && strength > 0.2,
        parallax: false,
        inertia: preferences.motion,
        dynamicLighting: preferences.motion && strength > 0.45,
        elevation: strength * 0.18,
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
