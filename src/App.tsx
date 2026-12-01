import { Navigate, Route, Routes } from "react-router-dom";
import Shell from "@/components/Shell";
import Home from "@/pages/Home";
import Reader from "@/pages/Reader";
import Studio from "@/pages/Studio";
import { PlanDetail, PlansIndex } from "@/pages/Plans";
import Notes from "@/pages/Notes";
import { GuidePage, LibraryIndex } from "@/pages/Library";
import Atlas from "@/pages/Atlas";
import { PersonPage } from "@/pages/People";
import { ScenePage } from "@/pages/Scenes";
import { FamilyPage } from "@/pages/Family";
import { ToolPage } from "@/pages/Tools";
import Practice from "@/pages/Practice";
import Play, { TvPage } from "@/pages/Huddle";
import Admin from "@/pages/Admin";
import Profile from "@/pages/Profile";

export default function App() {
  return (
    <Routes>
      {/* a TV showing a Huddle game: the whole screen, without the app's frame */}
      <Route path="tv" element={<TvPage />} />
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
