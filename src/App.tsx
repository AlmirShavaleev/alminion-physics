import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { FeedbackButton } from "@/components/FeedbackButton";
import { AppLayout } from "@/components/AppLayout";
import Index from "./pages/Index";
import LandingPage from "./pages/LandingPage";
import LessonPage from "./pages/LessonPage";
import SectionPage from "./pages/SectionPage";
import AdminPage from "./pages/AdminPage";
import AdminAnalyticsPage from "./pages/AdminAnalyticsPage";
import AdminHomeworkPage from "./pages/AdminHomeworkPage";
import AdminMaterialsPage from "./pages/AdminMaterialsPage";
import AdminLessonMaterialsPage from "./pages/AdminLessonMaterialsPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminFeedbackPage from "./pages/AdminFeedbackPage";
import AuthPage from "./pages/AuthPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import MaterialsPage from "./pages/MaterialsPage";
import Part1Page from "./pages/Part1Page";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Landing page — outside AppLayout */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Platform pages — inside AppLayout */}
            <Route element={<AppLayout />}>
              <Route path="/course" element={<Index />} />
              <Route path="/part1" element={<Part1Page />} />
              <Route path="/section/:number" element={<SectionPage />} />
              <Route path="/lesson/:id" element={<LessonPage />} />
              <Route path="/admin/lessons" element={<AdminPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/homework" element={<AdminHomeworkPage />} />
              <Route path="/admin/materials" element={<AdminMaterialsPage />} />
              <Route path="/admin/lesson-materials" element={<AdminLessonMaterialsPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/feedback" element={<AdminFeedbackPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/materials/:slug" element={<MaterialsPage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          <FeedbackButton />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
