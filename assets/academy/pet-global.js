import { seasonFor } from './seasonal-theme.js'
import { mountPet } from './pet.js'

const root = document.documentElement
try {
  const saved = localStorage.getItem('ts:season:v1')
  root.dataset.season = saved && saved !== 'auto' ? saved : seasonFor()
} catch {
  root.dataset.season = seasonFor()
}
try {
  if (localStorage.getItem('academy.pet') === 'off') root.dataset.pet = 'off'
  else root.dataset.pet = 'on'
} catch {
  root.dataset.pet = 'on'
}
mountPet()
