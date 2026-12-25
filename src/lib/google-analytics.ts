// Keep initialization in the first gtag config so the automatic page view
// gets the campaign without an extra event or a raw query string.
export const googleAnalyticsInit = `
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  gtag('js', new Date());
  {
    const config = {
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer.split(/[?#]/)[0]
    };
    if (location.pathname === '/' && window.navigator?.doNotTrack !== '1' &&
        !window.navigator?.globalPrivacyControl) {
      const params = new URLSearchParams(location.search);
      const single = (key) => {
        const values = params.getAll(key);
        return values.length === 1 ? values[0] : null;
      };
      const placement = single('utm_content');
      if (
        single('utm_source') === 'ecuadorapi.com' &&
        single('utm_medium') === 'display' &&
        single('utm_campaign') === 'cedulas_202612' &&
        (placement === 'banner' || placement === 'modal')
      ) {
        config.campaign_source = 'ecuadorapi.com';
        config.campaign_medium = 'display';
        config.campaign_name = 'cedulas_202612';
        config.campaign_content = placement;
      }
    }
    gtag('config', 'G-XZ3LY3G0C7', config);
  }
`;
