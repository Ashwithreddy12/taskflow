import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import api from '../utils/api';

const StatusBadge = ({ status }) => <span className={`badge badge-${status}`}>{status}</span>;

function CreateProjectModal({ onClose }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', description: '', deadline: '' });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data) => api.post('/projects', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries(['projects']); onClose(); },
    onError: (err) => setError(err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || 'Failed'),
  });

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">New Project</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label className="form-label">Project name *</label>
          <input className="form-input" placeholder="e.g. Website Redesign"
            value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-textarea" placeholder="What's this project about?"
            value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
        </div>
        <div className="form-group">
          <label className="form-label">Deadline</label>
          <input className="form-input" type="date"
            value={form.deadline} onChange={e => setForm({...form, deadline: e.target.value})} />
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => mutation.mutate(form)} disabled={mutation.isPending || !form.name}>
            {mutation.isPending ? 'Creating…' : 'Create project'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState('all');

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then(r => r.data),
  });

  const filtered = filter === 'all' ? projects : projects.filter(p => p.status === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New project</button>
      </div>
      <div className="page-body">
        <div className="tabs">
          {['all', 'active', 'completed', 'archived'].map(s => (
            <button key={s} className={`tab-btn ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="loading-screen" style={{height: 200}}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <div className="empty-title">No projects found</div>
            <div className="empty-desc">Create your first project to get started</div>
          </div>
        ) : (
          <div className="projects-grid">
            {filtered.map(project => (
              <Link key={project.id} to={`/projects/${project.id}`} className="project-card">
                <div className="project-card-header">
                  <span className="project-name">{project.name}</span>
                  <StatusBadge status={project.status} />
                </div>
                {project.description && (
                  <p className="project-desc">{project.description.length > 80 ? project.description.slice(0, 80) + '…' : project.description}</p>
                )}
                <div className="project-meta">
                  <span className="project-member-count">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    {project.members?.length ?? 0} member{(project.members?.length ?? 0) !== 1 ? 's' : ''}
                  </span>
                  {project.deadline && (
                    <span className="text-sm text-muted">Due {format(new Date(project.deadline), 'MMM d, yyyy')}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      {showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
