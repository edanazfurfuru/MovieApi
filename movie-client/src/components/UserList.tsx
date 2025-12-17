import React, { useEffect, useState } from 'react';
import axios from 'axios';
import RoleManager from '../components/RoleManager';

interface User {
  id: number;
  username: string;
  email: string;
  roles: string[];
}

const UserList: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    const fetchUsers = async () => {
      const token = localStorage.getItem('token');
      const res = await axios.get('https://localhost:44353/api/users', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setUsers(res.data);
    };

    fetchUsers();
  }, []);

  return (
    <div>
      {users.map(user => (
        <div key={user.id} className="mb-4 p-4 border rounded">
          <h2 className="font-semibold">{user.username} ({user.email})</h2>
          <p>Roller: {user.roles.join(', ')}</p>
          <RoleManager userId={user.id} currentRoles={user.roles} />
        </div>
      ))}
    </div>
  );
};

export default UserList;
