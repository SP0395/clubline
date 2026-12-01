/**
 * Injects the customer's own tracking tags into published pages.
 * IDs are validated before rendering so a bad value can never break a page.
 */
export function SiteIntegrations({
  analytics,
  integrations,
}: {
  analytics: { provider: string; id: string };
  integrations: { metaPixel: string; searchConsole: string };
}) {
  const ga = analytics.provider === "ga4" ? analytics.id.trim() : "";
  const plausible = analytics.provider === "plausible" ? analytics.id.trim() : "";
  const pixel = integrations.metaPixel.replace(/\D/g, "");
  const gaValid = /^G-[A-Z0-9]{4,20}$/i.test(ga);
  const plausibleValid = /^[a-z0-9.-]{3,120}$/i.test(plausible);
  const pixelValid = pixel.length >= 10 && pixel.length <= 20;

  return (
    <>
      {gaValid ? (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`,
            }}
          />
        </>
      ) : null}
      {plausibleValid ? <script defer data-domain={plausible} src="https://plausible.io/js/script.js" /> : null}
      {pixelValid ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`,
          }}
        />
      ) : null}
    </>
  );
}
