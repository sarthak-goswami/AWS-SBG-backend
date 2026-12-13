import { api, makeUser, projectBody } from './helpers.js'

const submit = (u, o) => api().post('/api/v1/projects').set(u.auth).send(projectBody(o))

describe('submission and visibility', () => {
  it('creates pending projects that are hidden from the public until approved', async () => {
    const owner = await makeUser(); const pm = await makeUser('project_manager')
    const created = await submit(owner)
    expect(created.status).toBe(201); expect(created.body.data.status).toBe('pending')
    expect((await api().get('/api/v1/projects')).body.data).toHaveLength(0)
    expect((await api().get('/api/v1/projects/campus-notice-board')).status).toBe(404)
    expect((await api().get('/api/v1/projects?mine=true').set(owner.auth)).body.data).toHaveLength(1)
    expect((await api().patch(`/api/v1/projects/${created.body.data._id}/status`).set(pm.auth).send({ status: 'approved' })).status).toBe(200)
    expect((await api().get('/api/v1/projects')).body.data).toHaveLength(1)
  })
  it('ignores client-supplied status and validates URLs', async () => {
    const u = await makeUser()
    expect((await submit(u, { status: 'published' })).status).toBe(400)
    expect((await submit(u, { githubUrl: 'https://evil.com/x' })).status).toBe(400)
    expect((await submit(u, { liveDemoUrl: 'javascript:alert(1)' })).status).toBe(400)
    expect((await submit(u, { githubUrl: 'https://github.com/org/repo' })).status).toBe(201)
  })
  it('supports search, technology and category filters', async () => {
    const u = await makeUser(); const pm = await makeUser('project_manager')
    for (const o of [{ title: 'Alpha App', technologies: ['React'], category: 'Web App' }, { title: 'Beta Fn', technologies: ['Lambda'], category: 'Serverless' }]) {
      const r = await submit(u, o); await api().patch(`/api/v1/projects/${r.body.data._id}/status`).set(pm.auth).send({ status: 'published' })
    }
    expect((await api().get('/api/v1/projects?search=alpha')).body.data).toHaveLength(1)
    expect((await api().get('/api/v1/projects?technology=lambda')).body.data).toHaveLength(1)
    expect((await api().get('/api/v1/projects?category=Web%20App')).body.data).toHaveLength(1)
  })
})

describe('ownership and permissions', () => {
  it('lets owners edit pending projects only; others cannot touch them', async () => {
    const owner = await makeUser(); const other = await makeUser(); const pm = await makeUser('project_manager')
    const id = (await submit(owner)).body.data._id
    expect((await api().patch(`/api/v1/projects/${id}`).set(other.auth).send({ title: 'Hijack' })).status).toBe(404)
    expect((await api().patch(`/api/v1/projects/${id}`).set(owner.auth).send({ title: 'Renamed Project' })).status).toBe(200)
    await api().patch(`/api/v1/projects/${id}/status`).set(pm.auth).send({ status: 'approved' })
    expect((await api().patch(`/api/v1/projects/${id}`).set(owner.auth).send({ title: 'Too Late' })).status).toBe(403)
    expect((await api().patch(`/api/v1/projects/${id}`).set(pm.auth).send({ title: 'Manager Edit' })).status).toBe(200)
  })
  it('only reviewers can change status', async () => {
    const owner = await makeUser()
    const id = (await submit(owner)).body.data._id
    expect((await api().patch(`/api/v1/projects/${id}/status`).set(owner.auth).send({ status: 'published' })).status).toBe(403)
  })
  it('deletes: owner pending only, admin anything, others cannot', async () => {
    const owner = await makeUser(); const other = await makeUser(); const admin = await makeUser('admin'); const pm = await makeUser('project_manager')
    const a = (await submit(owner)).body.data._id; const b = (await submit(owner, { title: 'Second Project' })).body.data._id
    expect((await api().delete(`/api/v1/projects/${a}`).set(other.auth)).status).toBe(404)
    expect((await api().delete(`/api/v1/projects/${a}`).set(owner.auth)).status).toBe(200)
    await api().patch(`/api/v1/projects/${b}/status`).set(pm.auth).send({ status: 'published' })
    expect((await api().delete(`/api/v1/projects/${b}`).set(owner.auth)).status).toBe(403)
    expect((await api().delete(`/api/v1/projects/${b}`).set(admin.auth)).status).toBe(200)
  })
})

describe('role management', () => {
  it('lets admins set low roles but only super admins grant admin', async () => {
    const admin = await makeUser('admin'); const sa = await makeUser('super_admin'); const target = await makeUser(); const pm = await makeUser('project_manager')
    const patch = (who, role) => api().patch(`/api/v1/users/${target.user._id}/role`).set(who.auth).send({ role })
    expect((await patch(pm, 'event_manager')).status).toBe(403)
    expect((await patch(admin, 'event_manager')).status).toBe(200)
    expect((await patch(admin, 'admin')).status).toBe(403)
    expect((await patch(sa, 'admin')).status).toBe(200)
  })
})
