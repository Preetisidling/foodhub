import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Chip, Box, Select, MenuItem,
} from "@mui/material";

const STATUSES = ["CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export default function ManageOrders() {
  const { restaurantId } = useParams();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = () => {
    api.get("/api/orders").then((res) => {
      setOrders(res.data.filter((o) => o.restaurantId === restaurantId));
    });
  };

  const updateStatus = async (orderId, status) => {
    await api.patch(`/api/orders/${orderId}/status`, { status });
    fetchOrders();
  };

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Incoming Orders</Typography>
      {orders.length === 0 && <Typography>No orders yet.</Typography>}
      {orders.map((order) => (
        <Card key={order.id} sx={{ mb: 2 }}>
          <CardContent>
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Box>
                <Typography variant="h6">Order #{order.id.slice(0, 8)}</Typography>
                <Typography color="text.secondary">
                  {order.items.map((i) => `${i.itemName} x${i.quantity}`).join(", ")}
                </Typography>
                <Typography variant="h6">${order.totalAmount.toFixed(2)}</Typography>
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "end" }}>
                <Chip label={order.status} color="primary" />
                {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                  <Select size="small" value="" displayEmpty
                    onChange={(e) => updateStatus(order.id, e.target.value)}>
                    <MenuItem value="" disabled>Update Status</MenuItem>
                    {STATUSES.filter((s) => STATUSES.indexOf(s) > STATUSES.indexOf(order.status) - 1)
                      .map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </Select>
                )}
              </Box>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Container>
  );
}
