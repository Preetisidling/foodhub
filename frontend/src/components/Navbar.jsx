import { AppBar, Toolbar, Typography, Button, Badge, IconButton, Box } from "@mui/material";
import { ShoppingCart, Restaurant } from "@mui/icons-material";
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
    <AppBar position="sticky" sx={{
      background: "linear-gradient(135deg, #FF6B35 0%, #E55A2B 100%)",
    }}>
      <Toolbar sx={{ py: 0.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexGrow: 1, cursor: "pointer" }}
          onClick={() => navigate(user?.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants")}>
          <Restaurant sx={{ fontSize: 28 }} />
          <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: "-0.5px" }}>
            FoodHub
          </Typography>
        </Box>
        {user && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            {user.role === "CUSTOMER" && (
              <>
                <Button color="inherit" onClick={() => navigate("/orders")}
                  sx={{ borderRadius: 2, "&:hover": { bgcolor: "rgba(255,255,255,0.15)" } }}>
                  Orders
                </Button>
                <IconButton color="inherit" onClick={() => navigate("/cart")}
                  sx={{ "&:hover": { bgcolor: "rgba(255,255,255,0.15)" } }}>
                  <Badge badgeContent={cart.items.length} color="error">
                    <ShoppingCart />
                  </Badge>
                </IconButton>
              </>
            )}
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>
              {user.name}
            </Typography>
            <Button color="inherit" variant="outlined" size="small" onClick={handleLogout}
              sx={{ borderColor: "rgba(255,255,255,0.5)", "&:hover": { borderColor: "#fff", bgcolor: "rgba(255,255,255,0.1)" } }}>
              Logout
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}
