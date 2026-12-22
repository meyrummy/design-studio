// Маршруты: публичный сайт и (отдельным куском кода) панель управления
import { lazy, Suspense, useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Works from './pages/Works.jsx';
import Project from './pages/Project.jsx';
import Services from './pages/Services.jsx';
import About from './pages/About.jsx';
import Contacts from './pages/Contacts.jsx';
import NotFound from './pages/NotFound.jsx';

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

function SiteLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a className="skip-link" href="#main">К содержимому</a>
      <Header />
      {/* key перезапускает анимацию появления при смене страницы */}
      <main id="main" key={pathname} className="page" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<p className="container">Загрузка…</p>}><AdminApp /></Suspense>} />
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="works" element={<Works />} />
        <Route path="works/:slug" element={<Project />} />
        <Route path="services" element={<Services />} />
        <Route path="about" element={<About />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
