import { useState } from "react";
import { CookieConsent } from "@/components/CookieConsent";
import { LmsLoginDialog } from "@/components/LmsLoginDialog";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import { Portal } from "./app/Portal";
import { VIEW_ROUTES } from "./app/nav";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

function Router() {
  const [previewMode, setPreviewMode] = useState(false);

  return (
    <Switch>
      <Route path="/">
        {() => (
          <Portal
            previewMode={previewMode}
            onPreviewModeChange={setPreviewMode}
          />
        )}
      </Route>
      <Route path="/apresentacao">
        {() => (
          <Portal
            forceLanding
            previewMode={previewMode}
            onPreviewModeChange={setPreviewMode}
          />
        )}
      </Route>
      {Object.values(VIEW_ROUTES).map(path => (
        <Route key={path} path={path}>
          {() => (
            <Portal
              previewMode={previewMode}
              onPreviewModeChange={setPreviewMode}
            />
          )}
        </Route>
      ))}
      <Route path="/cursos/:courseId">
        {() => (
          <Portal
            previewMode={previewMode}
            onPreviewModeChange={setPreviewMode}
          />
        )}
      </Route>
      <Route path="/aulas/:moduleId">
        {() => (
          <Portal
            previewMode={previewMode}
            onPreviewModeChange={setPreviewMode}
          />
        )}
      </Route>
      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <LmsLoginDialog />
          <CookieConsent />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
