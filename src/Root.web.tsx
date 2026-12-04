import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { crops, type Language } from './website/crops';
import './website/farm.css';

const Workspace = lazy(() => import('./website/Workspace'));
const languageKey = 'greentracker_site_language';
const categories = { all: ['All crops', 'എല്ലാ വിളകളും'], spice: ['Spices', 'സുഗന്ധവ്യഞ്ജനങ്ങൾ'], fruit: ['Fruits', 'പഴവർഗങ്ങൾ'], tree: ['Tree crops', 'വൃക്ഷവിളകൾ'] } as const;
type Category = keyof typeof categories;

function currentPage() {
  const page = window.location.hash.slice(1);
  return page === 'crops' || page === 'about' || page === 'dashboard' ? page : 'home';
}

export default function FarmWebsite() {
  const [page, setPage] = useState(currentPage);
  const [language, setLanguage] = useState<Language>(() => window.localStorage.getItem(languageKey) === 'ml' ? 'ml' : 'en');
  const [category, setCategory] = useState<Category>('all');
  const [search, setSearch] = useState('');
  const site = useRef<HTMLDivElement>(null);
  const ml = language === 'ml';
  const t = (en: string, malayalam: string) => ml ? malayalam : en;

  useEffect(() => {
    const navigate = () => setPage(currentPage());
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = page === 'home' ? 'GreenTracker | Kerala Crop Guide' : `GreenTracker | ${{ crops: 'Crop Guide', about: 'About', dashboard: 'Farm Dashboard' }[page]}`;
    window.localStorage.setItem(languageKey, language);
  }, [language, page]);

  useEffect(() => { site.current?.scrollTo(0, 0); }, [page]);

  const matchingCrops = crops.filter(crop =>
    (category === 'all' || crop.category === category) &&
    [...crop.en, ...crop.ml].some(value => value.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  );

  return (
    <div className="farm-site" ref={site}>
      <header className="farm-header">
        <div className="farm-wrap farm-top">
          <a className="farm-brand" href="#home"><span aria-hidden="true">✿</span> GreenTracker</a>
          <nav aria-label={t('Main navigation', 'പ്രധാന മെനു')}>
            <a href="#home" aria-current={page === 'home' ? 'page' : undefined}>{t('Home', 'മുഖപ്പ്')}</a>
            <a href="#crops" aria-current={page === 'crops' ? 'page' : undefined}>{t('Crop guide', 'വിളകൾ')}</a>
            <a href="#about" aria-current={page === 'about' ? 'page' : undefined}>{t('About', 'വിവരങ്ങൾ')}</a>
          </nav>
          <div className="farm-actions">
            <button type="button" onClick={() => setLanguage(ml ? 'en' : 'ml')} lang={ml ? 'en' : 'ml'}>{ml ? 'English' : 'മലയാളം'}</button>
            <a className="farm-button" href="#dashboard" aria-current={page === 'dashboard' ? 'page' : undefined}>{t('Farm dashboard', 'ഫാം ഡാഷ്ബോർഡ്')}</a>
          </div>
        </div>
      </header>

      {page === 'dashboard' ? (
        <Suspense fallback={<main className="farm-wrap farm-section" role="status">{t('Loading dashboard…', 'ഡാഷ്ബോർഡ് തുറക്കുന്നു…')}</main>}>
          <Workspace language={language} />
        </Suspense>
      ) : (
        <main>
          {page === 'home' && (
            <section className="farm-hero">
              <div className="farm-wrap">
                <p className="farm-kicker">{t('A guide to Kerala’s crops', 'കേരളത്തിലെ വിളകൾക്കൊരു വഴികാട്ടി')}</p>
                <h1>{t('Explore the crops of Kerala', 'കേരളത്തിലെ വിളകളെ അറിയാം')}</h1>
                <p>{t('From shade-grown cardamom to coconut palms, learn what each crop needs to grow and how its harvest is used.', 'തണലിൽ വളരുന്ന ഏലം മുതൽ തെങ്ങ് വരെ, ഓരോ വിളയും എങ്ങനെ വളരുന്നുവെന്നും വിളവ് എങ്ങനെ ഉപയോഗിക്കുന്നുവെന്നും അറിയാം.')}</p>
                <a className="farm-button farm-primary" href="#crops">{t('Explore the crop guide', 'വിളകളെ പരിചയപ്പെടാം')} <span aria-hidden="true">↗</span></a>
              </div>
            </section>
          )}
          {page === 'about' ? (
            <section className="farm-wrap farm-section farm-about">
              <h1>{t('About GreenTracker', 'ഗ്രീൻട്രാക്കറിനെക്കുറിച്ച്')}</h1>
              <p>{t('GreenTracker brings a Kerala crop guide and a crop management workspace together. The guide covers growing conditions, harvests, and everyday uses in English and Malayalam.', 'കേരളത്തിലെ വിളകളെക്കുറിച്ചുള്ള വിവരങ്ങളും വിള പരിപാലനത്തിനുള്ള ഡാഷ്ബോർഡും ഗ്രീൻട്രാക്കറിൽ ലഭ്യമാണ്. വളർച്ച, വിളവെടുപ്പ്, ഉപയോഗം എന്നിവ മലയാളത്തിലും ഇംഗ്ലീഷിലും വായിക്കാം.')}</p>
              <p>{t('Crop reference:', 'വിളകളുടെ വിവരങ്ങൾക്ക്')} <a href="https://kau.in/book/package-practices-recommendations-crops">{t('Kerala Agricultural University', 'കേരള കാർഷിക സർവകലാശാല')}</a>.</p>
              <p>{t('Landscape photograph of Munnar by Kishor Kumar C K.', 'മൂന്നാറിന്റെ ചിത്രം: കിഷോർ കുമാർ സി കെ.')} <a href="https://unsplash.com/photos/a-lush-green-hillside-with-trees-and-mountains-in-the-background-iSN1nyBC_dc">Unsplash</a></p>
            </section>
          ) : (
            <section className="farm-wrap farm-section" aria-labelledby="farm-crops-heading">
              {page === 'crops'
                ? <h1 id="farm-crops-heading">{t('Crop guide', 'വിളകളുടെ വഴികാട്ടി')}</h1>
                : <h2 id="farm-crops-heading">{t('Meet the crops', 'വിളകളെ പരിചയപ്പെടാം')}</h2>}
              {page === 'crops' && (
                <div className="farm-filters">
                  <input aria-label={t('Search crops', 'വിളകൾ തിരയുക')} type="search" placeholder={t('Search crops…', 'വിളകൾ തിരയുക…')} value={search} onChange={event => setSearch(event.target.value)} />
                  <div className="farm-chips" aria-label={t('Crop categories', 'വിള വിഭാഗങ്ങൾ')}>
                    {(Object.keys(categories) as Category[]).map(key => (
                      <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{categories[key][ml ? 1 : 0]}</button>
                    ))}
                  </div>
                </div>
              )}
              <div className="farm-grid">
                {(page === 'home' ? crops.slice(0, 3) : matchingCrops).map(crop => {
                  const [name, description, conditions, harvest] = crop[language];
                  return (
                    <article className="farm-card" key={crop.id}>
                      <div className={`farm-card-art ${crop.tone}`} aria-hidden="true">{crop.icon}</div>
                      <div className="farm-card-copy">
                        <p className="farm-category">{categories[crop.category][ml ? 1 : 0]}</p>
                        <h3>{name}</h3>
                        <p>{description}</p>
                        <details>
                          <summary>{t('Growing and harvest', 'വളർച്ചയും വിളവെടുപ്പും')}</summary>
                          <p>{conditions}</p><p>{harvest}</p>
                        </details>
                      </div>
                    </article>
                  );
                })}
              </div>
              {page === 'crops' && matchingCrops.length === 0 && <p role="status">{t('No crops match your search.', 'തിരച്ചിലിന് അനുയോജ്യമായ വിളകളില്ല.')}</p>}
            </section>
          )}
        </main>
      )}
      {page !== 'dashboard' && <footer className="farm-footer"><div className="farm-wrap"><strong>GreenTracker</strong><a href="#crops">{t('Crop guide', 'വിളകൾ')}</a><a href="#about">{t('About', 'വിവരങ്ങൾ')}</a></div></footer>}
    </div>
  );
}
