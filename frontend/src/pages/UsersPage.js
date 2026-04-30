import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function UsersPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/users/${id}`),
    onSuccess: () => qc.invalidateQueries(['users']),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }) => api.put(`/users/${id}`, { role }),
    onSuccess: () => qc.invalidateQueries(['users']),
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-subtitle">{users.length} registered user{users.length !== 1 ? 's' : ''}</p>
        </div>
      </div>
      <div className="page-body">
        <div className="card" style={{padding: 0}}>
          {isLoading ? (
            <div className="loading-screen" style={{height: 200}}><div className="spinner" /></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>
                        <div className="flex-center gap-2">
                          <div className="sidebar-avatar" style={{width:28, height:28, fontSize:11}}>
                            {u.name?.[0]?.toUpperCase()}
                          </div>
                          <span>{u.name}</span>
                          {u.id === user?.id && <span className="badge badge-active" style={{fontSize:10}}>you</span>}
                        </div>
                      </td>
                      <td className="text-muted">{u.email}</td>
                      <td>
                        <select
                          className="form-select"
                          style={{width: 'auto', padding: '3px 8px', fontSize: 12}}
                          value={u.role}
                          disabled={u.id === user?.id}
                          onChange={e => updateRoleMutation.mutate({ id: u.id, role: e.target.value })}
                        >
                          <option value="member">member</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="text-muted">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                      <td>
                        {u.id !== user?.id && (
                          <button className="btn btn-danger btn-sm"
                            onClick={() => { if (window.confirm('Delete this user?')) deleteMutation.mutate(u.id); }}>
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
