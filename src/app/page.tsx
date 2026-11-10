import { MarketingFilm } from "@/features/marketing/MarketingFilm";
import { PortalStoryPage } from "@/features/portal-story/Page";

/**
 * Single marketing home: GSAP portal opener, then the existing MarketingFilm continuum.
 * There is no separate `/portal` route.
 */
export default function HomePage() {
  return (
    <>
      <PortalStoryPage continuumId="marketing" />
      <div id="marketing">
        <MarketingFilm afterPortal />
      </div>
    </>
  );
}
