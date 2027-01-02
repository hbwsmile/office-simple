import './style.css'
import { startApp } from './app.ts'
import { applyDocumentLanguage, t } from './i18n.ts'

applyDocumentLanguage()
const root = document.querySelector<HTMLDivElement>('#app')
if (!root) throw new Error(t('error.missingRoot'))
startApp(root)
