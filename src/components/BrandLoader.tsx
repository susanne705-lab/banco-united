import { LogoMark } from "@/components/Logo";

/**
 * Écran de chargement de marque : logo au centre, nom en bas.
 * Affiché une fois par session ; disparaît automatiquement (CSS) même sans JavaScript.
 */
export default function BrandLoader() {
  return (
    <div className="bu-loader" role="status" aria-live="polite" aria-label="BANCO UNITED — chargement">
      <div className="bu-loader__glow bu-loader__glow--a" aria-hidden />
      <div className="bu-loader__glow bu-loader__glow--b" aria-hidden />
      <div className="bu-loader__center">
        <span className="bu-loader__ring" aria-hidden />
        <span className="bu-loader__mark">
          <LogoMark size={72} />
        </span>
      </div>
      <div className="bu-loader__bar" aria-hidden>
        <span />
      </div>
      <div className="bu-loader__brand">
        <div className="bu-loader__name">BANCO UNITED</div>
        <div className="bu-loader__tagline">Your Financial Future, United.</div>
      </div>
    </div>
  );
}
