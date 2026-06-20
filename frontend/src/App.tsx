import { Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { MangaDetail } from './pages/MangaDetail';
import { ReaderPage } from './pages/ReaderPage';
import { WatchPage } from './pages/WatchPage';

function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/manga" element={<MangaDetail />} />
          <Route path="/read" element={<ReaderPage />} />
          <Route path="/watch" element={<WatchPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
