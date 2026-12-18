import { boot } from '../ui/shell.js'
import { OPERATOR } from '../config.js'

boot()
const el = document.querySelector('[data-operator]')
if (OPERATOR.name || OPERATOR.email) el.textContent = [OPERATOR.name, OPERATOR.email].filter(Boolean).join(', ')
