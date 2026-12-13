// NoSQL-injection guard: drop any key that starts with "$" or contains "." from user input.
const clean = (o) => {
  if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) {
      if (k.startsWith('$') || k.includes('.')) delete o[k]
      else clean(o[k])
    }
  }
  return o
}
export default (req, _res, next) => { clean(req.body); clean(req.query); clean(req.params); next() }
