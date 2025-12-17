import React, { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  TextField,
  Button,
  Divider,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';

interface Category {
  id: number;
  name: string;
}

interface CategoryItemProps {
  category: Category;
  moviesCount: number;
  onUpdate: (id: number, newName: string) => void;
  onDelete: (id: number) => void;
}

const CategoryItem: React.FC<CategoryItemProps> = ({
  category,
  moviesCount,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(category.name);

  const handleSave = () => {
    if (newName.trim()) {
      onUpdate(category.id, newName.trim());
      setIsEditing(false);
    }
  };

  return (
    <Box
      sx={{
        p: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #ccc',
      }}
    >
      <Box>
        {isEditing ? (
          <TextField
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            size="small"
          />
        ) : (
          <Typography variant="subtitle1">{category.name}</Typography>
        )}
        <Typography variant="body2" color="textSecondary">
          {moviesCount} film
        </Typography>
      </Box>

      <Box>
        {isEditing ? (
          <>
            <IconButton onClick={handleSave}>
              <SaveIcon />
            </IconButton>
            <IconButton onClick={() => setIsEditing(false)}>
              <CancelIcon />
            </IconButton>
          </>
        ) : (
          <>
            <IconButton onClick={() => setIsEditing(true)}>
              <EditIcon />
            </IconButton>
            <IconButton onClick={() => onDelete(category.id)}>
              <DeleteIcon />
            </IconButton>
          </>
        )}
      </Box>
    </Box>
  );
};

export default CategoryItem;
