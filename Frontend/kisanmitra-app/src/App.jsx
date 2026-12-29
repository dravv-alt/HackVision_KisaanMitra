import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import FarmManagement from './pages/FarmManagement';
import PlanningStage from './pages/PlanningStage';
import FarmingStage from './pages/FarmingStage';
import PostHarvestStage from './pages/PostHarvestStage';
import CollaborativeFarming from './pages/CollaborativeFarming';
import CollaborativeCreatePool from './pages/CollaborativeCreatePool';
import Inventory from './pages/Inventory';
import GovernmentSchemes from './pages/GovernmentSchemes';

import Finance from './pages/Finance';

import ActiveCrops from './pages/ActiveCrops';
import PriorityAlerts from './pages/PriorityAlerts';
import FarmingCalendarPage from './pages/FarmingCalendarPage';
import DesignPrototype from './pages/DesignPrototype';

// Onboarding Pages
import Landing from './pages/Onboarding/Landing';
import Login from './pages/Onboarding/Login';
import LanguageSelection from './pages/Onboarding/LanguageSelection';
import LocationSetup from './pages/Onboarding/LocationSetup';
import SoilTypeSelection from './pages/Onboarding/SoilTypeSelection';
import FarmSizeInput from './pages/Onboarding/FarmSizeInput';
import CropSelection from './pages/Onboarding/CropSelection';
import OnboardingSummary from './pages/Onboarding/OnboardingSummary';

// Context
import { OnboardingProvider } from './context/OnboardingContext';
import { LanguageProvider } from './context/LanguageContext';
import OnboardingGuard from './components/OnboardingGuard';

// Unused legacy Placeholder removed

function App() {
  return (
    <LanguageProvider>
      <OnboardingProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              borderRadius: '14px',
              background: '#241c15',
              color: '#f3ece0',
              border: '1px solid rgba(245, 183, 38, 0.28)',
              fontFamily: "'Bricolage Grotesque', 'Mukta', sans-serif",
            },
          }}
          richColors
        />
        <BrowserRouter>
          <Routes>
            {/* Standalone Design Direction Comparison Lab (No Legacy Shell) */}
            <Route path="/prototype" element={<DesignPrototype />} />

            {/* Public & Onboarding Routes (No Layout) */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />

            <Route path="/onboarding/language" element={<OnboardingGuard><LanguageSelection /></OnboardingGuard>} />
            <Route path="/onboarding/location" element={<OnboardingGuard><LocationSetup /></OnboardingGuard>} />
            <Route path="/onboarding/soil" element={<OnboardingGuard><SoilTypeSelection /></OnboardingGuard>} />
            <Route path="/onboarding/size" element={<OnboardingGuard><FarmSizeInput /></OnboardingGuard>} />
            <Route path="/onboarding/crops" element={<OnboardingGuard><CropSelection /></OnboardingGuard>} />
            <Route path="/onboarding/summary" element={<OnboardingGuard><OnboardingSummary /></OnboardingGuard>} />

            {/* Protected App Routes (With Layout) */}
            <Route path="/" element={<Layout />}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="active-crops" element={<ActiveCrops />} />
              <Route path="alerts" element={<PriorityAlerts />} />
              <Route path="farm-management" element={<FarmManagement />} />
              <Route path="farm-management/planning" element={<PlanningStage />} />
              <Route path="farm-management/farming" element={<FarmingStage />} />
              <Route path="farm-management/post-harvest" element={<PostHarvestStage />} />
              <Route path="collaborative" element={<CollaborativeFarming />} />
              <Route path="collaborative/create-pool" element={<CollaborativeCreatePool />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="finance" element={<Finance />} />
              <Route path="schemes" element={<GovernmentSchemes />} />
              <Route path="farm-management/calendar" element={<FarmingCalendarPage />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </OnboardingProvider>
    </LanguageProvider>
  );
}

export default App;
