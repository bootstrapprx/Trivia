import type { ReactNode } from "react";
import { LiquidGlass } from "quick-liquid/react";
import { useAppearance } from "@/contexts/AppearanceContext";

export function QuickLiquidSurface({
  children,
  className = "",
  dark = false,
  as: Surface = "div",
}: {
  children: ReactNode;
  className?: string;
  dark?: boolean;
  as?: "div" | "header" | "section";
}) {
  const { preferences } = useAppearance();
  const strength = preferences.intensity / 100;

  return (
    <Surface className={`quick-liquid-surface ${className}`}>
      {preferences.effect === "quick-liquid" && strength > 0 && (
        <LiquidGlass
          className="quick-liquid-optics"
          aria-hidden="true"
          config={{
            appearance: dark ? "dark" : "light",
            quality: "low",
            refractionStrength: strength * 6,
            chromaticAberration: 0,
            blur: strength * 5,
            edgeHighlight: strength * 0.32,
            specularStrength: strength * 0.12,
            hoverLighting: false,
            cursorTracking: false,
            parallax: false,
            dynamicLighting: false,
            noiseOpacity: 0,
            tintOpacity: 0,
            borderRadius: Surface === "header" ? 0 : 16,
            respectPreferences: true,
          }}
          animateIn={false}
        />
      )}
      <div className="ql-content">{children}</div>
    </Surface>
  );
}
