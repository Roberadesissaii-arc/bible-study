// Home loads with the app; every other page is its own file, fetched when it is first opened (Shell shows a short
// skeleton meanwhile), so the first load stays small.
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Shell from "@/components/Shell";
import Home from "@/pages/Home";
const Reader = lazy(() => import("@/pages/Reader"));
const Studio = lazy(() => import("@/pages/Studio"));
const PlansIndex = lazy(() => import("@/pages/Plans").then((m) => ({ default: m.PlansIndex })));
const PlanDetail = lazy(() => import("@/pages/Plans").then((m) => ({ default: m.PlanDetail })));
const Notes = lazy(() => import("@/pages/Notes"));
const LibraryIndex = lazy(() => import("@/pages/Library").then((m) => ({ default: m.LibraryIndex })));
const GuidePage = lazy(() => import("@/pages/Library").then((m) => ({ default: m.GuidePage })));
const Atlas = lazy(() => import("@/pages/Atlas"));
const PersonPage = lazy(() => import("@/pages/People").then((m) => ({ default: m.PersonPage })));
const ScenePage = lazy(() => import("@/pages/Scenes").then((m) => ({ default: m.ScenePage })));
const FamilyPage = lazy(() => import("@/pages/Family").then((m) => ({ default: m.FamilyPage })));
const ToolPage = lazy(() => import("@/pages/Tools").then((m) => ({ default: m.ToolPage })));
const Practice = lazy(() => import("@/pages/Practice"));
const Play = lazy(() => import("@/pages/Huddle"));
const TvPage = lazy(() => import("@/pages/Huddle").then((m) => ({ default: m.TvPage })));
const Admin = lazy(() => import("@/pages/Admin"));
const Profile = lazy(() => import("@/pages/Profile"));
const Check = lazy(() => import("@/pages/Check"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Legal = lazy(() => import("@/pages/Legal"));

export default function App() {
  return (
    <Routes>
      {/* a TV showing a Huddle game: the whole screen, without the app's frame */}
      <Route path="tv" element={<Suspense fallback={null}><TvPage /></Suspense>} />
      <Route element={<Shell />}>
        <Route index element={<Home />} />
        <Route path="read" element={<Reader />} />
        <Route path="read/:book" element={<Reader />} />
        <Route path="read/:book/:chapter" element={<Reader />} />
        <Route path="read/:book/:chapter/:verses" element={<Reader />} />
        <Route path="plans" element={<PlansIndex />} />
        <Route path="plans/:planId" element={<PlanDetail />} />
        <Route path="studio" element={<Studio />} />
        <Route path="studio/:studyId" element={<Studio />} />
        <Route path="notes" element={<Notes />} />
        <Route path="library" element={<LibraryIndex />} />
        <Route path="library/people/:id" element={<PersonPage />} />
        <Route path="library/scenes/:id" element={<ScenePage />} />
        <Route path="library/family" element={<FamilyPage />} />
        <Route path="library/tools/:tool" element={<ToolPage />} />
        <Route path="library/:book" element={<GuidePage />} />
        <Route path="atlas" element={<Atlas />} />
        <Route path="practice" element={<Practice />} />
        <Route path="play" element={<Play />} />
        <Route path="play/:gameId" element={<Play />} />
        <Route path="admin" element={<Admin />} />
        <Route path="me" element={<Profile />} />
        <Route path="check" element={<Check />} />
        <Route path="privacy" element={<Legal doc="privacy" />} />
        <Route path="terms" element={<Legal doc="terms" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
