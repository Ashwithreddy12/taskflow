import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status?.replace('_', ' ')}</span>;
const PriorityBadge = ({ priority }) => <span className={`badge badge-${priority}`}>{priority}</span>;

function TaskModal({ projectId, task, members, onClose }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: task?.title || '', description: task?.description || '',
    status: task?.status || 'todo', priority: task?.priority || 'medium',
    assigneeId: task?.assigneeId || '', dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : '',
  });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data) => isEdit
      ? api.put(`/projects/${projectId}/tasks/${task.id}`, data).then(r => r.data)
      : api.post(`/projects/${projectId}/tasks`, data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['project', projectId]); onClose(); },
    onError: (err) => setError(err.response?.data?.errors?.[0]?.msg || 'Failed'),
  });

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Edit Task' : 'New Task'}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label className="form-label">Task title *</label>
          <input className="form-input" placeholder="e.g. Design homepage mockup"
            value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-textarea" placeholder="Task details…"
            value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select className="form-select" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Assignee</label>
            <select className="form-select" value={form.assigneeId} onChange={e => setForm({...form, assigneeId: e.target.value})}>
              <option value="">Unassigned</option>
              {members?.map(m => (
                <option key={m.id} value={m.user?.id}>{m.user?.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Due date</label>
            <input className="form-input" type="date" value={form.dueDate}
              onChange={e => setForm({...form, dueDate: e.target.value})} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending || !form.title}>
            {mutation.isPending ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AddMemberModal({ projectId, onClose }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');

  const findAndAdd = async () => {
    try {
      const users = await api.get('/users').then(r => r.data);
      const found = users.find(u => u.email === email.trim());
      if (!found) return setError('User not found with that email');
      await api.post(`/projects/${projectId}/members`, { userId: found.id, role });
      qc.invalidateQueries(['project', projectId]);
      qc.invalidateQueries(['projectMembers', projectId]);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member');
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Add Member</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label className="form-label">User email</label>
          <input className="form-input" type="email" placeholder="user@example.com"
            value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Role</label>
          <select className="form-select" value={role} onChange={e => setRole(e.target.value)}>
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={findAndAdd} disabled={!email}>Add member</button>
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState('tasks');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then(r => r.data),
  });

  const { data: members = [] } = useQuery({
    queryKey: ['projectMembers', id],
    queryFn: () => api.get(`/projects/${id}/members`).then(r => r.data),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId) => api.delete(`/projects/${id}/tasks/${taskId}`),
    onSuccess: () => qc.invalidateQueries(['project', id]),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }) => api.put(`/projects/${id}/tasks/${taskId}`, { status }),
    onSuccess: () => qc.invalidateQueries(['project', id]),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId) => api.delete(`/projects/${id}/members/${userId}`),
    onSuccess: () => { qc.invalidateQueries(['project', id]); qc.invalidateQueries(['projectMembers', id]); },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => api.delete(`/projects/${id}`),
    onSuccess: () => navigate('/projects'),
  });

  if (isLoading) return <div className="loading-screen" style={{height: '80vh'}}><div className="spinner" /></div>;
  if (!project) return <div className="page-body"><div className="alert alert-error">Project not found</div></div>;

  const tasks = project.Tasks || [];
  const filteredTasks = statusFilter === 'all' ? tasks : tasks.filter(t => t.status === statusFilter);
  const myRole = members.find(m => m.userId === user?.id)?.role;
  const canManage = user?.role === 'admin' || myRole === 'admin';

  const taskCounts = { todo: 0, in_progress: 0, review: 0, done: 0 };
  tasks.forEach(t => { if (taskCounts[t.status] !== undefined) taskCounts[t.status]++; });
  const progress = tasks.length ? Math.round((taskCounts.done / tasks.length) * 100) : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="flex-center gap-2" style={{marginBottom: 4}}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}>← Projects</button>
          </div>
          <h1 className="page-title">{project.name}</h1>
          {project.description && <p className="page-subtitle">{project.description}</p>}
        </div>
        <div className="flex gap-2">
          {canManage && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowMemberModal(true)}>+ Add member</button>
              <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ New task</button>
            </>
          )}
          {!canManage && <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ New task</button>}
        </div>
      </div>

      <div className="page-body">
        {/* Progress */}
        <div className="card card-sm" style={{marginBottom: 16}}>
          <div className="flex-between" style={{marginBottom: 8}}>
            <span className="text-sm" style={{fontWeight: 500}}>Progress</span>
            <span className="font-mono text-sm">{progress}%</span>
          </div>
          <div className="progress-bar"><div className="progress-fill" style={{width: `${progress}%`}} /></div>
          <div className="flex gap-2 mt-2">
            {Object.entries(taskCounts).map(([s, c]) => (
              <span key={s} className={`badge badge-${s}`}>{c} {s.replace('_', ' ')}</span>
            ))}
          </div>
        </div>

        <div className="tabs">
          <button className={`tab-btn ${tab === 'tasks' ? 'active' : ''}`} onClick={() => setTab('tasks')}>
            Tasks ({tasks.length})
          </button>
          <button className={`tab-btn ${tab === 'members' ? 'active' : ''}`} onClick={() => setTab('members')}>
            Members ({members.length})
          </button>
          {canManage && (
            <button className={`tab-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
              Settings
            </button>
          )}
        </div>

        {tab === 'tasks' && (
          <div>
            <div className="flex gap-2" style={{marginBottom: 14}}>
              {['all', 'todo', 'in_progress', 'review', 'done'].map(s => (
                <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(s)}>
                  {s === 'all' ? 'All' : s.replace('_', ' ')}
                </button>
              ))}
            </div>
            <div className="card" style={{padding: 0}}>
              {filteredTasks.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">✓</div>
                  <div className="empty-title">No tasks</div>
                  <div className="empty-desc">Add your first task to get started</div>
                </div>
              ) : (
                filteredTasks.map(task => (
                  <div key={task.id} className="task-item">
                    <div
                      className={`task-checkbox ${task.status === 'done' ? 'done' : ''}`}
                      onClick={() => updateStatusMutation.mutate({ taskId: task.id, status: task.status === 'done' ? 'todo' : 'done' })}
                    />
                    <div style={{flex: 1, minWidth: 0}}>
                      <div className={`task-title ${task.status === 'done' ? 'done' : ''}`}>{task.title}</div>
                      {task.assignee && <div className="text-sm text-muted mt-1">→ {task.assignee.name}</div>}
                    </div>
                    <div className="task-meta">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      {task.dueDate && (
                        <span className="text-sm text-muted">{format(new Date(task.dueDate), 'MMM d')}</span>
                      )}
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditTask(task); setShowTaskModal(true); }}>✎</button>
                      {canManage && (
                        <button className="btn btn-danger btn-icon btn-sm" onClick={() => deleteTaskMutation.mutate(task.id)}>×</button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'members' && (
          <div className="card" style={{padding: 0}}>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th>{canManage && <th></th>}</tr></thead>
                <tbody>
                  {members.map(m => (
                    <tr key={m.id}>
                      <td>
                        <div className="flex-center gap-2">
                          <div className="sidebar-avatar" style={{width:26, height:26, fontSize:11}}>{m.user?.name?.[0]?.toUpperCase()}</div>
                          {m.user?.name}
                        </div>
                      </td>
                      <td className="text-muted">{m.user?.email}</td>
                      <td><span className={`badge badge-${m.role}`}>{m.role}</span></td>
                      {canManage && (
                        <td>
                          {m.userId !== user?.id && (
                            <button className="btn btn-danger btn-sm" onClick={() => removeMemberMutation.mutate(m.userId)}>Remove</button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'settings' && canManage && (
          <div className="card" style={{maxWidth: 480}}>
            <h3 style={{fontSize: 15, fontWeight: 600, marginBottom: 16}}>Danger Zone</h3>
            <p className="text-muted" style={{marginBottom: 14, fontSize: 13}}>
              Deleting this project will permanently remove all tasks and data. This cannot be undone.
            </p>
            <button className="btn btn-danger"
              onClick={() => { if (window.confirm('Delete this project? This cannot be undone.')) deleteProjectMutation.mutate(); }}>
              Delete project
            </button>
          </div>
        )}
      </div>

      {showTaskModal && (
        <TaskModal projectId={id} task={editTask} members={members}
          onClose={() => { setShowTaskModal(false); setEditTask(null); }} />
      )}
      {showMemberModal && <AddMemberModal projectId={id} onClose={() => setShowMemberModal(false)} />}
    </div>
  );
}
