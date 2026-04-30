import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { format, isPast } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status?.replace('_', ' ')}</span>;
const PriorityBadge = ({ priority }) => <span className={`badge badge-${priority}`}>{priority}</span>;

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/users/dashboard').then(r => r.data),
  });

  if (isLoading) return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Dashboard</h1></div></div>
      <div className="page-body"><div className="loading-screen" style={{height: '300px'}}><div className="spinner" /></div></div>
    </div>
  );

  const { stats, recentTasks, overdueTasks } = data || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Good morning, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's what's happening with your tasks</p>
        </div>
      </div>
      <div className="page-body">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{stats?.total ?? 0}</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats?.inProgress ?? 0}</div>
          </div>
          <div className="stat-card warning">
            <div className="stat-label">In Review</div>
            <div className="stat-value">{stats?.review ?? 0}</div>
          </div>
          <div className="stat-card success">
            <div className="stat-label">Done</div>
            <div className="stat-value">{stats?.done ?? 0}</div>
          </div>
          <div className="stat-card danger">
            <div className="stat-label">Overdue</div>
            <div className="stat-value">{stats?.overdue ?? 0}</div>
          </div>
        </div>

        <div className="dash-grid">
          <div className="card">
            <div className="section-title">Recent Tasks</div>
            {recentTasks?.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <div className="empty-title">No tasks yet</div>
              </div>
            ) : (
              <div>
                {recentTasks?.map(task => (
                  <div key={task.id} className="task-item">
                    <div className={`task-checkbox ${task.status === 'done' ? 'done' : ''}`} />
                    <div style={{flex: 1, minWidth: 0}}>
                      <div className={`task-title ${task.status === 'done' ? 'done' : ''}`}>{task.title}</div>
                      <div className="text-sm text-muted mt-1">{task.Project?.name}</div>
                    </div>
                    <div className="task-meta">
                      <StatusBadge status={task.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="section-title flex-between">
              <span>Overdue Tasks</span>
              {overdueTasks?.length > 0 && <span className="badge badge-urgent">{overdueTasks.length}</span>}
            </div>
            {overdueTasks?.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✅</div>
                <div className="empty-title">All caught up!</div>
                <div className="empty-desc">No overdue tasks</div>
              </div>
            ) : (
              <div>
                {overdueTasks?.map(task => (
                  <div key={task.id} className="task-item">
                    <div className="task-checkbox" />
                    <div style={{flex: 1, minWidth: 0}}>
                      <div className="task-title">{task.title}</div>
                      <div className="text-sm text-danger mt-1">
                        Due {format(new Date(task.dueDate), 'MMM d')} · {task.Project?.name}
                      </div>
                    </div>
                    <PriorityBadge priority={task.priority} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="flex-between" style={{marginBottom: 12}}>
            <span className="section-title" style={{marginBottom: 0}}>Quick Links</span>
          </div>
          <div style={{display: 'flex', gap: 10}}>
            <Link to="/projects" className="btn btn-secondary">View all projects →</Link>
            {user?.role === 'admin' && <Link to="/users" className="btn btn-secondary">Manage users →</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}
