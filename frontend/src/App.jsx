import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Deployments from './pages/Deployments';
import Contractors from './pages/Contractors';
import Infrastructure from './pages/Infrastructure';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/deployments" element={<Deployments />} />
        <Route path="/contractors" element={<Contractors />} />
        <Route path="/infrastructure" element={<Infrastructure />} />
      </Route>
    </Routes>
  );
}
