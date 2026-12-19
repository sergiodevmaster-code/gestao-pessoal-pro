import logoHorizontal from "../assets/logo-horizontal.png";
import logoVertical from "../assets/logo-vertical.png";

export function BrandLogo({ variant = "horizontal" }: { variant?: "horizontal" | "vertical" }) {
  const isVertical = variant === "vertical";

  return (
    <div className={`brand-logo brand-logo--${variant}`}>
      <img
        src={isVertical ? logoVertical : logoHorizontal}
        alt="Gestão Pessoal PRO"
        className={isVertical ? "brand-img-vertical" : "brand-img-horizontal"}
      />
    </div>
  );
}
