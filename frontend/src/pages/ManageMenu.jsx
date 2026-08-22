import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, TextField, Button, Box, Card, CardContent,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
  FormControl, InputLabel, Select, MenuItem, Paper,
} from "@mui/material";
import { Add } from "@mui/icons-material";

export default function ManageMenu() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(null);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [itemDialog, setItemDialog] = useState({ open: false, category: "" });
  const [newCategory, setNewCategory] = useState("");
  const [newItem, setNewItem] = useState({ name: "", description: "", price: "" });
  const [newRestaurant, setNewRestaurant] = useState({
    name: "", cuisine: "", city: "", address: "", description: "", phone: "",
  });

  useEffect(() => {
    if (id !== "new") {
      api.get(`/api/restaurants/${id}`).then((res) => setRestaurant(res.data));
    }
  }, [id]);

  const createRestaurant = async () => {
    const res = await api.post("/api/restaurants", newRestaurant);
    navigate(`/manage-menu/${res.data.id}`);
  };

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
    <Container sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        {restaurant ? `Manage Menu - ${restaurant.name}` : "Add Restaurant"}
      </Typography>
      {restaurant && (
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Add categories and items to your menu
        </Typography>
      )}

      {id === "new" && !restaurant && (
        <Paper sx={{ p: 4, maxWidth: 500 }} elevation={0} variant="outlined">
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Fill in the details to create your restaurant
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <TextField label="Restaurant Name" required value={newRestaurant.name}
              onChange={(e) => setNewRestaurant({ ...newRestaurant, name: e.target.value })} />
            <FormControl required>
              <InputLabel>Cuisine</InputLabel>
              <Select value={newRestaurant.cuisine}
                onChange={(e) => setNewRestaurant({ ...newRestaurant, cuisine: e.target.value })} label="Cuisine">
                <MenuItem value="italian">Italian</MenuItem>
                <MenuItem value="chinese">Chinese</MenuItem>
                <MenuItem value="indian">Indian</MenuItem>
                <MenuItem value="mexican">Mexican</MenuItem>
                <MenuItem value="japanese">Japanese</MenuItem>
                <MenuItem value="thai">Thai</MenuItem>
                <MenuItem value="american">American</MenuItem>
              </Select>
            </FormControl>
            <TextField label="City" required value={newRestaurant.city}
              onChange={(e) => setNewRestaurant({ ...newRestaurant, city: e.target.value })} />
            <TextField label="Address" value={newRestaurant.address}
              onChange={(e) => setNewRestaurant({ ...newRestaurant, address: e.target.value })} />
            <TextField label="Phone" value={newRestaurant.phone}
              onChange={(e) => setNewRestaurant({ ...newRestaurant, phone: e.target.value })} />
            <TextField label="Description" multiline rows={3} value={newRestaurant.description}
              onChange={(e) => setNewRestaurant({ ...newRestaurant, description: e.target.value })} />
            <Button variant="contained" size="large" onClick={createRestaurant}
              disabled={!newRestaurant.name || !newRestaurant.cuisine || !newRestaurant.city}
              sx={{ mt: 1 }}>
              Create Restaurant
            </Button>
          </Box>
        </Paper>
      )}

      {restaurant && (
        <>
          <Button variant="contained" startIcon={<Add />} onClick={() => setCategoryDialog(true)}
            sx={{ mb: 3 }}>
            Add Category
          </Button>

          {restaurant.menu.map((category) => (
            <Box key={category.name} sx={{ mb: 4 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                <Typography variant="h5" sx={{ borderBottom: "2px solid #FF6B35", pb: 0.5 }}>
                  {category.name}
                </Typography>
                <IconButton size="small" color="primary"
                  onClick={() => setItemDialog({ open: true, category: category.name })}
                  sx={{ bgcolor: "#FFF0EB", "&:hover": { bgcolor: "#FFE0D5" } }}>
                  <Add />
                </IconButton>
              </Box>
              {category.items.map((item) => (
                <Card key={item.id} sx={{ mb: 1.5 }}>
                  <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 2 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 500 }}>{item.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                    </Box>
                    <Typography variant="h6" color="primary">${item.price}</Typography>
                  </CardContent>
                </Card>
              ))}
            </Box>
          ))}
        </>
      )}

      <Dialog open={categoryDialog} onClose={() => setCategoryDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Category</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Category Name" value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCategoryDialog(false)}>Cancel</Button>
          <Button onClick={addCategory} variant="contained" disabled={!newCategory}>Add</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={itemDialog.open} onClose={() => setItemDialog({ open: false, category: "" })}
        maxWidth="sm" fullWidth>
        <DialogTitle>Add Item to {itemDialog.category}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Name" value={newItem.name}
            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} sx={{ mt: 1 }} />
          <TextField fullWidth label="Description" value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} sx={{ mt: 2 }} />
          <TextField fullWidth label="Price" type="number" value={newItem.price}
            onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} sx={{ mt: 2 }} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setItemDialog({ open: false, category: "" })}>Cancel</Button>
          <Button onClick={addItem} variant="contained"
            disabled={!newItem.name || !newItem.price}>Add</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
