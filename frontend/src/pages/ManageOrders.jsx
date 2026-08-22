import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Chip, Box, Select, MenuItem, Paper,
} from "@mui/material";
import { ListAlt } from "@mui/icons-material";

const STATUSES = ["CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

const statusColors = {
  PLACED: "info", CONFIRMED: "primary", PREPARING: "warning",
  OUT_FOR_DELIVERY: "secondary", DELIVERED: "success", CANCELLED: "error",
};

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
    <Container sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>Incoming Orders</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Manage and update order statuses</Typography>

      {orders.length === 0 && (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <ListAlt sx={{ fontSize: 80, color: "text.secondary", opacity: 0.3 }} />
          <Typography variant="h6" color="text.secondary" sx={{ mt: 2 }}>
            No orders yet
          </Typography>
        </Box>
      )}

      {orders.map((order) => (
        <Card key={order.id} sx={{ mb: 2 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <Box>
                <Typography variant="h6">Order #{order.id.slice(0, 8)}</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {order.items.map((i) => `${i.itemName} x${i.quantity}`).join(", ")}
                </Typography>
                <Typography variant="h6" color="primary" sx={{ mt: 1 }}>
                  ${order.totalAmount.toFixed(2)}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, alignItems: "flex-end" }}>
                <Chip label={order.status.replace(/_/g, " ")}
                  color={statusColors[order.status] || "default"} />
                {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                  <Select size="small" value="" displayEmpty
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                    sx={{ minWidth: 160 }}>
                    <MenuItem value="" disabled>Update Status</MenuItem>
                    {STATUSES.filter((s) => STATUSES.indexOf(s) > STATUSES.indexOf(order.status) - 1)
                      .map((s) => (
                        <MenuItem key={s} value={s}>{s.replace(/_/g, " ")}</MenuItem>
                      ))}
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
