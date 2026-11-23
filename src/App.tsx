import StyleGuide from './pages/StyleGuide'

// shortcut: no router until there is more than one screen; add react-router then.
export default function App() {
  if (location.pathname === '/style') return <StyleGuide />
  return (
    <main className="grid min-h-svh place-items-center p-4">
      <a className="btn btn-primary" href="/style">Ver la guía de estilo</a>
    </main>
  )
}
