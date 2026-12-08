import React, { useEffect, useState } from 'react';
import { AuthProvider, type PageRoute } from './context/AuthContext.tsx';
import { TopNav } from './components/TopNav.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { AIResearchPage } from './pages/AIResearchPage.tsx';
import { DiseasePredictionPage } from './pages/DiseasePredictionPage.tsx';
import { GlobalMonitoringPage } from './pages/GlobalMonitoringPage.tsx';
import { ResearchHubPage } from './pages/ResearchHubPage.tsx';
import { DoctorNetworkPage } from './pages/DoctorNetworkPage.tsx';
import { CaseStudiesPage } from './pages/CaseStudiesPage.tsx';
import { KnowledgeCenterPage } from './pages/KnowledgeCenterPage.tsx';
import { ConferencesPage } from './pages/ConferencesPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { useLenis } from './context/LenisContext.tsx';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'about',
  'ai-research',
  'prediction',
  'monitoring',
  'research-hub',
  'network',
  'cases',
  'knowledge',
  'conferences',
  'auth',
  'dashboard',
  'admin',
];

function getInitialRoute(): PageRoute {
  const hash = window.location.hash.replace('#', '') as PageRoute;
  return VALID_ROUTES.includes(hash) ? hash : 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(getInitialRoute);
  const { lenis } = useLenis();

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as PageRoute;
      if (VALID_ROUTES.includes(hash)) {
        setCurrentPage(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: PageRoute) => {
    setCurrentPage(page);
    if (window.location.hash !== `#${page}`) {
      window.location.hash = page;
    }
    // Scroll to top smoothly using Lenis
    if (lenis) {
      lenis.scrollTo(0, { immediate: false });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={navigate} />;
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'ai-research':
        return <AIResearchPage onNavigate={navigate} />;
      case 'prediction':
        return <DiseasePredictionPage />;
      case 'monitoring':
        return <GlobalMonitoringPage />;
      case 'research-hub':
        return <ResearchHubPage onNavigate={navigate} />;
      case 'network':
        return <DoctorNetworkPage onNavigate={navigate} />;
      case 'cases':
        return <CaseStudiesPage onNavigate={navigate} />;
      case 'knowledge':
        return <KnowledgeCenterPage />;
      case 'conferences':
        return <ConferencesPage onNavigate={navigate} />;
      case 'auth':
        return <AuthPage onNavigate={navigate} />;
      case 'dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case 'admin':
        return <AdminDashboardPage onNavigate={navigate} />;
      default:
        return <HomePage onNavigate={navigate} />;
    }
  };

  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900" data-lenis>
        <TopNav currentPage={currentPage} onNavigate={navigate} />
        <main className="flex-1">{renderPage()}</main>
        <Footer onNavigate={navigate} />
      </div>
    </AuthProvider>
  );
}
