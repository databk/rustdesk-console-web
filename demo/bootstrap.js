const demoURL = new URL(location.href);
const language = demoURL.searchParams.get('lang');
if (language === 'zh' || language === 'en') {
  localStorage.setItem('umi_locale', language === 'zh' ? 'zh-CN' : 'en-US');
  demoURL.searchParams.delete('lang');
  history.replaceState(null, '', demoURL);
}
sessionStorage.setItem('rustdesk_access_token', 'demo-only');
