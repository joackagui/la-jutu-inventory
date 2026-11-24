import { cleanup } from './helpers'

// Safety net: removes test products even if a test failed halfway.
export default async function teardown() {
  await cleanup()
}
