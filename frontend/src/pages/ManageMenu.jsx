import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, TextField, Button, Box, Card, CardContent,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
} from "@mui/material";
import { Add } from "@mui/icons-material";

export default function ManageMenu() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [itemDialog, setItemDialog] = useState({ open: false, category: "" });
  const [newCategory, setNewCategory] = useState("");
  const [newItem, setNewItem] = useState({ name: "", description: "", price: "" });

  useEffect(() => {
    if (id !== "new") {
      api.get(`/api/restaurants/${id}`).then((res) => setRestaurant(res.data));
    }
  }, [id]);

  const addCategory = async () => {
    await api.post(`/api/restaurants/${id}/menu/categories`, { name: newCategory });
    const res = await api.get(`/api/restaurants/${id}`);
    setRestaurant(res.data);
    setCategoryDialog(false);
    setNewCategory("");
  };

  const addItem = async () => {
    await api.post(`/api/restaurants/${id}/menu/categories/${itemDialog.category}/items`, {
      name: newItem.name, description: newItem.description, price: parseFloat(newItem.price),
    });
    const res = await api.get(`/api/restaurants/${id}`);
    setRestaurant(res.data);
    setItemDialog({ open: false, category: "" });
    setNewItem({ name: "", description: "", price: "" });
  };

  if (!restaurant && id !== "new") return <Typography>Loading...</Typography>;

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>
        {restaurant ? `Manage Menu - ${restaurant.name}` : "Add Restaurant"}
      </Typography>

      {restaurant && (
        <>
          <Button variant="contained" startIcon={<Add />} onClick={() => setCategoryDialog(true)}
            sx={{ mb: 2 }}>
            Add Category
          </Button>

          {restaurant.menu.map((category) => (
            <Box key={category.name} sx={{ mb: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                <Typography variant="h5">{category.name}</Typography>
                <IconButton size="small"
                  onClick={() => setItemDialog({ open: true, category: category.name })}>
                  <Add />
                </IconButton>
              </Box>
              {category.items.map((item) => (
                <Card key={item.id} sx={{ mb: 1 }}>
                  <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Box>
                      <Typography>{item.name} - ${item.price}</Typography>
                      <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          ))}
        </>
      )}

      <Dialog open={categoryDialog} onClose={() => setCategoryDialog(false)}>
        <DialogTitle>Add Category</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Category Name" value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCategoryDialog(false)}>Cancel</Button>
          <Button onClick={addCategory} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={itemDialog.open} onClose={() => setItemDialog({ open: false, category: "" })}>
        <DialogTitle>Add Item to {itemDialog.category}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Name" value={newItem.name}
            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} sx={{ mt: 1 }} />
          <TextField fullWidth label="Description" value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} sx={{ mt: 1 }} />
          <TextField fullWidth label="Price" type="number" value={newItem.price}
            onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setItemDialog({ open: false, category: "" })}>Cancel</Button>
          <Button onClick={addItem} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
