import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Restaurants from "./pages/Restaurants";
import RestaurantDetail from "./pages/RestaurantDetail";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Dashboard from "./pages/Dashboard";
import ManageMenu from "./pages/ManageMenu";
import ManageOrders from "./pages/ManageOrders";

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/restaurants" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><Restaurants /></ProtectedRoute>
            } />
            <Route path="/restaurants/:id" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><RestaurantDetail /></ProtectedRoute>
            } />
            <Route path="/cart" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><Cart /></ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><Orders /></ProtectedRoute>
            } />
            <Route path="/orders/:id" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><OrderDetail /></ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute allowedRoles={["RESTAURANT_OWNER"]}><Dashboard /></ProtectedRoute>
            } />
            <Route path="/manage-menu/:id" element={
              <ProtectedRoute allowedRoles={["RESTAURANT_OWNER"]}><ManageMenu /></ProtectedRoute>
            } />
            <Route path="/manage-orders/:restaurantId" element={
              <ProtectedRoute allowedRoles={["RESTAURANT_OWNER"]}><ManageOrders /></ProtectedRoute>
            } />
            <Route path="/" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
