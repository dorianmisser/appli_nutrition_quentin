import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Express 4 ne rattrape pas les erreurs des fonctions async : on les transmet au gestionnaire d'erreurs. */
export function asyncHandler<R extends Request>(fn: (req: R, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    fn(req as R, res, next).catch(next);
  };
}
