import type { Category } from '../components/Package'

/** `name`, `singular` and `examples` are shown to the user, so they stay in Spanish. */
export const CATEGORIES: { id: Category; name: string; singular: string; examples: string[] }[] = [
  { id: 'jam', name: 'Mermeladas', singular: 'Mermelada', examples: ['Frutilla', 'Durazno', 'Ciruela'] },
  { id: 'dried_fruit', name: 'Fruta deshidratada', singular: 'Fruta deshidratada', examples: ['Manzana', 'Plátano', 'Kiwi'] },
  { id: 'fruit_leather', name: 'Cueros de fruta', singular: 'Cuero', examples: ['Mango', 'Mora', 'Piña'] },
  { id: 'fruit_pulp', name: 'Pulpa de fruta', singular: 'Pulpa', examples: ['Maracuyá', 'Tuna', 'Frutilla'] },
  { id: 'honey', name: 'Miel', singular: 'Miel', examples: ['Miel', 'Higo', 'Papaya'] },
]

/** CSS token suffix per category: `--color-cat-<token>`. */
export const catToken = (c: Category) => c.replace('_', '-')

/** Fruit colors for the picker (design/DESIGN.md §2). `light`: text on top goes in navy. */
export const FRUITS: { name: string; hex: string; light: boolean }[] = [
  { name: 'Frutilla', hex: '#C8234A', light: false },
  { name: 'Durazno', hex: '#F4B26B', light: true },
  { name: 'Durazno macerado', hex: '#DE8F45', light: true },
  { name: 'Ciruela', hex: '#5A2340', light: false },
  { name: 'Piña', hex: '#F4D03F', light: true },
  { name: 'Papaya', hex: '#E9A72C', light: true },
  { name: 'Locoto', hex: '#7A1F1A', light: false },
  { name: 'Mora', hex: '#3B1F4A', light: false },
  { name: 'Higo', hex: '#3A1420', light: false },
  { name: 'Tuna', hex: '#E86A2C', light: true },
  { name: 'Maracuyá', hex: '#F2C230', light: true },
  { name: 'Mango', hex: '#F8B81E', light: true },
  { name: 'Kiwi', hex: '#8DB33A', light: true },
  { name: 'Pera', hex: '#D6D25A', light: true },
  { name: 'Plátano', hex: '#F5DC6A', light: true },
  { name: 'Manzana', hex: '#E0B356', light: true },
  { name: 'Miel', hex: '#C9A15A', light: true },
]

export const colorOf = (name: string) => FRUITS.find((f) => f.name === name)!.hex

export type Sweetener = 'brown_sugar' | 'white_sugar' | 'stevia' | 'none'
/** `label` is the button text; `phrase` goes inside sentences ("Frutilla con estevia"). */
export const SWEETENERS: { id: Sweetener; label: string; phrase: string }[] = [
  { id: 'brown_sugar', label: 'Azúcar morena', phrase: 'con azúcar morena' },
  { id: 'white_sugar', label: 'Azúcar blanca', phrase: 'con azúcar blanca' },
  { id: 'stevia', label: 'Con estevia', phrase: 'con estevia' },
  { id: 'none', label: 'Sin endulzante', phrase: 'sin endulzante' },
]
export const defaultSweetener = (c: Category): Sweetener => (c === 'jam' ? 'brown_sugar' : 'none')
