import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleRoute } from './components/RoleRoute';
import { AuthProvider } from './contexts/AuthContext';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { ClientsPage } from './pages/ClientsPage';
import { GroomingPage } from './pages/GroomingPage';
import { LoginPage } from './pages/LoginPage';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage';
import { PetsPage } from './pages/PetsPage';
import { VeterinariansPage } from './pages/VeterinariansPage';
import { WelcomePage } from './pages/WelcomePage';
import { MedicationsPage } from './pages/MedicationsPage';
import { GrpcPetsPage } from './pages/GrpcPetsPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/iniciar-sesion" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Layout />}>
              <Route index element={<WelcomePage />} />
              <Route path="tutores" element={<ClientsPage />} />
              <Route path="mascotas" element={<PetsPage />} />
              <Route path="grooming" element={<GroomingPage />} />
              <Route path="citas" element={<AppointmentsPage />} />
              <Route path="consulta-grpc" element={<GrpcPetsPage />} />
              <Route
                path="historial-clinico"
                element={
                  <ModulePlaceholderPage
                    title="Historial Clínico"
                    storyRef="Consultas médicas"
                    iconName="clipboard"
                  />
                }
              />
              <Route
                path="vacunacion"
                element={
                  <ModulePlaceholderPage
                    title="Vacunación"
                    storyRef="Registro de vacunas"
                    iconName="syringe"
                  />
                }
              />
              <Route element={<RoleRoute allowedRoles={['admin']} />}>
                <Route path="veterinarios" element={<VeterinariansPage />} />
                <Route path="inventario" element={<MedicationsPage/>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
