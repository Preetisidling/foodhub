import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Button, Box,
  IconButton, Divider, Paper,
} from "@mui/material";
import { Delete, ShoppingCart, ArrowForward } from "@mui/icons-material";

export default function Cart() {
  const { cart, fetchCart, removeItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const handlePlaceOrder = async () => {
    await api.post("/api/orders");
    await fetchCart();
    navigate("/orders");
  };

  if (cart.items.length === 0) {
    return (
      <Container sx={{ mt: 8, textAlign: "center" }}>
        <ShoppingCart sx={{ fontSize: 80, color: "text.secondary", opacity: 0.3 }} />
        <Typography variant="h5" sx={{ mt: 2 }}>Your cart is empty</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Add items from your favorite restaurants
        </Typography>
        <Button variant="contained" sx={{ mt: 3 }} size="large"
          onClick={() => navigate("/restaurants")}>
          Browse Restaurants
        </Button>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 4, mb: 4 }} maxWidth="md">
      <Typography variant="h4" gutterBottom>Your Cart</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {cart.items.length} item{cart.items.length !== 1 ? "s" : ""} in your cart
      </Typography>

      {cart.items.map((item, index) => (
        <Card key={item.itemId} sx={{ mb: 2 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 2.5 }}>
            <Box>
              <Typography variant="h6" sx={{ fontSize: "1.1rem" }}>{item.itemName}</Typography>
              <Typography color="text.secondary" variant="body2">
                {item.restaurantName} &bull; Qty: {item.quantity}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Typography variant="h6" color="primary">
                ${(item.price * item.quantity).toFixed(2)}
              </Typography>
              <IconButton onClick={() => removeItem(item.itemId)}
                sx={{ color: "error.main", "&:hover": { bgcolor: "#FFEBEE" } }}>
                <Delete />
              </IconButton>
            </Box>
          </CardContent>
        </Card>
      ))}

      <Paper sx={{ p: 3, mt: 3, display: "flex", justifyContent: "space-between", alignItems: "center" }}
        elevation={0} variant="outlined">
        <Box>
          <Typography color="text.secondary">Total Amount</Typography>
          <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
            ${cart.totalAmount.toFixed(2)}
          </Typography>
        </Box>
        <Button variant="contained" size="large" endIcon={<ArrowForward />}
          onClick={handlePlaceOrder} sx={{ py: 1.5, px: 4 }}>
          Place Order
        </Button>
      </Paper>
    </Container>
  );
}
