import { chromeControlsHtml, bindChromeControls, loadAppInfo, t, type Lang } from './i18n.ts'

type AboutHost = {
  onBack: () => void
  onLang: (lang: Lang) => void
}

export async function renderAbout(root: HTMLElement, host: AboutHost): Promise<void> {
  const info = await loadAppInfo()
  root.innerHTML = `
    <div class="about-view">
      <header class="about-hero">
        <div>
          <p class="about-kicker">${t('about.title')}</p>
          <h1>${t('app.name')}</h1>
        </div>
        ${chromeControlsHtml()}
      </header>
      <dl class="about-meta">
        <div>
          <dt>${t('about.product')}</dt>
          <dd data-about-name></dd>
        </div>
        <div>
          <dt>${t('about.version')}</dt>
          <dd data-about-version></dd>
        </div>
      </dl>
      <button type="button" class="ghost" data-about-back>${t('about.back')}</button>
    </div>
  `
  root.querySelector('[data-about-name]')!.textContent = info.name
  root.querySelector('[data-about-version]')!.textContent = info.version
  root.querySelector('[data-about-back]')!.addEventListener('click', () => host.onBack())
  bindChromeControls(root, { onAbout: () => undefined, onLang: host.onLang })
}
