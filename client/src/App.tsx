import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/context/language-context";
import Header from "@/components/header";
import Dashboard from "@/pages/dashboard";
import PlaybookPage from "@/pages/playbook";
import RemindersPage from "@/pages/reminders";
import ResourcesPage from "@/pages/resources";
import ImageGalleryPage from "@/pages/image-gallery";
import DemoAnalysisPage from "@/pages/demo-analysis";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/playbook/:id" component={PlaybookPage} />
      <Route path="/reminders" component={RemindersPage} />
      <Route path="/resources" component={ResourcesPage} />
      <Route path="/images" component={ImageGalleryPage} />
      <Route path="/demo-analysis" component={DemoAnalysisPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <div className="min-h-screen bg-neutral-50">
            <Header />
            <main>
              <Router />
            </main>
          </div>
          <Toaster />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
