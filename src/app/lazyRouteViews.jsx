import { lazy } from "react";

/** Leniste widoki sekcji — osobna paczka, żeby nie rozpychać głównego importu. */
export const RankingsView = lazy(() => import("../views/RankingsView.jsx"));
export const CommunityView = lazy(() => import("../views/CommunityView.jsx"));
export const RecipeBattlesView = lazy(() => import("../views/RecipeBattlesView.jsx"));
export const AdminView = lazy(() => import("../views/AdminView.jsx"));
