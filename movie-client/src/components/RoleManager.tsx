import React, { useState } from 'react';
import axios from 'axios';

interface RoleManagerProps {
  userId: number;
  currentRoles: string[];
}

const RoleManager: React.FC<RoleManagerProps> = ({ userId, currentRoles }) => {
  const [newRole, setNewRole] = useState('');

  const handleRoleChange = async () => {
    const token = localStorage.getItem('token');
    await axios.post(`https://localhost:44353/api/users/${userId}/roles`, {
      role: newRole
    }, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    alert('Rol güncellendi!');
  };

  return (
    <div className="mt-2">
      <input
        type="text"
        placeholder="Yeni rol (ör. Admin, User)"
        value={newRole}
        onChange={(e) => setNewRole(e.target.value)}
        className="border px-2 py-1 mr-2"
      />
      <button onClick={handleRoleChange} className="bg-blue-500 text-white px-3 py-1 rounded">
        Rolü Güncelle
      </button>
    </div>
  );
};

export default RoleManager;
