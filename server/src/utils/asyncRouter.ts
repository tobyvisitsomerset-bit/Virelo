import { Router, type RequestHandler } from 'express';

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

// Express 4 does not catch a rejected promise thrown inside an `async`
// route handler — it becomes an unhandled rejection and crashes the whole
// Node process, taking down every tenant, not just the one request that
// failed (this is exactly what happened when an access-request approval
// hit a duplicate-email constraint violation: the DB error escaped the
// route handler uncaught and killed the server). Every route file creates
// its router via this instead of a bare `Router()` so every handler is
// wrapped to forward rejections to Express's error-handling middleware
// (index.ts's final `app.use((err, req, res, next) => ...)`), which
// returns a clean 500 instead of crashing.
export function asyncRouter() {
  const router = Router();
  for (const method of METHODS) {
    const original = router[method].bind(router);
    router[method] = ((path: string, ...handlers: RequestHandler[]) =>
      original(
        path,
        ...handlers.map(
          (handler) =>
            ((req, res, next) => {
              Promise.resolve(handler(req, res, next)).catch(next);
            }) as RequestHandler
        )
      )) as typeof router[typeof method];
  }
  return router;
}
