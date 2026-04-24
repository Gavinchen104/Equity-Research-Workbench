import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import Landing from '@/routes/Landing'
import Workbench from '@/routes/Workbench'

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/workbench" element={<Workbench />} />
      </Routes>
      <Toaster position="bottom-right" />
    </>
  )
}

export default App
