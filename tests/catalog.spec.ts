import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { cleanup, login, PREFIX, seed } from './helpers'

test.beforeAll(cleanup)
test.afterAll(cleanup)

test('the catalog builds a PDF named with today’s date', async ({ page }) => {
  await seed({ name: `${PREFIX}Catálogo`, category: 'jam', sweetener: 'stevia', variants: [{ quantity: 400, unit: 'g', price_bs: 30, stock: 3 }] })
  await login(page)
  await page.getByRole('link', { name: 'Catálogo' }).click()
  await expect(page.getByText(/^\d+ páginas?$/)).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('img', { name: 'Página 1 del catálogo' })).toBeVisible()

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar' }).click()])
  const d = new Date()
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  expect(download.suggestedFilename()).toBe(`La-Jutu-catalogo-${day}.pdf`)
  const file = readFileSync(await download.path())
  expect(file.subarray(0, 5).toString()).toBe('%PDF-')
})
