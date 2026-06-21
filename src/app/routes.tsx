import { createBrowserRouter } from "react-router-dom";
import { Splash } from "./pages/Splash";
import { Onboarding } from "./pages/Onboarding";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { HomeEnhanced } from "./pages/HomeEnhanced";
import { CarDetailEnhanced } from "./pages/CarDetailEnhanced";
import { Checkout } from "./pages/Checkout";
import { CheckoutSuccess } from "./pages/CheckoutSuccess";
import { Payment } from "./pages/Payment";
import { PaymentSuccess } from "./pages/PaymentSuccess";
import { MapTracking } from "./pages/MapTracking";
import { Profile } from "./pages/Profile";
import { BookingManagement } from "./pages/BookingManagement";
import { ForgotPassword } from "./pages/ForgotPassword";
import { Notifications } from "./pages/Notifications";
import { MainLayout } from "./components/MainLayout";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Splash,
  },
  {
    path: "/onboarding",
    Component: Onboarding,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/forgot-password",
    Component: ForgotPassword,
  },
  {
    path: "/signup",
    Component: Signup,
  },
  {
    path: "/checkout/:id",
    Component: Checkout,
  },
  {
    path: "/payment",
    Component: Payment,
  },
  {
    path: "/payment-success",
    Component: PaymentSuccess,
  },
  {
    path: "/checkout-success",
    Component: CheckoutSuccess,
  },
  {
    path: "/map-tracking",
    Component: MapTracking,
  },
  {
    path: "/notifications",
    Component: Notifications,
  },
  {
    path: "/car/:id",
    Component: CarDetailEnhanced,
  },
  {
    path: "/home",
    Component: MainLayout,
    children: [
      { index: true, Component: HomeEnhanced },
      { path: "bookings", Component: BookingManagement },
      { path: "profile", Component: Profile },
    ],
  },
]);
