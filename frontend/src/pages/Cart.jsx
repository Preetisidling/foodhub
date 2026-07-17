import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Button, Box,
  IconButton, Divider,
} from "@mui/material";
import { Delete } from "@mui/icons-material";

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
      <Container sx={{ mt: 3, textAlign: "center" }}>
        <Typography variant="h5">Your cart is empty</Typography>
        <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate("/restaurants")}>
          Browse Restaurants
        </Button>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Your Cart</Typography>
      {cart.items.map((item) => (
        <Card key={item.itemId} sx={{ mb: 1 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box>
              <Typography variant="h6">{item.itemName}</Typography>
              <Typography color="text.secondary">
                {item.restaurantName} | Qty: {item.quantity}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="h6">${(item.price * item.quantity).toFixed(2)}</Typography>
              <IconButton onClick={() => removeItem(item.itemId)} color="error">
                <Delete />
              </IconButton>
            </Box>
          </CardContent>
        </Card>
      ))}
      <Divider sx={{ my: 2 }} />
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h5">Total: ${cart.totalAmount.toFixed(2)}</Typography>
        <Button variant="contained" size="large" onClick={handlePlaceOrder}>
          Place Order
        </Button>
      </Box>
    </Container>
  );
}
