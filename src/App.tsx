import { useCallback, useEffect, useState } from 'react';
import Admin from './pages/Admin';
import Home from './pages/Home';

type Route = 'home' | 'admin';

function routeFromLocation(): Route {
  return window.location.pathname.replace(/\/+$/, '').endsWith('/admin') ? 'admin' : 'home';
}

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromLocation);

  useEffect(() => {
    const onPopState = () => {
      setRoute(routeFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: Route) => {
    const target = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== target) window.history.pushState({}, '', target);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (route === 'admin') return <Admin onNavigateHome={() => navigate('home')} />;
  return <Home onNavigateAdmin={() => navigate('admin')} />;
}
