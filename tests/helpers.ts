import { expect, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../src/lib/database.types'

/** Every product a test creates starts with this, so cleanup can't touch real products. */
export const PREFIX = 'E2E '

const env = (k: string) => {
  const v = process.env[k]
  if (!v) throw new Error(`Missing ${k} in .env.local`)
  return v
}

/** Supabase client signed in as the test user, for setup, checks and cleanup. */
export async function db() {
  const client = createClient<Database>(env('VITE_SUPABASE_URL'), env('VITE_SUPABASE_ANON_KEY'), { auth: { persistSession: false } })
  const { error } = await client.auth.signInWithPassword({ email: env('TEST_USER_EMAIL'), password: env('TEST_USER_PASSWORD') })
  if (error) throw error
  return client
}

/** Hard-deletes every test product (sizes go with them by cascade). */
export async function cleanup() {
  const client = await db()
  const { error } = await client.from('products').delete().like('name', `${PREFIX}%`)
  if (error) throw error
  await client.auth.signOut()
}

export async function login(page: Page) {
  await page.goto('/login')
  await page.locator('input[type=email]').fill(env('TEST_USER_EMAIL'))
  await page.locator('input[type=password]').fill(env('TEST_USER_PASSWORD'))
  await page.locator('button[type=submit]').click()
  await expect(page).toHaveURL('/')
}

type Seed = { name: string; category: string; sweetener?: string; variants: { quantity: number; unit: string; price_bs: number; stock: number }[] }

export async function seed({ name, category, sweetener = 'none', variants }: Seed) {
  const client = await db()
  const { data, error } = await client.from('products').insert({ name, category_id: category, sweetener, color: '#C8234A' }).select('id').single()
  if (error) throw error
  const { error: e } = await client.from('variants').insert(variants.map((v, i) => ({ ...v, product_id: data.id, sort_order: i })))
  if (e) throw e
  return data.id
}

/** Products with this exact name and their sizes, straight from the database. */
export async function inDb(name: string) {
  const client = await db()
  const { data, error } = await client.from('products').select('id, active, variants(quantity, unit, price_bs, stock)').eq('name', name)
  if (error) throw error
  return data
}

/** Fills the new-product form up to the sizes (one size). */
export async function fillNewProduct(page: Page, name: string, category = 'fruit_leather') {
  await page.goto(`/products/new?category=${category}`)
  await page.locator('#name').fill(name)
  await page.getByRole('radio', { name: 'Frutilla', exact: true }).click()
  const first = page.locator('fieldset').first()
  await first.getByLabel('Otra cantidad').fill('5')
  await first.getByLabel('Precio (Bs)').fill('10')
}
