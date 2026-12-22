import * as projects from '../services/projectService.js';

export const list = (req, res) => res.json(projects.listProjects(req.query));
export const one = (req, res) => res.json(projects.getBySlug(req.params.slug));
export const categories = (req, res) => res.json(projects.categoriesWithCounts());
export const create = (req, res) => res.status(201).json(projects.createProject(req.body));
export const update = (req, res) => res.json(projects.updateProject(req.params.id, req.body));
export const remove = (req, res) => {
  projects.deleteProject(req.params.id);
  res.json({ ok: true });
};
