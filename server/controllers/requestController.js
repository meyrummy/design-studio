import * as requests from '../services/requestService.js';

export const create = (req, res) => res.status(201).json(requests.createRequest(req.body));
export const list = (req, res) => res.json(requests.listRequests(req.query.status));
export const update = (req, res) => res.json(requests.setStatus(req.params.id, req.body?.status));
export const remove = (req, res) => {
  requests.deleteRequest(req.params.id);
  res.json({ ok: true });
};
