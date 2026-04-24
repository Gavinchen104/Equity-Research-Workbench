import Footer from '@/components/landing/Footer'
import Hero from '@/components/landing/Hero'
import LiveMoversWidget from '@/components/landing/LiveMoversWidget'
import Header from '@/components/shared/Header'

export default function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <Hero />
        <LiveMoversWidget />
      </main>
      <Footer />
    </div>
  )
}
