import './style.css'
import { startApp } from './app.ts'

const root = document.querySelector<HTMLDivElement>('#app')
if (!root) throw new Error('找不到应用根节点')
startApp(root)
