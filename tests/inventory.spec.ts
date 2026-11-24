import { expect, test } from '@playwright/test'
import { cleanup, fillNewProduct, inDb, login, PREFIX, seed } from './helpers'

test.beforeAll(cleanup)
test.afterAll(cleanup)
test.beforeEach(async ({ page }) => login(page))

test('+ and − change the stock on screen and in the database', async ({ page }) => {
  const name = `${PREFIX}Stock`
  await seed({ name, category: 'dried_fruit', variants: [{ quantity: 100, unit: 'g', price_bs: 15, stock: 2 }] })
  await page.reload()
  const card = page.locator('article', { hasText: name })
  await card.getByRole('button', { name: /^Agregar uno/ }).click()
  await expect(card.getByLabel('Quedan 3')).toBeVisible()
  await card.getByRole('button', { name: /^Quitar uno/ }).click()
  await card.getByRole('button', { name: /^Quitar uno/ }).click()
  await expect(card.getByLabel('Quedan 1')).toBeVisible()
  await expect.poll(async () => (await inDb(name))[0].variants[0].stock).toBe(1)
})

test('create a product with two sizes, then edit one', async ({ page }) => {
  const name = `${PREFIX}Dos tamaños`
  await fillNewProduct(page, name)
  await page.getByRole('button', { name: '+ Agregar otro tamaño' }).click()
  const second = page.locator('fieldset').nth(1)
  await expect(second.getByLabel('Unidad')).toHaveValue('unidades')
  await second.getByLabel('Otra cantidad').fill('10')
  await second.getByLabel('Precio (Bs)').fill('18')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page).toHaveURL('/')
  await expect.poll(async () => (await inDb(name))[0]?.variants.length).toBe(2)

  await page.locator('article', { hasText: name }).getByRole('link', { name: 'Editar' }).click()
  // Saved sizes ask for the stock "now"; the price of the second one changes.
  await expect(page.locator('fieldset').first().getByText('¿Cuántos hay ahora?')).toBeVisible()
  await page.locator('fieldset').nth(1).getByLabel('Precio (Bs)').fill('20')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page).toHaveURL('/')
  await expect.poll(async () => (await inDb(name))[0]?.variants.map((v) => Number(v.price_bs)).sort((a, b) => a - b)).toEqual([10, 20])
})

test('a double tap on Guardar creates the product only once', async ({ page }) => {
  const name = `${PREFIX}Doble toque`
  await fillNewProduct(page, name)
  const save = page.locator('button[type=submit]')
  await save.click()
  await expect(save).toBeDisabled()
  await save.click({ force: true, timeout: 1000 }).catch(() => {})
  await expect(page).toHaveURL('/')
  await expect(page.getByText(/Ya existe/)).toHaveCount(0)
  const rows = await inDb(name)
  expect(rows).toHaveLength(1)
  expect(rows[0].variants).toHaveLength(1)
})

test('delete a product, then recover it from the new-product form', async ({ page }) => {
  const name = `${PREFIX}Recuperar`
  await seed({ name, category: 'fruit_leather', variants: [{ quantity: 5, unit: 'unidades', price_bs: 10, stock: 4 }] })
  await page.reload()
  await page.locator('article', { hasText: name }).getByRole('link', { name: 'Editar' }).click()
  await page.getByRole('button', { name: 'Borrar producto' }).click()
  await page.getByRole('button', { name: 'Sí, borrar' }).click()
  await expect(page).toHaveURL('/')
  await expect.poll(async () => (await inDb(name))[0].active).toBe(false)

  await fillNewProduct(page, name)
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText(`Ya tenías «${name}» guardado`)).toBeVisible()
  await page.getByRole('button', { name: 'Recuperar' }).click()
  await expect(page).toHaveURL(/recovered=1/)
  await expect(page.getByText('Revisa cuántos tienes ahora')).toBeVisible()
  await expect.poll(async () => (await inDb(name))[0].active).toBe(true)
  expect((await inDb(name))[0].variants).toHaveLength(1)
})
