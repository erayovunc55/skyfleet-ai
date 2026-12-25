import { useEffect, useState } from "react";

import DriverHomePage from "./pages/DriverHomePage";
import DriverLoginPage from "./pages/DriverLoginPage";
import DriverPasswordResetPage from "./pages/DriverPasswordResetPage";
import DriverAccountDeletionPage from "./pages/DriverAccountDeletionPage";
import DriverApplicationPage from "./pages/DriverApplicationPage";

import {
  getStoredDriver,
  logoutDriver,
} from "./services/authService";

import {
  LanguageProvider,
  LanguageSwitcher,
} from "./i18n";

import "./styles/driver-app.css";
import "./styles/driver-transfer-tabs.css";

function hasPasswordResetLink() {
  const params = new URLSearchParams(
    window.location.search,
  );

  return Boolean(
    params.get("reset_token") &&
      params.get("driver"),
  );
}

export default function App() {
  const [user, setUser] = useState(
    getStoredDriver(),
  );

  const [resetMode, setResetMode] =
    useState(hasPasswordResetLink());
  const [applicationMode, setApplicationMode] = useState(false);
  const [deletionApplication, setDeletionApplication] = useState(null);

  useEffect(() => {
    function handleUnauthenticated() {
      setUser(null);
    }

    window.addEventListener(
      "skyfleet-driver:unauthenticated",
      handleUnauthenticated,
    );

    return () => {
      window.removeEventListener(
        "skyfleet-driver:unauthenticated",
        handleUnauthenticated,
      );
    };
  }, []);

  async function handleLogout() {
    await logoutDriver();
    setUser(null);
  }

  function handleResetCompleted() {
    window.history.replaceState(
      {},
      "",
      window.location.pathname,
    );

    setResetMode(false);
    setUser(null);
  }

  return (
    <LanguageProvider>
      <LanguageSwitcher />

      {deletionApplication && !user ? (
        <main className="driver-login-page"><DriverAccountDeletionPage applicant applicationId={deletionApplication.id} onBack={() => setDeletionApplication(null)} /></main>
      ) : applicationMode && !user ? (
        <DriverApplicationPage onBack={() => setApplicationMode(false)} onDeleteApplication={(id) => setDeletionApplication({ id })} />
      ) : resetMode ? (
        <DriverPasswordResetPage
          onCompleted={handleResetCompleted}
        />
      ) : !user ? (
        <DriverLoginPage
          onLogin={setUser}
          onApply={() => setApplicationMode(true)}
          onDeleteApplication={() => setDeletionApplication({})}
        />
      ) : (
        <DriverHomePage
          user={user}
          onLogout={handleLogout}
        />
      )}
    </LanguageProvider>
  );
}
