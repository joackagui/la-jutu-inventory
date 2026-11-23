import { Header } from '../components/Header'

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-16 text-center md:px-6">
        <p className="font-hand text-3xl font-bold text-cat-jam-ink -rotate-2">Aquí va a estar tu inventario</p>
      </main>
    </>
  )
}
