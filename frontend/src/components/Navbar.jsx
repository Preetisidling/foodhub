import { AppBar, Toolbar, Typography, Button, Badge, IconButton, Box } from "@mui/material";
import { ShoppingCart } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <AppBar position="sticky">
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1, cursor: "pointer" }}
          onClick={() => navigate(user?.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants")}>
          FoodHub
        </Typography>
        {user && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {user.role === "CUSTOMER" && (
              <>
                <Button color="inherit" onClick={() => navigate("/orders")}>Orders</Button>
                <IconButton color="inherit" onClick={() => navigate("/cart")}>
                  <Badge badgeContent={cart.items.length} color="error">
                    <ShoppingCart />
                  </Badge>
                </IconButton>
              </>
            )}
            <Typography variant="body2">{user.name}</Typography>
            <Button color="inherit" onClick={handleLogout}>Logout</Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}
