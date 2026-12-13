import { api, makeUser, eventBody } from './helpers.js'
import Event from '../src/models/Event.js'

const seed = (i, o = {}) => Event.create({ ...eventBody({ title: `Event ${i}`, date: new Date('2030-01-01') }), slug: `event-${i}`, status: 'published', createdBy: '64b000000000000000000001', ...o })

describe('public access', () => {
  it('lists only published events and hides drafts', async () => {
    await seed(1); await seed(2, { status: 'draft' })
    const res = await api().get('/api/v1/events')
    expect(res.status).toBe(200)
    expect(res.body.data.map((e) => e.slug)).toEqual(['event-1'])
    expect((await api().get('/api/v1/events/event-2')).status).toBe(404)
  })
  it('lets staff see drafts', async () => {
    await seed(2, { status: 'draft' })
    const mgr = await makeUser('event_manager')
    expect((await api().get('/api/v1/events/event-2').set(mgr.auth)).status).toBe(200)
  })
  it('paginates, searches, filters by category and upcoming/past', async () => {
    await Promise.all([1, 2, 3].map((i) => seed(i)))
    await seed(4, { category: 'Hackathon', title: 'Build-a-thon', date: new Date('2020-01-01') })
    const p2 = await api().get('/api/v1/events?limit=2&page=2')
    expect(p2.body.data).toHaveLength(2); expect(p2.body.meta).toMatchObject({ page: 2, total: 4, totalPages: 2 })
    expect((await api().get('/api/v1/events?search=build')).body.data).toHaveLength(1)
    expect((await api().get('/api/v1/events?category=Hackathon')).body.data).toHaveLength(1)
    expect((await api().get('/api/v1/events?when=upcoming')).body.data).toHaveLength(3)
    expect((await api().get('/api/v1/events?when=past')).body.data).toHaveLength(1)
    expect((await api().get('/api/v1/events?limit=500')).status).toBe(400)
  })
})

describe('management', () => {
  it('requires authentication and the right role to create', async () => {
    expect((await api().post('/api/v1/events').send(eventBody())).status).toBe(401)
    const member = await makeUser()
    expect((await api().post('/api/v1/events').set(member.auth).send(eventBody())).status).toBe(403)
  })
  it('creates a draft with a unique slug and tracks the creator', async () => {
    const mgr = await makeUser('event_manager')
    const a = await api().post('/api/v1/events').set(mgr.auth).send(eventBody())
    const b = await api().post('/api/v1/events').set(mgr.auth).send(eventBody())
    expect(a.status).toBe(201); expect(a.body.data).toMatchObject({ slug: 'intro-to-aws', status: 'draft', createdBy: String(mgr.user._id) })
    expect(b.body.data.slug).not.toBe(a.body.data.slug)
  })
  it('validates input and refuses client-set status', async () => {
    const mgr = await makeUser('event_manager')
    expect((await api().post('/api/v1/events').set(mgr.auth).send(eventBody({ startTime: '12:00', endTime: '11:00' }))).status).toBe(400)
    expect((await api().post('/api/v1/events').set(mgr.auth).send(eventBody({ status: 'published' }))).status).toBe(400)
    expect((await api().post('/api/v1/events').set(mgr.auth).send(eventBody({ registrationLink: 'javascript:alert(1)' }))).status).toBe(400)
  })
  it('updates, publishes, and restricts delete to admins', async () => {
    const mgr = await makeUser('event_manager'); const admin = await makeUser('admin')
    const { body } = await api().post('/api/v1/events').set(mgr.auth).send(eventBody())
    const id = body.data._id
    expect((await api().patch(`/api/v1/events/${id}`).set(mgr.auth).send({ venue: 'Lab 2' })).body.data.venue).toBe('Lab 2')
    expect((await api().patch(`/api/v1/events/${id}/status`).set(mgr.auth).send({ status: 'published' })).status).toBe(200)
    expect((await api().get('/api/v1/events/intro-to-aws')).status).toBe(200)
    expect((await api().delete(`/api/v1/events/${id}`).set(mgr.auth)).status).toBe(403)
    expect((await api().delete(`/api/v1/events/${id}`).set(admin.auth)).status).toBe(200)
    expect((await api().get('/api/v1/events/intro-to-aws')).status).toBe(404)
  })
  it('returns 400 for a malformed id', async () => {
    const mgr = await makeUser('event_manager')
    expect((await api().patch('/api/v1/events/not-an-id').set(mgr.auth).send({ venue: 'x1' })).status).toBe(400)
  })
})
