import { App as AntApp, ConfigProvider } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { Loader } from "./components/common/Loader";
import { ScrollToTop } from "./components/common/ScrollToTop";
import { AppRoutes } from "./routes/AppRoutes";
import { useLazyGetMeQuery } from "./services/authService";
import { store } from "./store";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { logout, setCurrentUser } from "./store/slices/authSlice";
import { getThemeConfig } from "./styles/theme";

function Bootstrapper() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.accessToken);
  const user = useAppSelector((state) => state.auth.user);
  const [loadMe] = useLazyGetMeQuery();
  const [showBootstrapLoader, setShowBootstrapLoader] = useState(false);
  const loaderTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!token || user) {
      setShowBootstrapLoader(false);
      return;
    }

    loaderTimerRef.current = window.setTimeout(() => {
      setShowBootstrapLoader(true);
      loaderTimerRef.current = null;
    }, 220);

    loadMe()
      .unwrap()
      .then((response) => dispatch(setCurrentUser(response.data)))
      .catch((error) => {
        const status = typeof error === "object" && error !== null && "status" in error ? error.status : undefined;
        if (status === 401 || status === 403) {
          dispatch(logout());
        }
      })
      .finally(() => {
        if (loaderTimerRef.current) {
          window.clearTimeout(loaderTimerRef.current);
          loaderTimerRef.current = null;
        }
        setShowBootstrapLoader(false);
      });

    return () => {
      if (loaderTimerRef.current) {
        window.clearTimeout(loaderTimerRef.current);
        loaderTimerRef.current = null;
      }
    };
  }, [dispatch, loadMe, token]);

  if (token && !user && showBootstrapLoader) {
    return <Loader compact message="Syncing your workspace..." />;
  }

  return <AppRoutes />;
}

function ThemeSync() {
  const themeMode = useAppSelector((state) => state.ui.theme);

  useEffect(() => {
    document.body.dataset.theme = themeMode;
    window.localStorage.setItem("ua_theme", themeMode);
  }, [themeMode]);

  return null;
}

function ThemedApp() {
  const themeMode = useAppSelector((state) => state.ui.theme);
  const isDark = themeMode === "dark";
  const dynamicTheme = useMemo(() => getThemeConfig(isDark), [isDark]);

  return (
    <ConfigProvider theme={dynamicTheme}>
      <AntApp>
        <ErrorBoundary>
          <BrowserRouter>
            <ScrollToTop />
            <ThemeSync />
            <Bootstrapper />
          </BrowserRouter>
        </ErrorBoundary>
      </AntApp>
    </ConfigProvider>
  );
}

function App() {
  return (
    <Provider store={store}>
      <ThemedApp />
    </Provider>
  );
}

export default App;
