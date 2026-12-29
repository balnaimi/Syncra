import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { SiteI18nProvider, useSiteI18n } from './lib/i18n'
import { Changelog } from './sections/Changelog'
import { Download } from './sections/Download'
import { Engine } from './sections/Engine'
import { Faq } from './sections/Faq'
import { Features } from './sections/Features'
import { Hero } from './sections/Hero'
import { Showcase } from './sections/Showcase'
import { Stats } from './sections/Stats'

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="site-grid absolute inset-0" />
      <div className="orb top-[-28rem] left-[calc(50%-29rem)] h-[58rem] w-[58rem] bg-[radial-gradient(circle,rgba(109,93,252,0.38)_0%,transparent_65%)]" />
      <div className="orb top-[36rem] right-[-16rem] h-[38rem] w-[38rem] bg-[radial-gradient(circle,rgba(45,212,230,0.16)_0%,transparent_65%)] [animation-delay:-5s]" />
      <div className="orb top-[78rem] left-[-14rem] h-[34rem] w-[34rem] bg-[radial-gradient(circle,rgba(109,93,252,0.15)_0%,transparent_65%)] [animation-delay:-9s]" />
      <div className="absolute inset-x-0 top-0 h-[46rem] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(140,140,255,0.18),transparent_75%)]" />
    </div>
  )
}

function Site() {
  const { t } = useSiteI18n()
  return (
    <div className="relative isolate min-h-screen overflow-x-clip">
      <Backdrop />
      <a href="#main" className="skip-link">
        {t('nav.skip')}
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Stats />
        <Features />
        <Engine />
        <Showcase />
        <Download />
        <Changelog />
        <Faq />
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <SiteI18nProvider>
      <Site />
    </SiteI18nProvider>
  )
}
