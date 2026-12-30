import { Routes, Route, Outlet } from "react-router-dom";
import { SettingsProvider } from "./context/SettingsContext";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AdminLayout from "./components/AdminLayout";
import GuideLayout from "./components/GuideLayout";

import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Checkout from "./pages/Checkout";
import Guides, { GuideDetails } from "./pages/Guides";
import Tours, { TourDetails } from "./pages/Tours";
import Trips from "./pages/Trips";
import Register from "./pages/Register";

import Overview from "./pages/admin/Overview";
import ManageTrips from "./pages/admin/ManageTrips";

import AuthLayout from "./components/AuthLayout";

import {
  GuideApprovals,
  ManageCategories,
} from "./pages/admin/AdminOperations";
import GuideOverview from "./pages/guide/GuideOverview";
import GuideProfile from "./pages/guide/GuideProfile";

import Explore from "./pages/Explore";
import DestinationDetails from "./pages/DestinationDetails";

function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/checkout/:tripId" element={<Checkout />} />
          <Route path="/guides" element={<Guides />} />
          <Route path="/guides/:guideId" element={<GuideDetails />} />

          <Route path="/tours" element={<Tours />} />
          <Route path="/tours/:tourId" element={<TourDetails />} />
          <Route path="/trips" element={<Trips />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route path="/guide" element={<GuideLayout />}>
          <Route index element={<GuideOverview />} />
          <Route path="profile" element={<GuideProfile />} />
        </Route>

        <Route path="/explore" element={<Explore />} />
        <Route
          path="/explore/:destinationId"
          element={<DestinationDetails />}
        />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="trips" element={<ManageTrips />} />
          <Route path="categories" element={<ManageCategories />} />
          <Route path="guides" element={<GuideApprovals />} />
          <Route path="*" element={<p>Coming soon</p>} />
        </Route>
      </Routes>
    </SettingsProvider>
  );
}
